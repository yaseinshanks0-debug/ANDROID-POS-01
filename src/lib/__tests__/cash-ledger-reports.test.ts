/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { CashMovement } from '../cash-ledger';
import {
  CASH_MOVEMENT_KINDS,
  LEDGER_ACCOUNTS,
  createCashMovement,
} from '../cash-ledger';
import {
  buildCashStatement,
  buildCapitalReport,
  buildFxDifference,
  buildPerformanceReport,
} from '../cash-ledger-reports';
import { baseInput } from './cash-ledger-fixtures';

const {
  SALE_CASH,
  OWNER_WITHDRAWAL,
  SUPPLIER_PAYMENT,
  OPENING_BALANCE,
  SAFE_TO_BANK,
  GOODS_RECEIPT,
  EXPENSE_ACCRUAL,
  EXPENSE_SETTLEMENT,
} = CASH_MOVEMENT_KINDS;
const { SAFE, BANK, OWNER_EQUITY, SUPPLIER, INVENTORY } = LEDGER_ACCOUNTS;

test('a later rate change does not alter a stored sale USD value', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const report = buildPerformanceReport([sale]);
  assert.equal(report.revenueUsd, 250);
  assert.equal(buildPerformanceReport([sale], 500).revenueUsd, 250);
});

test('movements without a usable rate are excluded and counted', () => {
  const broken = { ...baseInput(), exchangeRate: Number.NaN } as CashMovement;
  const report = buildPerformanceReport([broken]);
  assert.equal(report.revenueUsd, 0);
  assert.equal(report.excludedWithoutRate, 1);
});

test('owner withdrawals and supplier payments never reduce operating profit', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const draw = createCashMovement({ ...baseInput(), kind: OWNER_WITHDRAWAL, fromAccount: BANK, toAccount: OWNER_EQUITY, amount: 90000, exchangeRate: 400, referenceNumber: 'OP-2', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const pay = createCashMovement({ ...baseInput(), kind: SUPPLIER_PAYMENT, fromAccount: BANK, toAccount: SUPPLIER, amount: 70000, exchangeRate: 400, referenceNumber: 'OP-3', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const report = buildPerformanceReport([sale, draw, pay]);
  assert.equal(report.operatingExpensesUsd, 0);
  assert.equal(report.operatingProfitUsd, 250);
});

test('fx difference is a separate line and does not enter the sale margin', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const report = buildPerformanceReport([sale], 500);
  assert.equal(report.operatingProfitUsd, 250);
  assert.equal(report.fxDifferenceUsd, buildFxDifference([sale], 500));
  assert.notEqual(report.fxDifferenceUsd, 0);
});

test('buildCapitalReport shows historical USD capital and a labelled today-rate SDG view', () => {
  const opening = createCashMovement({ ...baseInput(), kind: OPENING_BALANCE, amount: 400000, exchangeRate: 400, fromAccount: OWNER_EQUITY, toAccount: SAFE });
  const report = buildCapitalReport([opening], 500);
  assert.equal(report.openingCapitalUsd, 1000);
  assert.equal(report.closingCapitalSdgAtToday, 500000);
});

test('buildCashStatement filters by date range', () => {
  const old = createCashMovement({ ...baseInput(), occurredAt: '2026-01-01T00:00:00.000Z' });
  const current = createCashMovement({ ...baseInput(), occurredAt: '2026-11-26T00:00:00.000Z' });
  const statement = buildCashStatement([old, current], SAFE, '2026-11-01T00:00:00.000Z', '2026-11-30T00:00:00.000Z');
  assert.equal(statement.movementCount, 1);
});

test('a depreciation is a negative FX loss that lowers net profit', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  assert.equal(buildFxDifference([sale], 500), -50);
  assert.equal(buildPerformanceReport([sale], 500).netProfitUsd, 200);
});

test('an internal safe-to-bank transfer has no net FX exposure', () => {
  const transfer = createCashMovement({ ...baseInput(), kind: SAFE_TO_BANK, fromAccount: SAFE, toAccount: BANK, amount: 100000, exchangeRate: 400, referenceNumber: 'OP-8', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  assert.equal(buildFxDifference([transfer], 500), 0);
});

test('a supplier payment has no net FX exposure', () => {
  const payment = createCashMovement({ ...baseInput(), kind: SUPPLIER_PAYMENT, fromAccount: BANK, toAccount: SUPPLIER, amount: 70000, exchangeRate: 400, referenceNumber: 'OP-9', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  assert.equal(buildFxDifference([payment], 500), 0);
});

test('a goods receipt is an FX gain when the SDG depreciates', () => {
  const receipt = createCashMovement({ ...baseInput(), kind: GOODS_RECEIPT, fromAccount: SUPPLIER, toAccount: INVENTORY, amount: 100000, exchangeRate: 400 });
  assert.equal(buildFxDifference([receipt], 500), 50);
});

test('a deferred expense is recognised once at its accrual-date rate', () => {
  const accrual = createCashMovement({ ...baseInput(), kind: EXPENSE_ACCRUAL, fromAccount: SUPPLIER, toAccount: SAFE, amount: 200000, exchangeRate: 400, occurredAt: '2026-11-01T00:00:00.000Z', settledAt: '2026-11-07T00:00:00.000Z' });
  const report = buildPerformanceReport([accrual], 500);
  assert.equal(report.operatingExpensesUsd, 500);
  assert.equal(report.excludedWithoutRate, 0);
});

test('settling a deferred expense later never double-counts it or touches the sale margin', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const accrual = createCashMovement({ ...baseInput(), kind: EXPENSE_ACCRUAL, fromAccount: SUPPLIER, toAccount: SAFE, amount: 200000, exchangeRate: 400, occurredAt: '2026-11-01T00:00:00.000Z', settledAt: '2026-11-07T00:00:00.000Z' });
  const settlement = createCashMovement({ ...baseInput(), kind: EXPENSE_SETTLEMENT, fromAccount: BANK, toAccount: SUPPLIER, amount: 200000, exchangeRate: 500, occurredAt: '2026-11-07T00:00:00.000Z', referenceNumber: 'OP-7', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const report = buildPerformanceReport([sale, accrual, settlement]);
  assert.equal(report.operatingExpensesUsd, 500);
  assert.equal(report.operatingProfitUsd, -250);
  assert.equal(report.fxDifferenceUsd, 0);
});
