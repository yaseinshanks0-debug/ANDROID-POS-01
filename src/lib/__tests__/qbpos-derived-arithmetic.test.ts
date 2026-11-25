/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAvailableQuantityDerived,
  computeLineItemDerived,
  computeReceiptTotalsDerived,
  DEFAULT_QBPOS_PARITY_CONFIG,
  fromCartItem,
  nextInvoiceNumberDerived,
  resolveQbposParityConfig,
  roundHalfUpDerived,
} from '../qbpos-derived-arithmetic.ts';
import type {
  QbposReceiptLineInput,
  QbposReceiptTotalsInput,
  QbposTaxContext,
} from '../qbpos-derived-arithmetic.ts';
import { QBPOS_ROUNDING_MODES } from '../types.ts';
import type { CartItem, Product } from '../types.ts';

const taxContext = (overrides: Partial<QbposTaxContext> = {}): QbposTaxContext => ({
  taxRatePercent: 0,
  isTaxInclusive: false,
  collectTax: true,
  shippingAmount: 0,
  ...overrides,
});

const line = (overrides: Partial<QbposReceiptLineInput> = {}): QbposReceiptLineInput => ({
  productId: 'prod-1',
  quantity: 1,
  unitPrice: 100,
  ...overrides,
});

const receipt = (
  lines: readonly QbposReceiptLineInput[],
  tax: QbposTaxContext
): QbposReceiptTotalsInput => ({ lines, tax });

const product: Product = {
  id: 'prod-adapter',
  name: 'منتج اختبار',
  sku: 'ADAPTER-1',
  barcode: 'ADAPTER-1-BC',
  category: 'General',
  costPrice: 10,
  sellingPrice: 100,
  previousSellingPrice: 120,
  stock: 10,
  minStockAlert: 1,
  updatedAt: '2026-11-25T00:00:00.000Z',
};

test('half-up rounding handles binary floating-point boundaries', () => {
  assert.equal(roundHalfUpDerived(1.005), 1.01);
  assert.equal(roundHalfUpDerived(2.675), 2.68);
  assert.equal(roundHalfUpDerived(-1.005), -1.01);
});

test('R-SALE-2: line discount is applied before tax', () => {
  const result = computeReceiptTotalsDerived(
    receipt([line({ quantity: 2, unitPrice: 100, discountPercent: 10 })], taxContext({ taxRatePercent: 15 }))
  );

  assert.equal(result.subtotal, 200);
  assert.equal(result.discount, 20);
  assert.equal(result.tax, 27);
  assert.equal(result.total, 207);
});

test('R-SALE-2: receipt-level rounding differs from per-line rounding', () => {
  const lines = [
    line({ productId: 'p1', unitPrice: 10.005 }),
    line({ productId: 'p2', unitPrice: 10.005 }),
    line({ productId: 'p3', unitPrice: 10.005 }),
  ];
  const input = receipt(lines, taxContext());

  const perLine = computeReceiptTotalsDerived(input, DEFAULT_QBPOS_PARITY_CONFIG);
  const atReceiptLevel = computeReceiptTotalsDerived(
    input,
    resolveQbposParityConfig({ roundingMode: QBPOS_ROUNDING_MODES.RECEIPT_LEVEL })
  );

  assert.equal(perLine.subtotal, 30.03);
  assert.equal(atReceiptLevel.subtotal, 30.02);
});

test('R-TAX-4: shippingTaxable setting controls the tax base', () => {
  const input = receipt(
    [line({ unitPrice: 100 })],
    taxContext({ taxRatePercent: 10, shippingAmount: 10 })
  );

  const excluded = computeReceiptTotalsDerived(input);
  assert.equal(excluded.tax, 10);
  assert.equal(excluded.total, 120);

  const included = computeReceiptTotalsDerived(
    input,
    resolveQbposParityConfig({ shippingTaxable: true })
  );
  assert.equal(included.tax, 11);
  assert.equal(included.total, 121);
});

test('R-TAX-1: collectTax=false and tax-inclusive prices are respected', () => {
  const input = receipt([line({ unitPrice: 115 })], taxContext({ taxRatePercent: 15 }));

  const notCollected = computeReceiptTotalsDerived(
    receipt([line({ unitPrice: 115 })], taxContext({ taxRatePercent: 15, collectTax: false }))
  );
  assert.equal(notCollected.tax, 0);
  assert.equal(notCollected.total, 115);

  const inclusive = computeReceiptTotalsDerived(
    receipt([line({ unitPrice: 115 })], taxContext({ taxRatePercent: 15, isTaxInclusive: true }))
  );
  assert.equal(inclusive.tax, 15);
  assert.equal(inclusive.total, 115);
  assert.equal(input.lines.length, 1);
});

