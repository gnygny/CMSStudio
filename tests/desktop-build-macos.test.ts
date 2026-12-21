import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildElectronBuilderConfig,
  buildHdiutilDmgArgs,
  createMacDmgFromAppBundle,
  findMacAppBundle,
  isTransientHdiutilError,
  parseArgs,
  resolveReleaseVersion,
  toSemver,
} from '../scripts/desktop-build-helpers.mjs';

test('buildElectronBuilderConfig uses dir target on macOS and preserves Windows & Linux artifact names', () => {
  const cfg = buildElectronBuilderConfig({
    arch: 'arm64',
    version: '1.0.0-build.32',
    semverVersion: '1.0.0-build.32',
    stagingOutDir: '/tmp/eb-out',
    iconPng: '/tmp/icon.png',
    hasIcon: true,
    extraResources: [{ from: 'dist', to: 'app-assets/dist' }],
  });

  assert.deepEqual(cfg.mac.target, [{ target: 'dir', arch: ['arm64'] }]);
  assert.equal(cfg.mac.identity, null);
  assert.equal(cfg.portable.artifactName, 'verselio-v1.0.0-build.32-windows-arm64-portable.${ext}');
  assert.equal(cfg.nsis.artifactName, 'verselio-v1.0.0-build.32-windows-arm64-setup.${ext}');
  assert.equal(cfg.linux.artifactName, 'verselio-v1.0.0-build.32-linux-arm64.${ext}');
});

test('buildHdiutilDmgArgs builds APFS primary args and default fallback args', () => {
  const apfsArgs = buildHdiutilDmgArgs({
    volumeName: 'Verselio v1.0.0-build.32',
    srcFolder: '/tmp/stage',
    dmgPath: '/tmp/verselio.dmg',
    filesystem: 'APFS',
  });
  assert.deepEqual(apfsArgs, [
    'create',
    '-volname',
    'Verselio v1.0.0-build.32',
    '-srcfolder',
    '/tmp/stage',
    '-format',
    'UDZO',
    '-fs',
    'APFS',
    '-ov',
    '/tmp/verselio.dmg',
  ]);

  const defaultArgs = buildHdiutilDmgArgs({
    volumeName: 'Verselio v1.0.0-build.32',
    srcFolder: '/tmp/stage',
    dmgPath: '/tmp/verselio.dmg',
    filesystem: null,
  });
  assert.equal(defaultArgs.includes('-fs'), false);
  assert.equal(defaultArgs.includes('-format'), true);
});

test('isTransientHdiutilError handles numeric codes, string codes, timeouts, and busy messages', () => {
  assert.equal(isTransientHdiutilError({ status: 16 }), true);
  assert.equal(isTransientHdiutilError({ code: '16' }), true);
  assert.equal(isTransientHdiutilError({ status: 1 }), true);
  assert.equal(isTransientHdiutilError({ code: 'ETIMEDOUT' }), true);
  assert.equal(isTransientHdiutilError({ killed: true }), true);
  assert.equal(isTransientHdiutilError(new Error('hdiutil: create failed - Resource busy')), true);
  assert.equal(isTransientHdiutilError({ status: 22, message: 'Invalid argument' }), false);
});

