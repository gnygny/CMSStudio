#!/usr/bin/env node
/**
 * Cross-platform portable release packager for Verselio Flat-File CMS.
 * Usage: node scripts/package-release.mjs <windows|macos|linux>
 * Runs cleanly on Windows, macOS, and Linux using only Node.js built-ins + JSZip.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import JSZip from 'jszip';

const target = (process.argv[2] || '').toLowerCase();
const VALID_TARGETS = new Set(['windows', 'macos', 'linux']);
if (!VALID_TARGETS.has(target)) {
  console.error('Usage: node scripts/package-release.mjs <windows|macos|linux>');
  process.exit(1);
}

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
if (!fs.existsSync(distDir)) {
  console.error('Error: dist/ directory not found. Run "npm run build" before packaging.');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version && pkg.version !== '0.0.0' ? pkg.version : '1.0.0';
const releaseDir = path.join(rootDir, 'release');
const stagingName = `verselio-${target}-v${version}`;
const stagingDir = path.join(releaseDir, stagingName);

fs.rmSync(stagingDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });

function copyIfExists(relPath) {
  const src = path.join(rootDir, relPath);
  if (!fs.existsSync(src)) return;
  const dst = path.join(stagingDir, relPath);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
}

// Include production web build, Express/PQ-Vault backend, shared pure utilities, and PWA assets
const includePaths = [
  'dist',
  'public',
  'server',
  'server.ts',
  'src/types',
  'src/utils',
  'package.json',
  '.env.example',
  'metadata.json',
];
for (const rel of includePaths) {
  copyIfExists(rel);
}

// Strip test file from portable release bundle
const stagedTest = path.join(stagingDir, 'server', 'core.test.ts');
if (fs.existsSync(stagedTest)) {
  fs.rmSync(stagedTest, { force: true });
}

// Write platform-specific launchers & README
const readmeText = `Verselio Flat-File CMS (${target})
====================================
Requirements: Node.js 22+ (https://nodejs.org)

Quick Start:
1. Run "npm install --omit=dev" inside this folder (first time only).
2. Start Verselio:
   - Windows: double-click start-verselio.bat (or run .\\start-verselio.ps1)
   - macOS:   double-click Start-Verselio.command
   - Linux:   run ./start-verselio.sh
3. Open http://localhost:3000 in your browser.
`;
fs.writeFileSync(path.join(stagingDir, 'README.txt'), readmeText, 'utf8');

if (target === 'windows') {
  const bat = `@echo off
setlocal
cd /d "%~dp0"
set NODE_ENV=production
if not exist node_modules (
  echo Installing Verselio runtime dependencies...
  call npm install --omit=dev
)
echo Starting Verselio Flat-File CMS on http://localhost:3000 ...
start "" "http://localhost:3000"
npx --yes tsx server.ts
pause
`;
  const ps1 = `$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$env:NODE_ENV = "production"
if (-not (Test-Path "node_modules")) {
  Write-Host "Installing Verselio runtime dependencies..."
  npm install --omit=dev
}
Write-Host "Starting Verselio Flat-File CMS on http://localhost:3000 ..."
Start-Process "http://localhost:3000"
npx --yes tsx server.ts
`;
  fs.writeFileSync(path.join(stagingDir, 'start-verselio.bat'), bat.replace(/\n/g, '\r\n'), 'utf8');
  fs.writeFileSync(path.join(stagingDir, 'start-verselio.ps1'), ps1, 'utf8');
} else if (target === 'macos') {
  const macCmd = `#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export NODE_ENV=production
if [ ! -d node_modules ]; then
  echo "Installing Verselio runtime dependencies..."
  npm install --omit=dev
fi
echo "Starting Verselio Flat-File CMS on http://localhost:3000 ..."
(sleep 2 && open "http://localhost:3000") &
exec npx --yes tsx server.ts
`;
  const macFile = path.join(stagingDir, 'Start-Verselio.command');
  fs.writeFileSync(macFile, macCmd, 'utf8');
  fs.chmodSync(macFile, 0o755);
} else if (target === 'linux') {
  const linuxSh = `#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export NODE_ENV=production
if [ ! -d node_modules ]; then
  echo "Installing Verselio runtime dependencies..."
  npm install --omit=dev
fi
echo "Starting Verselio Flat-File CMS on http://localhost:3000 ..."
if command -v xdg-open >/dev/null 2>&1; then
  (sleep 2 && xdg-open "http://localhost:3000" >/dev/null 2>&1 || true) &
fi
exec npx --yes tsx server.ts
`;
  const shFile = path.join(stagingDir, 'start-verselio.sh');
  fs.writeFileSync(shFile, linuxSh, 'utf8');
  fs.chmodSync(shFile, 0o755);

  const desktopEntry = `[Desktop Entry]
Type=Application
Name=Verselio CMS
Comment=Post-Quantum Flat-File CMS
Exec=sh -c 'cd "$(dirname "%k")" && ./start-verselio.sh'
Terminal=true
Categories=Development;WebDevelopment;
`;
  fs.writeFileSync(path.join(stagingDir, 'verselio.desktop'), desktopEntry, 'utf8');
}

function addDirToZip(zipFolder, dirPath) {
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

let artifactPath;
if (target === 'windows') {
  artifactPath = path.join(releaseDir, `${stagingName}.zip`);
  const zip = new JSZip();
  addDirToZip(zip.folder(stagingName), stagingDir);
  const buf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  fs.writeFileSync(artifactPath, buf);
} else {
  artifactPath = path.join(releaseDir, `${stagingName}.tar.gz`);
  execFileSync('tar', ['-czf', artifactPath, '-C', releaseDir, stagingName], {
    stdio: 'inherit',
  });
}

const sha256 = crypto.createHash('sha256').update(fs.readFileSync(artifactPath)).digest('hex');
const checksumLine = `${sha256}  ${path.basename(artifactPath)}\n`;
fs.writeFileSync(path.join(releaseDir, `${path.basename(artifactPath)}.sha256`), checksumLine, 'utf8');

// Remove uncompressed staging directory so CI artifact uploads only include the compressed archive + checksum
fs.rmSync(stagingDir, { recursive: true, force: true });

console.log(`Packaged ${path.basename(artifactPath)} (${(fs.statSync(artifactPath).size / 1024).toFixed(1)} KB)`);
console.log(`SHA-256: ${sha256}`);
