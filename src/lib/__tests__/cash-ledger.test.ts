/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCashMovement,
  CASH_MOVEMENT_KINDS,
} from '../cash-ledger';
import { baseInput } from './cash-ledger-fixtures';

const {
  SALE_BANK_TRANSFER,
  BANK_TO_SAFE,
  SAFE_TO_BANK,
  OWNER_WITHDRAWAL,
  SUPPLIER_PAYMENT,
} = CASH_MOVEMENT_KINDS;

test('createCashMovement rejects zero, negative and non-finite amounts in Arabic', () => {
  for (const amount of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => createCashMovement({ ...baseInput(), amount }), /مبلغ الحركة يجب أن يكون أكبر من صفر/);
  }
});

test('createCashMovement rejects an invalid exchange rate in Arabic', () => {
  for (const exchangeRate of [0, -1, Number.NaN]) {
    assert.throws(() => createCashMovement({ ...baseInput(), exchangeRate }), /سعر الصرف غير صالح/);
  }
});

test('createCashMovement requires a reference number and attachment for every bank transfer kind', () => {
  for (const kind of [SALE_BANK_TRANSFER, BANK_TO_SAFE, SAFE_TO_BANK, OWNER_WITHDRAWAL, SUPPLIER_PAYMENT]) {
    assert.throws(
      () => createCashMovement({ ...baseInput(), kind, referenceNumber: undefined, attachmentDataUrl: undefined }),
      /تحويل بنكي يتطلب رقم عملية وصورة إشعار/
    );
  }
});

test('createCashMovement accepts a cash sale and stamps an id', () => {
  const movement = createCashMovement(baseInput());
  assert.ok(movement.id.length > 0);
  assert.equal(movement.amount, 100000);
});