test('createMacDmgFromAppBundle retries transient APFS errors and preserves Applications symlink', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-dmg-test-'));
  try {
    const ebOut = path.join(tmpDir, 'eb-out');
    const appDir = path.join(ebOut, 'mac-arm64', 'Verselio.app');
    fs.mkdirSync(path.join(appDir, 'Contents', 'MacOS'), { recursive: true });
    fs.writeFileSync(path.join(appDir, 'Contents', 'MacOS', 'Verselio'), 'fake-macho');

    assert.equal(findMacAppBundle(ebOut, 'arm64'), appDir);

    const dmgPath = path.join(ebOut, 'verselio-v1.0.0-build.32-macos-arm64.dmg');
    const calls: string[][] = [];
    let sawAppInStage = false;
    let sawApplicationsLink = false;

    const result = await createMacDmgFromAppBundle({
      appBundlePath: appDir,
      dmgPath,
      volumeName: 'Verselio v1.0.0-build.32',
      stageParentDir: tmpDir,
      retryBaseDelayMs: 1,
      sleep: async () => {},
      runCommand: (_cmd, args) => {
        calls.push(args);
        const srcIdx = args.indexOf('-srcfolder');
        const stageDir = args[srcIdx + 1];
        sawAppInStage = fs.existsSync(path.join(stageDir, 'Verselio.app', 'Contents', 'MacOS', 'Verselio'));
        try {
          sawApplicationsLink = fs.readlinkSync(path.join(stageDir, 'Applications')) === '/Applications';
        } catch {
          sawApplicationsLink = false;
        }
        if (calls.length === 1) {
          const busyErr = Object.assign(new Error('Resource busy'), { status: 16 });
          throw busyErr;
        }
        fs.writeFileSync(dmgPath, Buffer.alloc(1024, 1));
      },
    });

    assert.equal(result, dmgPath);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].includes('APFS'), true);
    assert.equal(calls[1].includes('APFS'), true);
    assert.equal(sawAppInStage, true);
    assert.equal(sawApplicationsLink, true);
    assert.equal(fs.existsSync(dmgPath), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('createMacDmgFromAppBundle falls back from APFS to default filesystem on non-transient error', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-dmg-fallback-'));
  try {
    const appDir = path.join(tmpDir, 'mac-x64', 'Verselio.app');
    fs.mkdirSync(appDir, { recursive: true });
    const dmgPath = path.join(tmpDir, 'verselio-v1.0.0-build.32-macos-x64.dmg');
    const calls: string[][] = [];

    await createMacDmgFromAppBundle({
      appBundlePath: appDir,
      dmgPath,
      volumeName: 'Verselio v1.0.0-build.32',
      stageParentDir: tmpDir,
      retryBaseDelayMs: 1,
      sleep: async () => {},
      runCommand: (_cmd, args) => {
        calls.push(args);
        if (args.includes('APFS')) {
          throw Object.assign(new Error('Invalid argument'), { status: 22 });
        }
        fs.writeFileSync(dmgPath, Buffer.alloc(512, 2));
      },
    });

    assert.equal(calls.length, 2);
    assert.equal(calls[0].includes('APFS'), true);
    assert.equal(calls[1].includes('-fs'), false);
    assert.equal(fs.existsSync(dmgPath), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('parseArgs, resolveReleaseVersion, and toSemver handle CI build tags cleanly', () => {
  const parsed = parseArgs(['node', 'script', 'macos', '--arch=arm64', '--smoke-test'], {}, 'darwin', 'arm64');
  assert.deepEqual(parsed, { target: 'macos', versionArg: '', arch: 'arm64', smokeTest: true });
  assert.equal(resolveReleaseVersion('', { version: '1.0.0' }, { RELEASE_VERSION: '1.0.0-build.32' }), '1.0.0-build.32');
  assert.equal(toSemver('1.0.0-build.32'), '1.0.0-build.32');
});

test('GitHub Actions workflow pins macos-15, separates arm64/x64 jobs, enforces timeouts, and verifies all 7 binaries', () => {
  const workflowPath = path.resolve(process.cwd(), '.github/workflows/verselio-cross-platform.yml');
  const yml = fs.readFileSync(workflowPath, 'utf8');

  assert.equal(yml.includes('os: macos-latest'), false, 'Workflow should pin macos-15 instead of floating macos-latest');
  assert.equal((yml.match(/os:\s*macos-15/g) || []).length, 2, 'macOS arm64 and x64 should run as two separate macos-15 matrix jobs');
  assert.equal(yml.includes('timeout-minutes: 35'), true);
  assert.equal(yml.includes('timeout-minutes: 15'), true);
  for (const requiredAsset of [
    '-windows-x64-portable.exe',
    '-windows-x64-setup.exe',
    '-macos-arm64.dmg',
    '-macos-x64.dmg',
    '-linux-x64.AppImage',
    '-linux-arm64.AppImage',
    '-android-debug.apk',
  ]) {
    assert.equal(yml.includes(requiredAsset), true, `Missing required verification entry for ${requiredAsset}`);
  }
});