test('R-SALE-3: line extension fields are derived from quantity, price and discount', () => {
  const result = computeLineItemDerived(
    line({
      quantity: 3,
      unitPrice: 20.125,
      originalPrice: 25,
      unitCost: 10,
      discountPercent: 10,
      taxRatePercent: 15,
    })
  );

  assert.equal(result.extPrice, 60.38);
  assert.equal(result.extOriginalPrice, 75);
  assert.equal(result.extCost, 30);
  assert.equal(result.extDiscount, 6.04);
  assert.equal(result.extTax, 8.15);
  assert.equal(result.unitDiscount, 2.01);
  assert.equal(result.realDiscPct, 10);
});

test('R-ITEM-3: available quantity is on-hand minus held minus pending', () => {
  assert.equal(
    computeAvailableQuantityDerived({ onHand: 50, held: 8, pending: 7 }),
    35
  );
});

test('R-ITEM-3: negative availability is clamped unless the setting allows it', () => {
  const input = { onHand: 2, held: 5, pending: 0 };

  assert.equal(computeAvailableQuantityDerived(input), 0);
  assert.equal(
    computeAvailableQuantityDerived(
      input,
      resolveQbposParityConfig({ allowNegativeAvailableQuantity: true })
    ),
    -3
  );
});

test('R-SALE-5: invoice numbers are sequential max-plus-one', () => {
  assert.equal(nextInvoiceNumberDerived([4, 9, 2]), 10);
  assert.equal(nextInvoiceNumberDerived([]), 1);
  assert.equal(nextInvoiceNumberDerived([1, -3, Number.NaN, 7]), 8);
});

test('company settings are not constants: tax rate comes from the input', () => {
  const totals = (rate: number) =>
    computeReceiptTotalsDerived(
      receipt([line({ quantity: 2, unitPrice: 100 })], taxContext({ taxRatePercent: rate }))
    );

  assert.equal(totals(5).tax, 10);
  assert.equal(totals(20).tax, 40);
});

test('collectTax=false reports zero taxable sales', () => {
  const result = computeReceiptTotalsDerived(
    receipt([line({ quantity: 2 })], taxContext({ taxRatePercent: 15, collectTax: false }))
  );

  assert.equal(result.taxableSales, 0);
  assert.equal(result.tax, 0);
});

test('fromCartItem adapts the existing CartItem shape without mutating it', () => {
  const cart: CartItem = { product, quantity: 2, itemDiscountPercent: 5, selectedSaleUnit: 'unit' };

  const adapted = fromCartItem(cart);

  assert.equal(adapted.unitPrice, 100);
  assert.equal(adapted.quantity, 2);
  assert.equal(adapted.discountPercent, 5);
  assert.equal(adapted.originalPrice, 120);
  assert.equal(adapted.unitCost, 10);
  assert.equal(cart.product.sellingPrice, 100);
});

test('R-SALE-2: global discount is included in the tax base in both rounding modes', () => {
  const input: QbposReceiptTotalsInput = {
    lines: [line({ unitPrice: 100 })],
    tax: taxContext({ taxRatePercent: 10 }),
    globalDiscountPercent: 10,
  };

  const perLine = computeReceiptTotalsDerived(input);
  assert.equal(perLine.subtotal, 100);
  assert.equal(perLine.discount, 10);
  assert.equal(perLine.tax, 9);
  assert.equal(perLine.total, 99);

  const atReceiptLevel = computeReceiptTotalsDerived(
    input,
    resolveQbposParityConfig({ roundingMode: QBPOS_ROUNDING_MODES.RECEIPT_LEVEL })
  );
  assert.equal(atReceiptLevel.tax, 9);
  assert.equal(atReceiptLevel.total, 99);
});

test('R-SALE-2: over-discount never produces negative tax or total', () => {
  const input: QbposReceiptTotalsInput = {
    lines: [line({ unitPrice: 100, discountPercent: 100 })],
    tax: taxContext({ taxRatePercent: 10 }),
    globalDiscountPercent: 10,
  };

  const perLine = computeReceiptTotalsDerived(input);
  assert.equal(perLine.discount, 100);
  assert.equal(perLine.tax, 0);
  assert.equal(perLine.total, 0);

  const atReceiptLevel = computeReceiptTotalsDerived(
    input,
    resolveQbposParityConfig({ roundingMode: QBPOS_ROUNDING_MODES.RECEIPT_LEVEL })
  );
  assert.equal(atReceiptLevel.discount, 100);
  assert.equal(atReceiptLevel.tax, 0);
  assert.equal(atReceiptLevel.total, 0);
});

test('R-TAX-4: tax-inclusive receipts still report taxable sales', () => {
  const result = computeReceiptTotalsDerived(
    receipt([line({ unitPrice: 115 })], taxContext({ taxRatePercent: 15, isTaxInclusive: true }))
  );

  assert.equal(result.tax, 15);
  assert.equal(result.total, 115);
  assert.equal(result.taxableSales, 115);
});
