/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as schema from '../schema.ts';
import {
  computeAtomicCheckoutStateTransition,
  type OperationalLedgerState,
} from '../../lib/pos-calculations.ts';
import { generateTransactionId, normalizeRestoredProducts } from '../../lib/inventory-rules.ts';
import type { CartItem, Product, Transaction } from '../../lib/types.ts';

type TableShape = Record<string, unknown>;

function exportedColumns(exportName: string): Set<string> {
  const table = (schema as unknown as TableShape)[exportName];
  assert.ok(table, `schema.ts must export the table "${exportName}"`);
  return new Set(Object.keys(table as TableShape));
}

type ColumnExpectation = readonly [exportName: string, columns: readonly string[]];

const QBPOS_TABLES: readonly ColumnExpectation[] = [
  [
    'purchaseOrders',
    ['id', 'companyId', 'orderNumber', 'supplierId', 'branchId', 'status', 'orderDate', 'expectedDate', 'totalAmount', 'notes'],
  ],
  [
    'purchaseOrderItems',
    ['id', 'orderId', 'productId', 'quantityOrdered', 'quantityReceived', 'unitCost', 'totalCost'],
  ],
  [
    'salesOrders',
    ['id', 'companyId', 'orderNumber', 'customerId', 'status', 'orderDate', 'totalAmount', 'depositAmount'],
  ],
  ['salesOrderItems', ['id', 'orderId', 'productId', 'quantity', 'quantityCommitted', 'unitPrice', 'total']],
  ['layaways', ['id', 'companyId', 'saleId', 'customerId', 'status', 'totalAmount', 'balanceDue', 'dueDate']],
  ['workOrders', ['id', 'companyId', 'orderNumber', 'customerId', 'status', 'totalAmount']],
  ['discounts', ['id', 'companyId', 'code', 'name', 'nameAr', 'percent', 'amount', 'active']],
  ['discountItems', ['id', 'discountId', 'productId', 'discountPrice1', 'discountPrice5']],
  [
    'priceAdjustments',
    ['id', 'companyId', 'productId', 'oldPrice', 'newPrice', 'changePercent', 'effectiveDate'],
  ],
  [
    'eftTransactions',
    ['id', 'companyId', 'saleId', 'cardType', 'authCode', 'last4', 'amount', 'status'],
  ],
  ['timeCards', ['id', 'companyId', 'employeeId', 'clockIn', 'clockOut', 'breakMinutes']],
  [
    'physicalInventoryCounts',
    ['id', 'companyId', 'productId', 'branchId', 'countedQuantity', 'systemQuantity', 'difference', 'countedAt'],
  ],
  [
    'receiptTaxComponents',
    ['id', 'saleId', 'taxCode', 'taxAgency', 'taxableAmount', 'taxAmount'],
  ],
];

const QBPOS_MODIFIED_COLUMNS: readonly ColumnExpectation[] = [
  [
    'products',
    [
      'taxCode', 'taxPercent', 'msrp', 'priceLevel1', 'priceLevel4', 'alu', 'attribute', 'size',
      'manufacturer', 'serialTracking', 'commissionEligible', 'rewardsEligible', 'reorderPoint',
      'onOrderQty', 'heldQty', 'availableQty', 'marginPercent', 'markupPercent',
      'lastReceivedDate', 'lastSaleDate', 'unorderable',
    ],
  ],
  ['suppliers', ['vendorCode', 'street', 'city', 'state', 'zip', 'terms', 'taxId']],
  [
    'customers',
    [
      'firstName', 'lastName', 'company', 'billToStreet', 'billToCity', 'billToState', 'billToZip',
      'phone2', 'phone3', 'phone4', 'taxCode', 'priceLevel', 'creditLimit', 'accountBalance',
      'rewardsBalance', 'acceptChecks',
    ],
  ],
  [
    'sales',
    [
      'receiptType', 'taxLocation', 'shipping', 'shippingTaxCode', 'shippingTaxPercent',
      'shippingAmount', 'taxableSales', 'totalSavings', 'totalMSRPSavings', 'promoCode',
      'tenderTip', 'comments',
    ],
  ],
  [
    'saleItems',
    [
      'originalPrice', 'priceLevel', 'extCost', 'extDiscount', 'extTax', 'unitDiscount',
      'realDiscountPercent', 'commissionPercent', 'commissionAmount', 'taxCode', 'returnedFlag', 'kitFlag',
    ],
  ],
  ['payments', ['tipAmount', 'cardType']],
  ['purchases', ['voucherStatus', 'freight', 'fees', 'memoLinkage']],
  ['stockMovements', ['costBefore', 'costAfter', 'slipNumber', 'documentType']],
  ['users', ['employeeCode', 'commissionEligible']],
  ['storeSettings', ['taxes', 'priceLevels', 'general', 'sales', 'merchant']],
  ['branches', ['storeCode', 'storeNumber', 'heading1', 'heading6', 'isHeadquarters']],
];

