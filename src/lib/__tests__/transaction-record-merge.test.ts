import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeTransactionRecord } from '../transaction-record-merge.ts';
import type { Transaction, TransactionInlineReturn } from '../types.ts';

const NOW = '2026-12-04T12:00:00.000Z';

function makeReturn(id: string, refundTotal: number): TransactionInlineReturn {
  return {
    id,
    saleId: 'tx-1',
    timestamp: NOW,
    refundTotal,
    items: [{ productId: 'p1', quantity: 1, refundAmount: refundTotal }],
  };
}

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    idempotencyKey: 'k1',
    timestamp: NOW,
    items: [
      { productId: 'p1', productName: 'Item', sku: 'S1', quantity: 2, unitPrice: 100, discountPercent: 0, total: 200 },
    ],
    subtotal: 200,
    taxRatePercent: 0,
    taxAmount: 0,
    discountAmount: 0,
    grandTotal: 200,
    paymentMethod: 'cash',
    amountTendered: 0,
    changeDue: 0,
    amountPaid: 0,
    debtAmount: 200,
    cashierName: 'Cashier',
    status: 'completed',
    syncStatus: 'pending',
    ...overrides,
  } as Transaction;
}

test('a stale transaction without returns never erases a recorded partial return', () => {
  const existing = makeTx({ returns: [makeReturn('r1', 100)], debtAmount: 100 });
  const incoming = makeTx({ debtAmount: 200 });

  const merged = mergeTransactionRecord(existing, incoming);

  assert.equal(merged.returns?.length, 1);
  assert.equal(merged.returns?.[0].refundTotal, 100);
  assert.equal(merged.debtAmount, 100);
});

test('a newer return is added instead of replacing the earlier return', () => {
  const existing = makeTx({ returns: [makeReturn('r1', 100)], debtAmount: 100 });
  const incoming = makeTx({ returns: [makeReturn('r2', 50)], debtAmount: 150 });

  const merged = mergeTransactionRecord(existing, incoming);

  assert.equal(merged.returns?.length, 2);
  assert.equal(
    merged.returns?.reduce((sum, ret) => sum + ret.refundTotal, 0),
    150
  );
  assert.equal(merged.debtAmount, 50);
});

test('higher debt settlement payment wins and keeps the return deduction', () => {
  const existing = makeTx({ returns: [makeReturn('r1', 100)], debtAmount: 100 });
  const incoming = makeTx({ amountPaid: 50, debtAmount: 150 });

  const merged = mergeTransactionRecord(existing, incoming);

  assert.equal(merged.amountPaid, 50);
  assert.equal(merged.returns?.length, 1);
  assert.equal(merged.debtAmount, 50);
});

test('voided status is never regressed by a stale completed transaction', () => {
  const existing = makeTx({ status: 'voided' });
  const incoming = makeTx({ status: 'completed' });

  const merged = mergeTransactionRecord(existing, incoming);

  assert.equal(merged.status, 'voided');
});
