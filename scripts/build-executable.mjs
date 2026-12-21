#!/usr/bin/env node
/**
 * Native Laptop Desktop Application Builder for Verselio Flat-File CMS.
 *
 * Embeds the built-in Express + Post-Quantum Flat-File webserver directly
 * inside an Electron GUI desktop application — zero Node/npx requirement,
 * zero external launchers, and zero terminal windows:
 *   - Windows: verselio-v<ver>-windows-<arch>-portable.exe & -setup.exe
 *   - macOS:   verselio-v<ver>-macos-<arch>.dmg (Verselio.app GUI bundle)
 *   - Linux:   verselio-v<ver>-linux-<arch>.AppImage
 *
 * Usage:
 *   node scripts/build-executable.mjs <windows|macos|linux> [--version=1.2.0] [--arch=x64|arm64] [--smoke-test]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { build as esbuild } from 'esbuild';

const VALID_TARGETS = new Set(['windows', 'macos', 'linux']);
const VALID_ARCHS = new Set(['x64', 'arm64']);

function parseArgs(argv) {
  let target = '';
  let versionArg = '';
  let archArg = '';
  let smokeTest = false;
  for (const arg of argv.slice(2)) {
    if (arg === '--smoke-test') {
      smokeTest = true;
    } else if (arg.startsWith('--version=')) {
      versionArg = arg.slice('--version='.length).trim();
    } else if (arg.startsWith('--arch=')) {
      archArg = arg.slice('--arch='.length).trim().toLowerCase();
    } else if (!arg.startsWith('-') && !target) {
      target = arg.toLowerCase();
    }
  }
  if (!target) {
    target = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : 'linux';
  }
  const arch = archArg || (process.env.TARGET_ARCH || process.arch).toLowerCase();
  return { target, versionArg, arch: VALID_ARCHS.has(arch) ? arch : 'x64', smokeTest };
}

function resolveReleaseVersion(versionArg, pkgJson) {
  const raw = versionArg || process.env.RELEASE_VERSION || (pkgJson.version !== '0.0.0' ? pkgJson.version : '1.0.0');
  const cleaned = String(raw || '1.0.0')
    .trim()
    .replace(/^v/i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-');
  return cleaned || '1.0.0';
}

function toSemver(version) {
  const match = String(version).match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?(.*)$/);
  if (!match) return '1.0.0';
  const major = match[1] || '1';
  const minor = match[2] || '0';
  const patch = match[3] || '0';
  const suffix = (match[4] || '').replace(/^[^0-9A-Za-z-]+/, '');
  if (!suffix) return `${major}.${minor}.${patch}`;
  const cleanPre = suffix.replace(/^-+/, '').replace(/[^0-9A-Za-z.-]/g, '-');
  return cleanPre ? `${major}.${minor}.${patch}-${cleanPre}` : `${major}.${minor}.${patch}`;
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(1024 * 1024);
    let bytesRead = 0;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function httpGetText(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 0,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => {
      req.destroy(new Error('HTTP timeout'));
    });
  });
}

async function bundleElectronApp(rootDir) {
  const outDir = path.join(rootDir, 'electron-dist');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  console.log('Bundling Electron desktop main process with built-in Express + Post-Quantum webserver...');
  await esbuild({
    entryPoints: [path.join(rootDir, 'electron', 'main.ts')],
    outfile: path.join(outDir, 'main.cjs'),
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    minify: true,
    external: ['electron'],
  });

  await esbuild({
    entryPoints: [path.join(rootDir, 'electron', 'preload.ts')],
    outfile: path.join(outDir, 'preload.cjs'),
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    minify: true,
    external: ['electron'],
  });

  const mainBundle = path.join(outDir, 'main.cjs');
  const preloadBundle = path.join(outDir, 'preload.cjs');
  execFileSync(process.execPath, ['--check', mainBundle], { stdio: 'inherit' });
  execFileSync(process.execPath, ['--check', preloadBundle], { stdio: 'inherit' });

  // Guard against accidental dev/CLI dependencies or shell spawning leaking into the desktop executable
  const bundledMainText = fs.readFileSync(mainBundle, 'utf8');
  if (bundledMainText.includes('require("vite")') || bundledMainText.includes("require('vite')")) {
    throw new Error('Bundled electron-dist/main.cjs must never depend on vite at runtime.');
  }
  if (/shell\s*:\s*(?:true|!0)\b/.test(bundledMainText) || /\b(?:execSync|spawnSync)\s*\(\s*['"`](?:npx|cmd|sh|bash)\b/.test(bundledMainText)) {
    throw new Error('Bundled electron-dist/main.cjs must never spawn external shells/npx at runtime.');
  }

  return {
    mainBundle,
    preloadBundle,
  };
}

async function runEmbeddedServerSmokeTest(rootDir, workDir) {
  console.log('Running built-in desktop webserver bundle smoke test (port 3000 + fallback)...');
  const serverSmokeBundle = path.join(workDir, 'embedded-server-smoke.cjs');
  await esbuild({
    entryPoints: [path.join(rootDir, 'server', 'verselioServer.ts')],
    outfile: serverSmokeBundle,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    minify: true,
  });

  const tmpVault = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-desktop-smoke-'));
  let running = null;
  try {
    const mod = await import(`file://${serverSmokeBundle.replace(/\\/g, '/')}`);
    const startFn = mod.startVerselioServer || mod.default?.startVerselioServer;
    if (typeof startFn !== 'function') {
      throw new Error('Bundled verselioServer module does not export startVerselioServer()');
    }
    running = await startFn({
      port: 3000,
      fallbackToRandomPort: true,
      host: '127.0.0.1',
      dataDir: tmpVault,
      assetsRoot: rootDir,
      distDir: path.join(rootDir, 'dist'),
      isDesktopApp: true,
    });

    const health = await httpGetText(`${running.url}/api/system/health`);
    if (health.status !== 200) {
      throw new Error(`Built-in server /api/system/health returned HTTP ${health.status}`);
    }
    const parsed = JSON.parse(health.body);
    if (!parsed || parsed.ok !== true) {
      throw new Error(`Built-in server health check returned invalid payload: ${health.body}`);
    }

    const indexResp = await httpGetText(`${running.url}/`);
    if (indexResp.status !== 200 || !indexResp.body.toLowerCase().includes('<html')) {
      throw new Error(`Built-in server did not serve production UI (status=${indexResp.status})`);
    }

    const previewResp = await httpGetText(`${running.url}/site-preview/`);
    if (previewResp.status !== 200 || !previewResp.body.toLowerCase().includes('<html')) {
      throw new Error(`Built-in server did not serve /site-preview/ (status=${previewResp.status})`);
    }

    console.log(
      `Built-in webserver smoke test PASSED (${running.url} -> health 200 OK, UI 200 OK, preview 200 OK).`
    );
  } finally {
    if (running) {
      await running.close();
    }
    try {
      fs.rmSync(tmpVault, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    } catch {
      // Ignore transient temp dir lock on Windows runners
    }
  }
}

function findPackagedExecutable(stagingOutDir, target) {
  if (target === 'windows') {
    const winExe = path.join(stagingOutDir, 'win-unpacked', 'Verselio.exe');
    return fs.existsSync(winExe) ? winExe : null;
  }
  if (target === 'macos') {
    for (const sub of ['mac-arm64', 'mac', 'mac-x64']) {
      const macBin = path.join(stagingOutDir, sub, 'Verselio.app', 'Contents', 'MacOS', 'Verselio');
      if (fs.existsSync(macBin)) return macBin;
    }
    return null;
  }
  for (const sub of ['linux-unpacked', 'linux-arm64-unpacked']) {
    const linBin = path.join(stagingOutDir, sub, 'verselio');
    if (fs.existsSync(linBin)) return linBin;
  }
  return null;
}

function runPackagedElectronBinarySmokeTest(stagingOutDir, target, arch) {
  // Only execute binary matching the host OS & CPU architecture
  const hostTarget =
    process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : 'linux';
  if (target !== hostTarget || arch !== process.arch) {
    return;
  }

  const execBin = findPackagedExecutable(stagingOutDir, target);
  if (!execBin) {
    throw new Error(`Packaged Electron executable not found inside ${stagingOutDir} for ${target}-${arch}`);
  }

  const tmpVault = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-packaged-smoke-'));
  const smokeEnv = {
    ...process.env,
    VERSELIO_DESKTOP_SMOKE_TEST: '1',
    VERSELIO_DATA_DIR: tmpVault,
  };

  try {
    if (target === 'linux') {
      const hasDisplay = Boolean(process.env.DISPLAY);
      const hasXvfb = spawnSync('which', ['xvfb-run'], { stdio: 'ignore' }).status === 0;
      if (!hasDisplay && !hasXvfb) {
        console.log('Skipping real GUI binary launch on headless Linux without xvfb-run (built-in server bundle smoke test already passed).');
        return;
      }
      console.log(`Launching real packaged Electron binary smoke test: ${execBin}`);
      if (hasDisplay) {
        execFileSync(execBin, ['--no-sandbox', '--smoke-test'], {
          env: smokeEnv,
          stdio: 'inherit',
          timeout: 30_000,
        });
      } else {
        execFileSync('xvfb-run', ['-a', execBin, '--no-sandbox', '--smoke-test'], {
          env: smokeEnv,
          stdio: 'inherit',
          timeout: 30_000,
        });
      }
    } else {
      console.log(`Launching real packaged Electron binary smoke test: ${execBin}`);
      execFileSync(execBin, ['--smoke-test'], {
        env: smokeEnv,
        stdio: 'inherit',
        timeout: 30_000,
      });
    }
  } finally {
    try {
      fs.rmSync(tmpVault, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    } catch {
      // Ignore transient Windows temp lock
    }
  }
}

function resolveElectronBuilderBin(rootDir) {
  const binName = process.platform === 'win32' ? 'electron-builder.cmd' : 'electron-builder';
  const localBin = path.join(rootDir, 'node_modules', '.bin', binName);
  if (fs.existsSync(localBin)) return localBin;
  return binName;
}

async function main() {
  const { target, versionArg, arch, smokeTest } = parseArgs(process.argv);
  if (!VALID_TARGETS.has(target)) {
    console.error(
      'Usage: node scripts/build-executable.mjs <windows|macos|linux> [--version=1.0.0] [--arch=x64|arm64] [--smoke-test]'
    );
    process.exit(1);
  }

  const rootDir = process.cwd();
  const distDir = path.join(rootDir, 'dist');
  if (!fs.existsSync(distDir)) {
    console.error('Error: dist/ directory not found. Run "npm run build" first.');
    process.exit(1);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const version = resolveReleaseVersion(versionArg, pkg);
  const semverVersion = toSemver(version);

  const workDir = path.join(rootDir, 'build-desktop');
  const releaseDir = path.join(rootDir, 'release');
  const stagingOutDir = path.join(workDir, 'eb-out');
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(stagingOutDir, { recursive: true });
  fs.mkdirSync(releaseDir, { recursive: true });

  console.log(`Building Verselio v${version} native GUI desktop application for ${target}-${arch}...`);

  // 1. Bundle Electron main + preload with built-in Express + Post-Quantum webserver
  await bundleElectronApp(rootDir);

  // 2. Smoke test the bundled built-in webserver before packaging
  if (smokeTest) {
    await runEmbeddedServerSmokeTest(rootDir, workDir);
  }

  // 3. Prepare icon and static web resources
  const iconPng = path.join(rootDir, 'public', 'pwa-512x512.png');
  const hasIcon = fs.existsSync(iconPng);

  const extraResources = [{ from: 'dist', to: 'app-assets/dist' }];
  if (fs.existsSync(path.join(rootDir, 'src', 'assets', 'images'))) {
    extraResources.push({ from: 'src/assets/images', to: 'app-assets/src/assets/images' });
  }
  if (hasIcon) {
    extraResources.push({ from: 'public/pwa-512x512.png', to: 'app-assets/icon.png' });
  }

  // 4. Write deterministic electron-builder config (pure self-contained GUI executable)
  const ebConfig = {
    appId: 'com.verselio.cms',
    productName: 'Verselio',
    copyright: 'Copyright © Verselio Flat-File CMS',
    asar: true,
    npmRebuild: false,
    compression: 'normal',
    directories: {
      output: stagingOutDir,
    },
    extraMetadata: {
      name: 'verselio',
      version: semverVersion,
      main: 'electron-dist/main.cjs',
    },
    files: ['electron-dist/**/*', 'package.json', '!node_modules/**/*'],
    extraResources,
    win: {
      ...(hasIcon ? { icon: iconPng } : {}),
      target: [
        { target: 'portable', arch: [arch] },
        { target: 'nsis', arch: [arch] },
      ],
      verifyUpdateCodeSignature: false,
    },
    portable: {
      artifactName: `verselio-v${version}-windows-${arch}-portable.\${ext}`,
    },
    nsis: {
      artifactName: `verselio-v${version}-windows-${arch}-setup.\${ext}`,
      oneClick: false,
      allowToChangeInstallationDirectory: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: 'Verselio',
    },
    mac: {
      ...(hasIcon ? { icon: iconPng } : {}),
      category: 'public.app-category.developer-tools',
      hardenedRuntime: false,
      gatekeeperAssess: false,
      identity: null,
      target: [{ target: 'dmg', arch: [arch] }],
      artifactName: `verselio-v${version}-macos-${arch}.\${ext}`,
    },
    dmg: {
      title: `Verselio v${version}`,
    },
    linux: {
      ...(hasIcon ? { icon: iconPng } : {}),
      category: 'Development',
      maintainer: 'Verselio <support@verselio.app>',
      target: [{ target: 'AppImage', arch: [arch] }],
      artifactName: `verselio-v${version}-linux-${arch}.\${ext}`,
    },
    publish: null,
  };

  const configPath = path.join(workDir, 'electron-builder.json');
  fs.writeFileSync(configPath, `${JSON.stringify(ebConfig, null, 2)}\n`, 'utf8');

  // 5. Package real native GUI executable via electron-builder
  const ebBin = resolveElectronBuilderBin(rootDir);
  const platformFlag = target === 'windows' ? '--win' : target === 'macos' ? '--mac' : '--linux';
  const archFlag = arch === 'arm64' ? '--arm64' : '--x64';
  const ebArgs = [platformFlag, archFlag, '--config', configPath, '--publish', 'never'];

  const env = { ...process.env };
  if (!env.CSC_LINK) {
    env.CSC_IDENTITY_AUTO_DISCOVERY = 'false';
  }

  console.log(`Packaging native desktop application via electron-builder (${platformFlag} ${archFlag})...`);
  if (process.platform === 'win32' && ebBin.endsWith('.cmd')) {
    execFileSync('cmd.exe', ['/d', '/s', '/c', ebBin, ...ebArgs], {
      cwd: rootDir,
      env,
      stdio: 'inherit',
    });
  } else {
    execFileSync(ebBin, ebArgs, {
      cwd: rootDir,
      env,
      stdio: 'inherit',
    });
  }

  // 6. Execute the REAL packaged Electron binary (Verselio.exe / Verselio.app / verselio) to prove it boots cleanly
  if (smokeTest) {
    runPackagedElectronBinarySmokeTest(stagingOutDir, target, arch);
  }

  // 7. Collect final executable deliverables into release/ and write SHA-256 checksums
  const allowedExts =
    target === 'windows' ? ['.exe'] : target === 'macos' ? ['.dmg'] : ['.AppImage'];

  const producedFiles = [];
  for (const entry of fs.readdirSync(stagingOutDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!allowedExts.some((ext) => entry.name.endsWith(ext))) continue;
    if (entry.name.endsWith('.blockmap')) continue;
    const srcPath = path.join(stagingOutDir, entry.name);
    const destPath = path.join(releaseDir, entry.name);
    fs.copyFileSync(srcPath, destPath);
    if (target === 'linux') {
      fs.chmodSync(destPath, 0o755);
    }
    producedFiles.push(destPath);
  }

  if (producedFiles.length === 0) {
    const listing = fs.readdirSync(stagingOutDir).join(', ');
    throw new Error(
      `electron-builder completed but produced no ${allowedExts.join('/')} deliverable in ${stagingOutDir} (found: ${listing || 'none'})`
    );
  }

  const checksumLines = producedFiles.map((filePath) => {
    const digest = sha256File(filePath);
    const sizeMb = (fs.statSync(filePath).size / (1024 * 1024)).toFixed(2);
    console.log(`Built ${path.basename(filePath)} (${sizeMb} MB)  SHA-256: ${digest}`);
    return `${digest}  ${path.basename(filePath)}`;
  });

  const shaPath = path.join(releaseDir, `verselio-v${version}-${target}-${arch}.sha256`);
  fs.writeFileSync(shaPath, `${checksumLines.join('\n')}\n`, 'utf8');

  // Cleanup temporary build workspace
  fs.rmSync(workDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error('Desktop executable build failed:', err);
  process.exit(1);
});
