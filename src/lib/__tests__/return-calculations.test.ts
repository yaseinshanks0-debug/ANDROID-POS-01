import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAtomicPartialReturnStateTransition,
  getReturnableSaleItems,
} from '../return-calculations.ts';
import type { Customer, Product, StockMovement, Transaction } from '../types.ts';

const NOW = '2026-12-04T12:00:00.000Z';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Item',
    category: 'General',
    price: 100,
    costPrice: 60,
    stock: 5,
    minStock: 1,
    updatedAt: NOW,
    ...overrides,
  } as Product;
}

function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: 'c1',
    name: 'Ali',
    phone: '1',
    totalDebt: 0,
    totalSpent: 0,
    loyaltyPoints: 0,
    lastVisit: NOW,
    ...overrides,
  } as Customer;
}

function makeSale(overrides: Partial<Transaction> = {}): Transaction {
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
    amountTendered: 200,
    changeDue: 0,
    amountPaid: 200,
    debtAmount: 0,
    cashierName: 'Cashier',
    status: 'completed',
    syncStatus: 'pending',
    customerId: 'c1',
    customerName: 'Ali',
    ...overrides,
  } as Transaction;
}

test('partial return restocks selected qty, appends return, and reduces customer spent', () => {
  const result = computeAtomicPartialReturnStateTransition({
    state: {
      products: [makeProduct({ stock: 3 })],
      transactions: [makeSale()],
      customers: [makeCustomer({ totalSpent: 200, totalDebt: 0, loyaltyPoints: 20 })],
      stockMovements: [],
    },
    payload: {
      transactionId: 'tx-1',
      reason: 'damaged',
      nowIso: NOW,
      items: [{ productId: 'p1', quantity: 1 }],
    },
    loyaltyRate: 0.1,
  });

  assert.equal(result.applied, true);
  assert.equal(result.products[0].stock, 4);
  assert.equal(result.transactions[0].returns?.length, 1);
  assert.equal(result.transactions[0].returns?.[0].refundTotal, 100);
  assert.equal(result.transactions[0].returns?.[0].reason, 'damaged');
  assert.equal(result.customers[0].totalSpent, 100);
  assert.equal(result.customers[0].totalDebt, 0);
  assert.equal(result.customers[0].updatedAt, NOW);
  assert.equal(result.stockMovements.length, 1);
  assert.equal(result.stockMovements[0].type, 'restock');
  assert.equal(result.stockMovements[0].quantityChange, 1);
});

test('debt sale return (option C): always records refund and reduces debt portion first by recorded amount', () => {
  const result = computeAtomicPartialReturnStateTransition({
    state: {
      products: [makeProduct({ stock: 1 })],
      transactions: [makeSale({ grandTotal: 200, amountPaid: 0, debtAmount: 200, amountTendered: 0, changeDue: 0, paymentMethod: 'cash' })],
      customers: [makeCustomer({ totalSpent: 200, totalDebt: 200, loyaltyPoints: 0 })],
      stockMovements: [],
    },
    payload: {
      transactionId: 'tx-1',
      reason: 'customer return',
      nowIso: NOW,
      items: [{ productId: 'p1', quantity: 1 }],
    },
  });

  assert.equal(result.applied, true);
  assert.equal(result.transactions[0].returns?.[0].refundTotal, 100);
  assert.equal(result.transactions[0].debtAmount, 100);
  assert.equal(result.customers[0].totalSpent, 100);
  assert.equal(result.customers[0].totalDebt, 100);
});

test('refund follows the billed amount after global discount', () => {
  const result = computeAtomicPartialReturnStateTransition({
    state: {
      products: [makeProduct({ stock: 0 })],
      transactions: [makeSale({ subtotal: 200, discountAmount: 20, grandTotal: 180 })],
      customers: [makeCustomer({ totalSpent: 180 })],
      stockMovements: [],
    },
    payload: {
      transactionId: 'tx-1',
      nowIso: NOW,
      items: [{ productId: 'p1', quantity: 1 }],
    },
  });

  assert.equal(result.applied, true);
  assert.equal(result.transactions[0].returns?.[0].refundTotal, 90);
  assert.equal(result.customers[0].totalSpent, 90);
});

test('getReturnableSaleItems reports returned and remaining quantities', () => {
  const first = computeAtomicPartialReturnStateTransition({
    state: {
      products: [makeProduct()],
      transactions: [makeSale()],
      customers: [makeCustomer()],
      stockMovements: [],
    },
    payload: {
      transactionId: 'tx-1',
      nowIso: NOW,
      items: [{ productId: 'p1', quantity: 1 }],
    },
  });

  const returnable = getReturnableSaleItems(first.transactions[0]);
  assert.equal(returnable[0].soldQuantity, 2);
  assert.equal(returnable[0].returnedQuantity, 1);
  assert.equal(returnable[0].remainingQuantity, 1);
  assert.equal(returnable[0].billedUnitPrice, 100);
});

test('supports multiple partial returns up to remaining quantity', () => {
  const first = computeAtomicPartialReturnStateTransition({
    state: {
      products: [makeProduct({ stock: 3 })],
      transactions: [makeSale()],
      customers: [makeCustomer({ totalSpent: 200, totalDebt: 0 })],
      stockMovements: [],
    },
    payload: { transactionId: 'tx-1', reason: 'r1', nowIso: NOW, items: [{ productId: 'p1', quantity: 1 }] },
  });
  const second = computeAtomicPartialReturnStateTransition({
    state: {
      products: first.products,
      transactions: first.transactions,
      customers: first.customers,
      stockMovements: first.stockMovements,
    },
    payload: { transactionId: 'tx-1', reason: 'r2', nowIso: '2026-12-04T12:05:00.000Z', items: [{ productId: 'p1', quantity: 1 }] },
  });

  assert.equal(second.applied, true);
  assert.equal(second.transactions[0].returns?.length, 2);
  assert.equal(second.products[0].stock, 5);
  assert.equal(second.customers[0].totalSpent, 0);

  const third = computeAtomicPartialReturnStateTransition({
    state: {
      products: second.products,
      transactions: second.transactions,
      customers: second.customers,
      stockMovements: second.stockMovements,
    },
    payload: { transactionId: 'tx-1', reason: 'r3', nowIso: '2026-12-04T12:06:00.000Z', items: [{ productId: 'p1', quantity: 1 }] },
  });
  assert.equal(third.applied, false);
  assert.equal(third.reason, 'quantity_exceeds_returnable');
});
