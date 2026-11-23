/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  getDefaultPriceLevelIndex,
  normalizeQbposDocumentTypeKey,
  QBPOS_DOCUMENT_TYPE_KEYS,
} from '../pos-calculations.ts';
import type { CartItem, Product } from '../types.ts';

const product: Product = {
  id: 'prod-parity-calc',
  name: 'حناء خليجية',
  sku: 'PARITY-CALC',
  barcode: 'PARITY-CALC-BC',
  category: 'General',
  costPrice: 10,
  sellingPrice: 100,
  stock: 10,
  minStockAlert: 1,
  updatedAt: '2026-11-23T09:00:00.000Z',
};

const cart: CartItem[] = [{ product, quantity: 2, itemDiscountPercent: 0, selectedSaleUnit: 'unit' }];

test('R-TAX-1: CollectTax=false suppresses tax while keeping the same taxable subtotal', () => {
  const collected = calculateCartTotals(cart, 15, 0, false);
  const notCollected = calculateCartTotals(cart, 15, 0, false, undefined, undefined, 0, false);

  assert.equal(collected.taxAmount, 30);
  assert.equal(notCollected.subtotal, collected.subtotal);
  assert.equal(notCollected.netSubtotal, collected.netSubtotal);
  assert.equal(notCollected.taxAmount, 0);
  assert.equal(notCollected.grandTotal, notCollected.netSubtotal);
});

test('company-settings-not-hardcoded: different company tax settings produce different totals', () => {
  const low = calculateCartTotals(cart, 5, 0, false);
  const high = calculateCartTotals(cart, 20, 0, false);

  assert.equal(low.taxAmount, 10);
  assert.equal(high.taxAmount, 40);
  assert.notEqual(low.grandTotal, high.grandTotal);
});

test('R-PRICE-1: default price level comes from company configuration, not a code constant', () => {
  const levels = [
    { index: 1, name: 'Regular', isDefault: false },
    { index: 2, name: 'جملة', isDefault: true },
    { index: 3, name: 'Special', isDefault: false },
  ];

  assert.equal(getDefaultPriceLevelIndex(levels), 2);
  assert.equal(getDefaultPriceLevelIndex([{ index: 4, name: 'Only' }]), 4);
  assert.equal(getDefaultPriceLevelIndex([]), null);
});

test('R-SALE-1: localized document labels resolve to stable QBPOS type keys', () => {
  assert.equal(normalizeQbposDocumentTypeKey('Sale'), QBPOS_DOCUMENT_TYPE_KEYS.saleReceipt);
  assert.equal(normalizeQbposDocumentTypeKey('Return'), QBPOS_DOCUMENT_TYPE_KEYS.returnReceipt);
  assert.equal(normalizeQbposDocumentTypeKey('Adjustment'), QBPOS_DOCUMENT_TYPE_KEYS.qtyMemo);
  assert.equal(normalizeQbposDocumentTypeKey('Cost Adjustment'), QBPOS_DOCUMENT_TYPE_KEYS.costMemo);
  assert.equal(normalizeQbposDocumentTypeKey('Transfer In'), QBPOS_DOCUMENT_TYPE_KEYS.slipIn);
  assert.equal(normalizeQbposDocumentTypeKey('Transfer Out'), QBPOS_DOCUMENT_TYPE_KEYS.slipOut);
  assert.equal(normalizeQbposDocumentTypeKey('Held Receipt'), QBPOS_DOCUMENT_TYPE_KEYS.heldSaleReceipt);
  assert.equal(normalizeQbposDocumentTypeKey('unknown label'), null);
});
