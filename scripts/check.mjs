import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function collectFiles(dir, ext) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

function assertExists(relPath, label) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing ${label}: ${relPath}`);
  }
}

// 1. Validate manifest.json and referenced files
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (manifest.manifest_version !== 3) {
  throw new Error(`Expected manifest_version 3, got ${manifest.manifest_version}`);
}
for (const iconPath of Object.values(manifest.icons || {})) {
  assertExists(iconPath, 'icon');
}
for (const scriptPath of manifest.background?.scripts || []) {
  assertExists(scriptPath, 'background script');
}
if (manifest.action?.default_popup) {
  assertExists(manifest.action.default_popup, 'popup');
}
if (manifest.action?.default_icon) {
  assertExists(manifest.action.default_icon, 'action icon');
}
if (manifest.options_ui?.page) {
  assertExists(manifest.options_ui.page, 'options page');
}
if (manifest.chrome_url_overrides?.newtab) {
  assertExists(manifest.chrome_url_overrides.newtab, 'newtab page');
}
for (const cs of manifest.content_scripts || []) {
  for (const jsPath of cs.js || []) {
    assertExists(jsPath, 'content script');
  }
  for (const cssPath of cs.css || []) {
    assertExists(cssPath, 'content css');
  }
}

// 2. Syntax check all JS files in src/ and scripts/
const jsFiles = [
  ...collectFiles(path.join(root, 'src'), '.js'),
  ...collectFiles(path.join(root, 'scripts'), '.mjs'),
  ...collectFiles(path.join(root, 'test'), '.mjs')
];
for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

// 3. Disallow innerHTML / outerHTML / insertAdjacentHTML in src/
const srcFiles = [
  ...collectFiles(path.join(root, 'src'), '.js'),
  ...collectFiles(path.join(root, 'src'), '.html')
];
const forbiddenPattern = /\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/;
for (const file of srcFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const match = content.match(forbiddenPattern);
  if (match) {
    throw new Error(`Forbidden DOM sink "${match[0]}" found in ${path.relative(root, file)}`);
  }
}

console.log(`Checked manifest.json, ${jsFiles.length} JS/MJS files, and DOM safety in src/.`);
