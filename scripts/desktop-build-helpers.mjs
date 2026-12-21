/**
 * Pure, testable helpers for Verselio native desktop packaging.
 *
 * Kept separate from scripts/build-executable.mjs CLI entry point so unit tests
 * can verify config generation, macOS APFS DMG packaging, retry/fallback behavior,
 * and argument parsing on any host OS without invoking electron-builder.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const VALID_TARGETS = new Set(['windows', 'macos', 'linux']);
export const VALID_ARCHS = new Set(['x64', 'arm64']);
export const TRANSIENT_HDIUTIL_EXIT_CODES = new Set([1, 16, 35, 256, 49153]);

export function parseArgs(
  argv,
  env = process.env,
  platform = process.platform,
  hostArch = process.arch
) {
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
    target = platform === 'win32' ? 'windows' : platform === 'darwin' ? 'macos' : 'linux';
  }
  const arch = archArg || (env.TARGET_ARCH || hostArch).toLowerCase();
  return { target, versionArg, arch: VALID_ARCHS.has(arch) ? arch : 'x64', smokeTest };
}

export function resolveReleaseVersion(versionArg, pkgJson, env = process.env) {
  const raw =
    versionArg || env.RELEASE_VERSION || (pkgJson.version !== '0.0.0' ? pkgJson.version : '1.0.0');
  const cleaned = String(raw || '1.0.0')
    .trim()
    .replace(/^v/i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-');
  return cleaned || '1.0.0';
}

export function toSemver(version) {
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

export function buildElectronBuilderConfig({
  arch,
  version,
  semverVersion,
  stagingOutDir,
  iconPng,
  hasIcon,
  extraResources,
}) {
  return {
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
    // On macOS we build the authentic Verselio.app bundle via target "dir" and
    // package the final compressed .dmg directly with native `hdiutil create`
    // (APFS, single-pass, zero mounting/Finder AppleScript/dmgbuild HFS+ hangs).
    mac: {
      ...(hasIcon ? { icon: iconPng } : {}),
      category: 'public.app-category.developer-tools',
      hardenedRuntime: false,
      gatekeeperAssess: false,
      identity: null,
      target: [{ target: 'dir', arch: [arch] }],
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
}

export function findMacAppBundle(stagingOutDir, arch) {
  const candidates = Array.from(
    new Set([`mac-${arch}`, 'mac', 'mac-arm64', 'mac-x64'])
  );
  for (const sub of candidates) {
    const appPath = path.join(stagingOutDir, sub, 'Verselio.app');
    if (fs.existsSync(appPath)) {
      return appPath;
    }
  }
  return null;
}

/**
 * @param {{ volumeName: string; srcFolder: string; dmgPath: string; filesystem?: string | null }} options
 */
export function buildHdiutilDmgArgs({ volumeName, srcFolder, dmgPath, filesystem = 'APFS' }) {
  const args = ['create', '-volname', volumeName, '-srcfolder', srcFolder, '-format', 'UDZO'];
  if (filesystem) {
    args.push('-fs', filesystem);
  }
  args.push('-ov', dmgPath);
  return args;
}

/**
 * Builds `genisoimage` arguments for packaging a macOS `.app` bundle + Applications
 * symlink into a mountable Apple hybrid `.dmg` image on Linux fallback runners.
 * HFS volume labels are capped at 27 characters.
 *
 * @param {{ volumeName: string; srcFolder: string; dmgPath: string }} options
 */
export function buildLinuxMacDmgArgs({ volumeName, srcFolder, dmgPath }) {
  const safeVol = String(volumeName || 'Verselio').slice(0, 27);
  return ['-D', '-V', safeVol, '-no-pad', '-r', '-apple', '-o', dmgPath, srcFolder];
}

export function isTransientHdiutilError(err) {
  if (!err) return false;
  const rawCode = err.status ?? err.code;
  const numCode = typeof rawCode === 'number' ? rawCode : Number(rawCode);
  if (Number.isFinite(numCode) && TRANSIENT_HDIUTIL_EXIT_CODES.has(numCode)) {
    return true;
  }
  if (err.code === 'ETIMEDOUT' || err.killed === true) {
    return true;
  }
  const combined = `${err.message || ''} ${err.stderr || ''} ${err.stdout || ''}`.toLowerCase();
  return (
    combined.includes('resource busy') ||
    combined.includes('temporarily unavailable') ||
    combined.includes('timed out') ||
    combined.includes('could not access') ||
    combined.includes('volume in use')
  );
}

