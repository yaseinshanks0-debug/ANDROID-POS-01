/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveGradleWrapper } from '../../../scripts/run-gradle.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

test('Gradle wrapper resolution uses gradlew.bat on Windows and gradlew elsewhere', () => {
  const windows = resolveGradleWrapper('win32');
  assert.match(windows.command, /android[\\/]gradlew\.bat$/);
  assert.match(windows.androidDir, /android$/);

  const posix = resolveGradleWrapper('linux');
  assert.match(posix.command, /android[\\/]gradlew$/);
});

test('apk:build delegates to the cross-platform Gradle helper, not ./gradlew', () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const script = pkg.scripts['apk:build'];
  assert.match(script, /node scripts\/run-gradle\.mjs assembleDebug/);
  assert.doesNotMatch(script, /\.\/gradlew/);
});
