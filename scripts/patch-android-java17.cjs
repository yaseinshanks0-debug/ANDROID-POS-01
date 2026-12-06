#!/usr/bin/env node
/**
 * Force Java 17 for every Capacitor Android module.
 *
 * Capacitor 8.6 generates `VERSION_21` in `android/app/capacitor.build.gradle`
 * and ships `VERSION_21` inside the Android `build.gradle` files of its
 * plugins. This project builds with the installed JDK 17, so we rewrite those
 * references to `VERSION_17` right before Gradle runs.
 *
 * The script is idempotent and runs on every `apk:sync` / `apk:build`
 * (including after `cap sync` regenerates `capacitor.build.gradle`), so a
 * fresh `npm ci` checkout builds without manual edits inside `node_modules`.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CURRENT = /JavaVersion\.VERSION_21/g;
const TARGET = 'JavaVersion.VERSION_17';

function collectGradleFiles(dir, out, depth = 0) {
  if (depth > 8) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'build' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectGradleFiles(full, out, depth + 1);
    } else if (entry.isFile() && entry.name === 'build.gradle') {
      out.push(full);
    }
  }
}

function capacitorGradleFiles() {
  const files = [];
  const modulesDir = path.join(ROOT, 'node_modules');
  let entries;
  try {
    entries = fs.readdirSync(modulesDir, { withFileTypes: true });
  } catch {
    entries = [];
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('@capacitor')) continue;
    collectGradleFiles(path.join(modulesDir, entry.name), files);
  }
  const generated = path.join(ROOT, 'android', 'app', 'capacitor.build.gradle');
  if (fs.existsSync(generated)) files.push(generated);
  return files;
}

function main() {
  let patched = 0;
  let already = 0;

  for (const file of capacitorGradleFiles()) {
    const before = fs.readFileSync(file, 'utf8');
    if (!before.includes('VERSION_21')) {
      already += 1;
      continue;
    }
    const after = before.replace(CURRENT, TARGET);
    if (after !== before) {
      fs.writeFileSync(file, after, 'utf8');
      console.log(`[android-java17] patched: ${path.relative(ROOT, file)}`);
      patched += 1;
    }
  }

  console.log(`[android-java17] done — patched=${patched} already=${already}`);
}

main();
