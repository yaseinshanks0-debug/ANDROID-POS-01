/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_LEDGER_ATTACHMENT_BYTES,
  validateLedgerAttachment,
} from '../ledger-attachment';

test('validateLedgerAttachment rejects images over 512KB with an Arabic error', () => {
  assert.equal(validateLedgerAttachment(512 * 1024, 'image/png').ok, true);
  const result = validateLedgerAttachment(512 * 1024 + 1, 'image/png');
  assert.equal(result.ok, false);
  assert.match(result.errorAr ?? '', /حجم الصورة/);
});

test('validateLedgerAttachment accepts only PNG, JPEG and WebP images', () => {
  assert.equal(MAX_LEDGER_ATTACHMENT_BYTES, 512 * 1024);
  for (const mimeType of ['image/png', 'image/jpeg', 'image/webp']) {
    assert.equal(validateLedgerAttachment(1024, mimeType).ok, true);
  }
  const rejected = validateLedgerAttachment(1024, 'image/gif');
  assert.equal(rejected.ok, false);
  assert.ok((rejected.errorAr ?? '').length > 0);
});
