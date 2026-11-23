/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

// Guards against scripts/optimize-build-size.cjs pruning packages that the app and
// test suite need at runtime (regression: empty node_modules/.bin, missing
// drizzle-orm/node-postgres, @capacitor-community/sqlite, @zxing/library, tsx).
// CJS require.resolve honours package `exports` maps; Node's native ESM resolver
// rejects some directory-style subpaths, so dynamic import is not used here.
const REQUIRED_SPECIFIERS = [
  'drizzle-orm/node-postgres',
  '@capacitor-community/sqlite',
  '@zxing/library',
] as const;

test('dependency integrity: required runtime packages resolve', () => {
  for (const specifier of REQUIRED_SPECIFIERS) {
    assert.doesNotThrow(
      () => require.resolve(specifier),
      `${specifier} must resolve (pruned node_modules?)`
    );
  }
});

test('dependency integrity: tsx CLI entry file exists', () => {
  const tsxPackageJson = require.resolve('tsx/package.json');
  const cliPath = path.join(path.dirname(tsxPackageJson), 'dist', 'cli.mjs');
  assert.ok(existsSync(cliPath), `tsx CLI must exist at ${cliPath} so the test runner works`);
});

interface OptimizerModule {
  isProtectedRuntimePath(relativePath: string): boolean;
}

const optimizer = require('../../../scripts/optimize-build-size.cjs') as OptimizerModule;

const PROTECTED_PRUNE_PATHS = [
  'node_modules/drizzle-orm/node-postgres',
  'node_modules/@capacitor-community/sqlite',
  'node_modules/@zxing/library',
  'node_modules/tsx',
] as const;

test('dependency integrity: build-size optimizer protects required runtime packages', () => {
  for (const relativePath of PROTECTED_PRUNE_PATHS) {
    assert.equal(
      optimizer.isProtectedRuntimePath(relativePath),
      true,
      `${relativePath} must be protected from pruning`
    );
  }
});
