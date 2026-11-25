import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReportDataFreshness } from '../report-data-freshness';
import type {
  Product,
  StockMovement,
  Transaction,
} from '../types';

const REFERENCE_DATE = new Date('2026-11-25T12:00:00.000Z');

function makeProduct(id: string): Product {
  return {
    id,
    name: `منتج-${id}`,
    sku: `SKU-${id}`,
    barcode: `BC-${id}`,
    category: 'عام',
    costPrice: 10,
    sellingPrice: 20,
    stock: 5,
    minStockAlert: 1,
    updatedAt: '2026-11-25T10:00:00.000Z',
  };
}

function makeTransaction(id: string, timestamp: string): Transaction {
  return {
    id,
    idempotencyKey: `idem-${id}`,
    timestamp,
    items: [],
    subtotal: 20,
    taxRatePercent: 0,
    taxAmount: 0,
    discountAmount: 0,
    grandTotal: 20,
    paymentMethod: 'cash',
    amountTendered: 20,
    changeDue: 0,
    cashierName: 'كاشير',
    status: 'completed',
    syncStatus: 'synced',
  };
}

function makeStockMovement(id: string): StockMovement {
  return {
    id,
    timestamp: '2026-11-25T10:00:00.000Z',
    productId: 'prod-1',
    productName: 'منتج-1',
    type: 'restock',
    quantityChange: 5,
    previousStock: 0,
    newStock: 5,
    reason: 'opening stock',
  };
}

test('buildReportDataFreshness counts live records inside the 30-day window', () => {
  const result = buildReportDataFreshness(
    {
      products: [makeProduct('prod-1'), makeProduct('prod-2'), makeProduct('prod-3')],
      transactions: [
        makeTransaction('txn-1', '2026-11-25T09:00:00.000Z'),
        makeTransaction('txn-2', '2026-11-20T09:00:00.000Z'),
      ],
      stockMovements: [makeStockMovement('mov-1')],
    },
    REFERENCE_DATE
  );

  assert.deepEqual(result, {
    productCount: 3,
    transactionCount: 2,
    stockMovementCount: 1,
    excludedTransactionCount: 0,
  });
});

test('buildReportDataFreshness excludes a transaction older than the window', () => {
  const result = buildReportDataFreshness(
    {
      products: [],
      transactions: [
        makeTransaction('txn-old', '2026-10-24T23:59:00.000Z'),
        makeTransaction('txn-new', '2026-11-24T09:00:00.000Z'),
      ],
      stockMovements: [],
    },
    REFERENCE_DATE
  );

  assert.equal(result.transactionCount, 2);
  assert.equal(result.excludedTransactionCount, 1);
});

test('buildReportDataFreshness keeps a transaction on the window boundary day', () => {
  const result = buildReportDataFreshness(
    {
      products: [],
      transactions: [makeTransaction('txn-boundary', '2026-10-26T00:00:00.000Z')],
      stockMovements: [],
    },
    REFERENCE_DATE
  );

  assert.equal(result.excludedTransactionCount, 0);
});

test('buildReportDataFreshness ignores invalid transaction timestamps safely', () => {
  const result = buildReportDataFreshness(
    {
      products: [],
      transactions: [makeTransaction('txn-invalid', 'not-a-date')],
      stockMovements: [],
    },
    REFERENCE_DATE
  );

  assert.equal(result.transactionCount, 1);
  assert.equal(result.excludedTransactionCount, 0);
});

test('buildReportDataFreshness returns zeros for empty collections', () => {
  const result = buildReportDataFreshness(
    { products: [], transactions: [], stockMovements: [] },
    REFERENCE_DATE
  );

  assert.deepEqual(result, {
    productCount: 0,
    transactionCount: 0,
    stockMovementCount: 0,
    excludedTransactionCount: 0,
  });
});