function defaultRunCommand(cmd, args, options = {}) {
  execFileSync(cmd, args, {
    stdio: 'inherit',
    timeout: 180_000,
    killSignal: 'SIGKILL',
    ...options,
  });
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function movePreservingSymlinks(srcPath, destPath, runCommand) {
  try {
    fs.renameSync(srcPath, destPath);
  } catch (err) {
    if (err && err.code === 'EXDEV') {
      runCommand('cp', ['-a', srcPath, destPath], { timeout: 60_000 });
      fs.rmSync(srcPath, { recursive: true, force: true });
      return;
    }
    throw err;
  }
}

/**
 * Packages a built Verselio.app bundle into a macOS .dmg.
 * - On macOS (`darwin`): single non-mounting `hdiutil create -srcfolder` pass
 *   (APFS first, with automatic fallback to macOS default filesystem and retries
 *   on transient hdiutil errors). Never invokes `hdiutil attach`, Finder AppleScript,
 *   or the external PyInstaller `dmgbuild` binary.
 * - On Linux (`linux` CI fallback when hosted macOS runners are unavailable/abandoned):
 *   packages an Apple hybrid `.dmg` via `genisoimage` (falling back to `mkisofs` / `xorriso`).
 */
export async function createMacDmgFromAppBundle({
  appBundlePath,
  dmgPath,
  volumeName,
  stageParentDir,
  platform = process.platform,
  runCommand = defaultRunCommand,
  sleep = defaultSleep,
  maxAttemptsPerStrategy = 3,
  retryBaseDelayMs = 3000,
}) {
  if (!fs.existsSync(appBundlePath)) {
    throw new Error(`macOS app bundle not found at ${appBundlePath}`);
  }

  const dmgStageDir = path.join(stageParentDir, `dmg-stage-${Date.now()}`);
  fs.rmSync(dmgStageDir, { recursive: true, force: true });
  fs.mkdirSync(dmgStageDir, { recursive: true });

  const stagedAppPath = path.join(dmgStageDir, 'Verselio.app');
  const applicationsLinkPath = path.join(dmgStageDir, 'Applications');

  try {
    movePreservingSymlinks(appBundlePath, stagedAppPath, runCommand);
    try {
      fs.symlinkSync('/Applications', applicationsLinkPath);
    } catch {
      // Ignore if symlink creation is restricted in an unusual environment
    }

    if (platform !== 'darwin') {
      const baseArgs = buildLinuxMacDmgArgs({ volumeName, srcFolder: dmgStageDir, dmgPath });
      const linuxTools = [
        { cmd: 'genisoimage', args: baseArgs },
        { cmd: 'mkisofs', args: baseArgs },
        { cmd: 'xorriso', args: ['-as', 'mkisofs', ...baseArgs] },
      ];
      let lastLinuxError = null;
      for (const tool of linuxTools) {
        fs.rmSync(dmgPath, { force: true });
        try {
          console.log(`Creating macOS DMG on ${platform} fallback: ${tool.cmd} ${tool.args.join(' ')}`);
          runCommand(tool.cmd, tool.args, { timeout: 180_000, killSignal: 'SIGKILL' });
          if (!fs.existsSync(dmgPath) || fs.statSync(dmgPath).size === 0) {
            throw new Error(`${tool.cmd} succeeded but produced empty/missing DMG at ${dmgPath}`);
          }
          return dmgPath;
        } catch (err) {
          lastLinuxError = err;
          console.warn(`Linux macOS DMG fallback tool "${tool.cmd}" failed: ${err?.message || err}`);
        }
      }
      throw new Error(
        `Failed to package macOS DMG on ${platform} fallback at ${dmgPath}: ${lastLinuxError?.message || lastLinuxError}`
      );
    }

    const strategies = ['APFS', null];
    let lastError = null;

    for (const filesystem of strategies) {
      const label = filesystem || 'default';
      for (let attempt = 1; attempt <= maxAttemptsPerStrategy; attempt++) {
        fs.rmSync(dmgPath, { force: true });
        const args = buildHdiutilDmgArgs({
          volumeName,
          srcFolder: dmgStageDir,
          dmgPath,
          filesystem,
        });
        try {
          console.log(
            `Creating macOS DMG (${label}, attempt ${attempt}/${maxAttemptsPerStrategy}): hdiutil ${args.join(' ')}`
          );
          runCommand('hdiutil', args, { timeout: 180_000, killSignal: 'SIGKILL' });
          if (!fs.existsSync(dmgPath) || fs.statSync(dmgPath).size === 0) {
            throw new Error(`hdiutil succeeded but produced empty/missing DMG at ${dmgPath}`);
          }
          return dmgPath;
        } catch (err) {
          lastError = err;
          const transient = isTransientHdiutilError(err);
          console.warn(
            `hdiutil create failed (${label}, attempt ${attempt}/${maxAttemptsPerStrategy}, transient=${transient}): ${err?.message || err}`
          );
          if (!transient) {
            break;
          }
          if (attempt < maxAttemptsPerStrategy) {
            await sleep(retryBaseDelayMs * attempt);
          }
        }
      }
    }

    throw new Error(
      `Failed to package macOS DMG at ${dmgPath}: ${lastError?.message || lastError}`
    );
  } finally {
    try {
      fs.rmSync(dmgStageDir, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 });
    } catch {
      // Best-effort cleanup
    }
  }
}
