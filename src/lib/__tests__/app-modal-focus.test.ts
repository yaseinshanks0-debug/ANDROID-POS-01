/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(
  resolve(process.cwd(), 'src/components/ui/AppModal.tsx'),
  'utf-8'
);

test('AppModal does not re-focus the close button on every parent render', () => {
  // The open/close effect must not depend on the inline `onClose` prop.
  assert.doesNotMatch(
    source,
    /\},\s*\[isOpen,\s*onClose\]\);/,
    'focus effect must not list onClose in its dependency array'
  );
  assert.match(source, /\},\s*\[isOpen\]\);/);

  // Latest onClose is kept in a ref so the effect stays stable across keystrokes.
  assert.match(source, /const onCloseRef = useRef\(onClose\)/);
  assert.match(source, /onCloseRef\.current = onClose/);
  assert.match(source, /onCloseRef\.current\(\)/);
});

test('AppModal never steals focus already inside the dialog and prefers a form field', () => {
  assert.match(source, /root\.contains\(document\.activeElement\)/);
  assert.match(source, /input:not\(\[type="hidden"\]\)/);
  assert.match(source, /textarea:not\(\[disabled\]\)/);
  assert.match(source, /select:not\(\[disabled\]\)/);
});
