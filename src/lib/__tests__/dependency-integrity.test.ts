import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

// Guards against scripts/optimize-build-size.cjs pruning packages that the
// app and test-suite need at runtime (regression: empty node_modules/.bin,
// missing drizzle-orm/node-postgres, @capacitor-community/sqlite, @zxing/library).
test('dependency integrity: ESM entry points of runtime packages resolve and import', async () => {
  const esmSpecifiers = ['drizzle-orm/node-postgres', '@capacitor-community/sqlite', '@zxing/library'];
  for (const specifier of esmSpecifiers) {
    await assert.doesNotReject(
      () => import(specifier),
      `ESM import of ${specifier} must succeed (pruned node_modules?)`
    );
  }
});

test('dependency integrity: tsx CLI entry file exists', () => {
  // tsx's exports map does not expose ./dist/cli.mjs, so resolve the package
  // root and check the file on disk (the runner is invoked by direct path).
  const tsxPackageJson = require.resolve('tsx/package.json');
  const cliPath = path.join(path.dirname(tsxPackageJson), 'dist', 'cli.mjs');
  assert.ok(existsSync(cliPath), `tsx CLI must exist at ${cliPath} so the test runner works`);
});
