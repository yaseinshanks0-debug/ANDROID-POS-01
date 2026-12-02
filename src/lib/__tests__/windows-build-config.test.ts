import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type JsonObject = Record<string, unknown>;

function asObject(value: unknown, label: string): JsonObject {
  assert.ok(
    typeof value === 'object' && value !== null && !Array.isArray(value),
    `${label} must be an object`
  );
  return value as JsonObject;
}

function asString(value: unknown, label: string): string {
  assert.equal(typeof value, 'string', `${label} must be a string`);
  return value as string;
}

function readJsonObject(relativePath: string): JsonObject {
  const parsed: unknown = JSON.parse(readFileSync(resolve(process.cwd(), relativePath), 'utf-8'));
  return asObject(parsed, relativePath);
}

test('root manifest keeps desktop packaging binaries out of the cloud bundle', () => {
  const devDeps = asObject(readJsonObject('package.json').devDependencies, 'devDependencies');
  const deps = asObject(readJsonObject('package.json').dependencies, 'dependencies');
  assert.equal(Boolean(devDeps.electron || deps.electron), false);
  assert.equal(Boolean(devDeps['electron-builder'] || deps['electron-builder']), false);
});

test('electron-builder.json pins Electron 33.4.0', () => {
  assert.equal(asString(readJsonObject('electron-builder.json').electronVersion, 'electronVersion'), '33.4.0');
});

test('electron-builder targets NSIS and portable for x64', () => {
  const win = asObject(readJsonObject('electron-builder.json').win, 'win');
  const targets = win.target;
  assert.ok(Array.isArray(targets), 'win.target must be an array');
  const names = targets.map((entry: unknown) => asString(asObject(entry, 'target').target, 'target')).sort();
  assert.deepEqual(names, ['nsis', 'portable']);
  const arches = targets.flatMap((entry: unknown) => {
    const arch = asObject(entry, 'target').arch;
    assert.ok(Array.isArray(arch), 'target.arch must be an array');
    return arch.map((value: unknown) => asString(value, 'arch'));
  });
  assert.ok(arches.includes('x64'));
});

test('exe:build script targets Windows x64 without publishing', () => {
  const command = asString(asObject(readJsonObject('package.json').scripts, 'scripts')['exe:build'], 'exe:build');
  assert.match(command, /electron-builder --win --x64/);
  assert.match(command, /--publish never/);
});

test('win:build-local script prepares, restores test-polluted .data, installs packagers with --no-save, then builds', () => {
  const command = asString(asObject(readJsonObject('package.json').scripts, 'scripts')['win:build-local'], 'win:build-local');
  assert.match(command, /npm run win:prepare/);
  assert.match(command, /git checkout -- \.data/);
  assert.match(command, /npm install --no-save/);
  assert.match(command, /electron@33\.4\.0/);
  assert.match(command, /electron-builder@25\.1\.8/);
  assert.match(command, /npx electron-builder --win --x64 --config electron-builder\.json --publish never/);
});

test('Electron main entry file exists', () => {
  assert.ok(existsSync(resolve(process.cwd(), 'electron/main.cjs')));
});
