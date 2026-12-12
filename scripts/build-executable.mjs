#!/usr/bin/env node
/**
 * Cross-platform Standalone Native Executable Builder for Verselio Flat-File CMS.
 *
 * Compiles self-contained native executables with zero runtime dependencies using
 * `bun build --compile` (with embedded production frontend + starter media assets):
 *   - Windows: verselio-v<version>-windows-<arch>.exe (+ .zip)
 *   - macOS:   verselio-v<version>-macos-<arch> (+ Verselio.app inside .dmg & .tar.gz)
 *   - Linux:   verselio-v<version>-linux-<arch> (+ .tar.gz with .desktop launcher)
 *
 * Usage:
 *   node scripts/build-executable.mjs <windows|macos|linux> [--version=1.2.3] [--smoke-test]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import JSZip from 'jszip';

const VALID_TARGETS = new Set(['windows', 'macos', 'linux']);

function parseArgs(argv) {
  let target = '';
  let versionArg = '';
  let smokeTest = false;
  for (const arg of argv.slice(2)) {
    if (arg === '--smoke-test') {
      smokeTest = true;
    } else if (arg.startsWith('--version=')) {
      versionArg = arg.slice('--version='.length).trim();
    } else if (!arg.startsWith('-') && !target) {
      target = arg.toLowerCase();
    }
  }
  if (!target) {
    target = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : 'linux';
  }
  return { target, versionArg, smokeTest };
}

function resolveReleaseVersion(versionArg, pkgJson) {
  const raw = versionArg || process.env.RELEASE_VERSION || (pkgJson.version !== '0.0.0' ? pkgJson.version : '1.0.0');
  const cleaned = String(raw || '1.0.0')
    .trim()
    .replace(/^v/i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-');
  return cleaned || '1.0.0';
}

function toWindowsNumericVersion(version) {
  const nums = String(version)
    .split(/[^0-9]+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((n) => Math.min(65535, Number(n) || 0));
  while (nums.length < 4) nums.push(0);
  return nums.join('.');
}

function addDirToZip(zipFolder, dirPath) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      addDirToZip(zipFolder.folder(entry.name), full);
    } else if (entry.isFile()) {
      const mode = fs.statSync(full).mode;
      zipFolder.file(entry.name, fs.readFileSync(full), {
        unixPermissions: mode & 0o777,
      });
    }
  }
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
    req.setTimeout(3000, () => {
      req.destroy(new Error('HTTP timeout'));
    });
  });
}

async function runExecutableSmokeTest(execPath) {
  const port = 43100 + Math.floor(Math.random() * 700);
  const tmpVault = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-exe-smoke-'));
  console.log(`Running smoke test on ${path.basename(execPath)} (port ${port})...`);

  const child = spawn(execPath, [], {
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'production',
      VERSELIO_NO_BROWSER: '1',
      VERSELIO_DATA_DIR: tmpVault,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let logs = '';
  child.stdout?.on('data', (d) => {
    logs += d.toString();
  });
  child.stderr?.on('data', (d) => {
    logs += d.toString();
  });

  try {
    const deadline = Date.now() + 25_000;
    let healthOk = false;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`Executable exited prematurely with code ${child.exitCode}.\nLogs:\n${logs}`);
      }
      try {
        const health = await httpGetText(`http://127.0.0.1:${port}/api/system/health`);
        if (health.status === 200) {
          const parsed = JSON.parse(health.body);
          if (parsed && parsed.ok === true) {
            healthOk = true;
            break;
          }
        }
      } catch {
        // Server still starting
      }
      await new Promise((r) => setTimeout(r, 300));
    }

    if (!healthOk) {
      throw new Error(`Timed out waiting for executable health endpoint.\nLogs:\n${logs}`);
    }

    const indexResp = await httpGetText(`http://127.0.0.1:${port}/`);
    if (indexResp.status !== 200 || !indexResp.body.toLowerCase().includes('<html')) {
      throw new Error(`Executable did not serve embedded web UI (status=${indexResp.status}).`);
    }
    console.log(`Smoke test PASSED: /api/system/health (200 OK) & embedded web UI (200 OK).`);
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 400));
    if (child.exitCode === null) {
      child.kill('SIGKILL');
      await new Promise((r) => setTimeout(r, 300));
    }
    try {
      fs.rmSync(tmpVault, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    } catch {
      // Ignore transient OS temp-dir lock on Windows runners
    }
  }
}

function tryCommand(cmd, args) {
  try {
    execFileSync(cmd, args, { stdio: 'inherit' });
    return true;
  } catch {
    return false;
  }
}

function resolveBunTarget(target, arch) {
  const normArch = arch === 'arm64' ? 'arm64' : 'x64';
  if (target === 'windows') return `bun-windows-${normArch}`;
  if (target === 'macos') return `bun-darwin-${normArch}`;
  return `bun-linux-${normArch}`;
}

async function main() {
  const { target, versionArg, smokeTest } = parseArgs(process.argv);
  if (!VALID_TARGETS.has(target)) {
    console.error('Usage: node scripts/build-executable.mjs <windows|macos|linux> [--version=1.0.0] [--smoke-test]');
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
  const arch = process.env.TARGET_ARCH || process.arch;

  const workDir = path.join(rootDir, 'build-sea');
  const releaseDir = path.join(rootDir, 'release');
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });
  fs.mkdirSync(releaseDir, { recursive: true });

  console.log(`Building Verselio v${version} standalone executable for ${target}-${arch}...`);

  // 1. Pack embedded frontend bundle (dist/) + starter editorial assets (src/assets/images/)
  const assetsZipPath = path.join(workDir, 'web-assets.zip');
  const assetsZip = new JSZip();
  addDirToZip(assetsZip.folder('dist'), distDir);
  const starterImagesDir = path.join(rootDir, 'src', 'assets', 'images');
  if (fs.existsSync(starterImagesDir)) {
    addDirToZip(assetsZip.folder('src').folder('assets').folder('images'), starterImagesDir);
  }
  const assetsBuf = await assetsZip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  fs.writeFileSync(assetsZipPath, assetsBuf);
  console.log(`Packed embedded web assets (${(assetsBuf.length / 1024).toFixed(1)} KB)`);

  // 2. Write standalone bootstrap entrypoint that embeds web-assets.zip directly in the executable
  const entryPath = path.join(workDir, 'standalone-entry.ts');
  const entrySource = `import embeddedAssetsFile from './web-assets.zip' with { type: 'file' };
process.env.NODE_ENV = 'production';
process.env.VERSELIO_STANDALONE = '1';
process.env.VERSELIO_EMBEDDED_ASSETS_FILE = embeddedAssetsFile;
await import('../server.ts');
`;
  fs.writeFileSync(entryPath, entrySource, 'utf8');

  // 3. Compile native standalone executable via `bun build --compile`
  const baseName = `verselio-v${version}-${target}-${arch}`;
  const execFileName = target === 'windows' ? `${baseName}.exe` : baseName;
  const execPath = path.join(releaseDir, execFileName);
  const bunBin = process.platform === 'win32' ? 'bun.exe' : 'bun';
  const bunTarget = resolveBunTarget(target, arch);

  const baseCompileArgs = [
    'build',
    entryPath,
    '--compile',
    '--minify',
    `--target=${bunTarget}`,
    '--external',
    'vite',
    '--external',
    'esbuild',
    '--external',
    'fsevents',
    '--outfile',
    execPath,
  ];

  const windowsMetaArgs =
    target === 'windows' && process.platform === 'win32'
      ? [
          '--windows-title=Verselio Flat-File CMS',
          '--windows-publisher=Verselio',
          `--windows-version=${toWindowsNumericVersion(version)}`,
          '--windows-description=Post-Quantum Flat-File CMS Standalone Executable',
        ]
      : [];

  console.log(`Compiling native executable (${bunTarget})...`);
  if (windowsMetaArgs.length > 0) {
    try {
      execFileSync(bunBin, [...baseCompileArgs, ...windowsMetaArgs], { stdio: 'inherit' });
    } catch (metaErr) {
      console.warn(
        `Warning: Windows PE metadata stamping failed (${metaErr?.message || metaErr}); retrying standard standalone compile...`
      );
      execFileSync(bunBin, baseCompileArgs, { stdio: 'inherit' });
    }
  } else {
    execFileSync(bunBin, baseCompileArgs, { stdio: 'inherit' });
  }

  if (!fs.existsSync(execPath)) {
    throw new Error(`Expected compiled executable not found at ${execPath}`);
  }

  if (target !== 'windows') {
    fs.chmodSync(execPath, 0o755);
  }

  // Ad-hoc sign Mach-O binary on macOS so Apple Silicon executes cleanly
  if (target === 'macos' && process.platform === 'darwin') {
    tryCommand('codesign', ['--force', '--sign', '-', execPath]);
  }

  // 4. Optional live smoke test of the freshly compiled standalone executable
  if (smokeTest) {
    await runExecutableSmokeTest(execPath);
  }

  // 5. Create platform-native companion installers/bundles alongside the raw executable
  const readmeText = `Verselio Flat-File CMS v${version} (${target}-${arch})
======================================================
Standalone Native Executable — No Node.js installation required!

Quick Start:
- Windows: Double-click ${execFileName} (or verselio.exe inside the ZIP).
- macOS:   Open Verselio.app from the DMG, or run ./${execFileName} in Terminal.
- Linux:   Run ./${execFileName} (or double-click verselio.desktop).

Verselio automatically starts on http://localhost:3000 and opens your browser.
Set PORT=<port> or VERSELIO_DATA_DIR=<path> to customize port or vault storage.
`;

  const producedFiles = [execPath];

  if (target === 'windows') {
    const zipPath = path.join(releaseDir, `${baseName}.zip`);
    const zip = new JSZip();
    const folder = zip.folder(baseName);
    folder.file('verselio.exe', fs.readFileSync(execPath));
    folder.file('README.txt', readmeText.replace(/\n/g, '\r\n'));
    const zipBuf = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    fs.writeFileSync(zipPath, zipBuf);
    producedFiles.push(zipPath);
  } else if (target === 'macos') {
    const dmgStage = path.join(workDir, 'dmg-stage');
    const appDir = path.join(dmgStage, 'Verselio.app');
    const macosDir = path.join(appDir, 'Contents', 'MacOS');
    const resourcesDir = path.join(appDir, 'Contents', 'Resources');
    fs.mkdirSync(macosDir, { recursive: true });
    fs.mkdirSync(resourcesDir, { recursive: true });

    const appBin = path.join(macosDir, 'Verselio');
    fs.copyFileSync(execPath, appBin);
    fs.chmodSync(appBin, 0o755);

    const iconSrc = path.join(rootDir, 'public', 'pwa-512x512.png');
    if (fs.existsSync(iconSrc)) {
      fs.copyFileSync(iconSrc, path.join(resourcesDir, 'icon.png'));
    }

    const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>Verselio</string>
  <key>CFBundleDisplayName</key>
  <string>Verselio CMS</string>
  <key>CFBundleIdentifier</key>
  <string>com.verselio.cms</string>
  <key>CFBundleVersion</key>
  <string>${version}</string>
  <key>CFBundleShortVersionString</key>
  <string>${version}</string>
  <key>CFBundleExecutable</key>
  <string>Verselio</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
`;
    fs.writeFileSync(path.join(appDir, 'Contents', 'Info.plist'), plist, 'utf8');
    fs.writeFileSync(path.join(dmgStage, 'README.txt'), readmeText, 'utf8');

    if (process.platform === 'darwin') {
      tryCommand('codesign', ['--deep', '--force', '--sign', '-', appDir]);
      const dmgPath = path.join(releaseDir, `${baseName}.dmg`);
      fs.rmSync(dmgPath, { force: true });
      const createdDmg = tryCommand('hdiutil', [
        'create',
        '-volname',
        `Verselio v${version}`,
        '-srcfolder',
        dmgStage,
        '-ov',
        '-format',
        'UDZO',
        dmgPath,
      ]);
      if (createdDmg && fs.existsSync(dmgPath)) {
        producedFiles.push(dmgPath);
      }
    }

    const tgzPath = path.join(releaseDir, `${baseName}.tar.gz`);
    execFileSync('tar', ['-czf', tgzPath, '-C', dmgStage, 'Verselio.app', 'README.txt'], {
      stdio: 'inherit',
    });
    producedFiles.push(tgzPath);
  } else if (target === 'linux') {
    const linuxStage = path.join(workDir, baseName);
    fs.mkdirSync(linuxStage, { recursive: true });
    const stagedBin = path.join(linuxStage, 'verselio');
    fs.copyFileSync(execPath, stagedBin);
    fs.chmodSync(stagedBin, 0o755);
    fs.writeFileSync(path.join(linuxStage, 'README.txt'), readmeText, 'utf8');

    const desktopEntry = `[Desktop Entry]
Type=Application
Name=Verselio CMS
Comment=Post-Quantum Flat-File CMS (Standalone Executable)
Exec=sh -c 'cd "$(dirname "%k")" && ./verselio'
Terminal=true
Categories=Development;WebDevelopment;
`;
    fs.writeFileSync(path.join(linuxStage, 'verselio.desktop'), desktopEntry, 'utf8');

    const tgzPath = path.join(releaseDir, `${baseName}.tar.gz`);
    execFileSync('tar', ['-czf', tgzPath, '-C', workDir, baseName], {
      stdio: 'inherit',
    });
    producedFiles.push(tgzPath);
  }

  // 6. Write SHA-256 checksums for all artifacts produced for this platform
  const checksumLines = producedFiles.map((filePath) => {
    const digest = sha256File(filePath);
    const sizeMb = (fs.statSync(filePath).size / (1024 * 1024)).toFixed(2);
    console.log(`Built ${path.basename(filePath)} (${sizeMb} MB)  SHA-256: ${digest}`);
    return `${digest}  ${path.basename(filePath)}`;
  });
  const shaPath = path.join(releaseDir, `${baseName}.sha256`);
  fs.writeFileSync(shaPath, `${checksumLines.join('\n')}\n`, 'utf8');

  // Cleanup temporary build workspace
  fs.rmSync(workDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error('Standalone executable build failed:', err);
  process.exit(1);
});
