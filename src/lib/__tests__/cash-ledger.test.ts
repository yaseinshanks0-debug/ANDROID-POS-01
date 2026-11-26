/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertSufficientBalance,
  buildJournalLines,
  buildReceiptMovements,
  buildSaleMovement,
  computeAccountBalances,
  createCashMovement,
  CASH_MOVEMENT_KINDS,
  LEDGER_ACCOUNTS,
  mergeMovementsById,
  movementUsdAmount,
} from '../cash-ledger';
import {
  baseInput,
  emptyBalances,
  receiptFixture,
  saleFixture,
} from './cash-ledger-fixtures';

const {
  SALE_BANK_TRANSFER,
  BANK_TO_SAFE,
  SAFE_TO_BANK,
  OWNER_WITHDRAWAL,
  SUPPLIER_PAYMENT,
  OPENING_BALANCE,
  GOODS_RECEIPT,
} = CASH_MOVEMENT_KINDS;
const { SAFE, BANK, OWNER_EQUITY, SUPPLIER } = LEDGER_ACCOUNTS;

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

test('computeAccountBalances derives cash balances and leaves the safe untouched by a bank withdrawal', () => {
  const openSafe = createCashMovement({ ...baseInput(), kind: OPENING_BALANCE, fromAccount: OWNER_EQUITY, toAccount: SAFE, amount: 500000 });
  const openBank = createCashMovement({ ...baseInput(), kind: OPENING_BALANCE, fromAccount: OWNER_EQUITY, toAccount: BANK, amount: 200000 });
  const withdrawal = createCashMovement({ ...baseInput(), kind: BANK_TO_SAFE, fromAccount: BANK, toAccount: SAFE, amount: 90000, referenceNumber: 'OP-1', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const balances = computeAccountBalances([openSafe, openBank, withdrawal]);
  assert.equal(balances.safe, 590000);
  assert.equal(balances.bank, 110000);
});

test('buildJournalLines produces equal debit and credit in USD', () => {
  const lines = buildJournalLines(createCashMovement({ ...baseInput(), amount: 100000, exchangeRate: 400 }));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].amountUsd, 250);
  assert.equal(lines[1].amountUsd, 250);
  assert.notEqual(lines[0].drCr, lines[1].drCr);
});

test('assertSufficientBalance throws an Arabic error when the source is overdrawn', () => {
  assert.throws(() => assertSufficientBalance({ ...emptyBalances(), safe: 1000 }, SAFE, 2000), /رصيد المصدر غير كافٍ/);
});

test('movementUsdAmount uses the rate stored on the movement', () => {
  assert.equal(movementUsdAmount(createCashMovement({ ...baseInput(), exchangeRate: 500 })), 200);
});

test('buildSaleMovement maps each payment method to exactly one account', () => {
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'cash' })?.toAccount, SAFE);
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'card' })?.toAccount, BANK);
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'qr_nfc' })?.toAccount, BANK);
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'bank_transfer', transferReference: 'OP-1', transferReceiptImage: 'data:image/png;base64,AAAA' })?.toAccount, BANK);
});

test('buildSaleMovement returns null when the transaction has no usable rate', () => {
  assert.equal(buildSaleMovement({ ...saleFixture(), exchangeRateUsed: undefined }), null);
  assert.equal(buildSaleMovement({ ...saleFixture(), exchangeRateUsed: Number.NaN }), null);
});

test('a bank-transfer sale never changes the safe balance', () => {
  const sale = buildSaleMovement({ ...saleFixture(), paymentMethod: 'bank_transfer', transferReference: 'OP-9', transferReceiptImage: 'data:image/png;base64,AAAA' });
  assert.ok(sale);
  assert.equal(computeAccountBalances([sale]).safe, 0);
  assert.equal(computeAccountBalances([sale]).bank, 100000);
});

test('buildReceiptMovements creates one supplier movement per restock invoice', () => {
  const results = buildReceiptMovements([receiptFixture(), { ...receiptFixture(), id: 'sale-2', type: 'sale' }]);
  assert.equal(results.length, 1);
  assert.equal(results[0].kind, GOODS_RECEIPT);
  assert.equal(results[0].toAccount, SUPPLIER);
  assert.equal(results[0].amount, 70000);
});

test('mergeMovementsById ignores duplicate sourceId', () => {
  const first = createCashMovement({ ...baseInput(), sourceId: 'sale-1' });
  const again = createCashMovement({ ...baseInput(), sourceId: 'sale-1' });
  assert.equal(mergeMovementsById([], [first, again]).length, 1);
});