test('schema exports every table required by the QBPOS entity map', () => {
  for (const [exportName, columns] of QBPOS_TABLES) {
    const actual = exportedColumns(exportName);
    const missing = columns.filter((column) => !actual.has(column));
    assert.deepEqual(missing, [], `${exportName} is missing QBPOS columns: ${missing.join(', ')}`);
  }
});

test('schema extends existing tables with the QBPOS fields from the entity map', () => {
  for (const [exportName, columns] of QBPOS_MODIFIED_COLUMNS) {
    const actual = exportedColumns(exportName);
    const missing = columns.filter((column) => !actual.has(column));
    assert.deepEqual(missing, [], `${exportName} is missing QBPOS columns: ${missing.join(', ')}`);
  }
});

test('concurrent-checkout-stock-and-invoice: two sequential sales deduct stock once each with unique invoices', () => {
  const product: Product = {
    id: 'prod-parity-1',
    name: 'حناء خليجية',
    sku: 'PARITY-1',
    barcode: 'PARITY-BC-1',
    category: 'General',
    costPrice: 5,
    sellingPrice: 10,
    stock: 20,
    minStockAlert: 2,
    updatedAt: '2026-11-23T09:00:00.000Z',
  };
  const state: OperationalLedgerState = {
    products: [product],
    transactions: [],
    customers: [],
    stockMovements: [],
  };

  const makeTx = (id: string, nowIso: string): Transaction => ({
    id,
    idempotencyKey: `idem-${id}`,
    timestamp: nowIso,
    currency: 'SDG',
    items: [
      {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity: 3,
        unitPrice: 10,
        discountPercent: 0,
        total: 30,
      },
    ],
    subtotal: 30,
    taxRatePercent: 0,
    taxAmount: 0,
    discountAmount: 0,
    grandTotal: 30,
    paymentMethod: 'cash',
    amountTendered: 30,
    changeDue: 0,
    paymentStatus: 'paid',
    amountPaid: 30,
    debtAmount: 0,
    cashierName: 'Main Terminal',
    status: 'completed',
    syncStatus: 'synced',
  });
  const cart: CartItem[] = [{ product, quantity: 3, itemDiscountPercent: 0, selectedSaleUnit: 'unit' }];
  const basePayload = {
    cart,
    grandTotal: 30,
    debtAmount: 0,
    currency: 'SDG' as const,
    exchangeRates: { SDG: 1 },
    language: 'ar' as const,
  };

  const invoiceIds = [generateTransactionId(new Date('2026-11-23T10:00:00Z')), generateTransactionId(new Date('2026-11-23T10:00:00Z'))];
  assert.notEqual(invoiceIds[0], invoiceIds[1], 'invoice numbers must be unique');

  const first = computeAtomicCheckoutStateTransition(state, {
    ...basePayload,
    newTransaction: makeTx(invoiceIds[0], '2026-11-23T10:00:00.000Z'),
    nowIso: '2026-11-23T10:00:00.000Z',
  });
  const second = computeAtomicCheckoutStateTransition(first, {
    ...basePayload,
    cart: [{ ...cart[0], product: first.products[0] }],
    newTransaction: makeTx(invoiceIds[1], '2026-11-23T10:01:00.000Z'),
    nowIso: '2026-11-23T10:01:00.000Z',
  });

  assert.equal(first.products[0].stock, 17);
  assert.equal(second.products[0].stock, 14);
  assert.equal(second.stockMovements.length, 2, 'each sale creates exactly one stock deduction');
  assert.equal(second.transactions.length, 2);
});

test('old-backup-restore-after-schema-parity: legacy product without QBPOS fields restores with defaults', () => {
  const legacy = [
    {
      id: 'legacy-prod-1',
      name: 'حناء خليجية',
      sku: 'LEGACY-1',
      barcode: 'LEGACY-BC-1',
      category: 'General',
      costPrice: 4,
      sellingPrice: 9,
      stock: 7,
      minStockAlert: 1,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];
  const restored = normalizeRestoredProducts(legacy);

  assert.equal(restored.length, 1);
  assert.equal(restored[0].name, 'حناء خليجية');
  assert.equal(restored[0].stock, 7);
  assert.ok(restored[0].id, 'restored product keeps or receives a stable id');
});
