/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import capacitorConfig from '../../capacitor.config.ts';

const CAPTURE_INPUT_WARNING =
  'captureInput replaces the standard InputConnection and silently drops `input` events for non-Latin text';

test('Android WebView does not capture raw keys, so Arabic IME input reaches controlled inputs', () => {
  assert.notEqual(capacitorConfig.android?.captureInput, true, CAPTURE_INPUT_WARNING);
});

test('synced Android asset config does not capture raw keys', () => {
  const configPath = new URL('../../android/app/src/main/assets/capacitor.config.json', import.meta.url);
  const nativeConfig = JSON.parse(readFileSync(configPath, 'utf8')) as {
    android?: { captureInput?: boolean };
  };

  assert.notEqual(nativeConfig.android?.captureInput, true, CAPTURE_INPUT_WARNING);
});
