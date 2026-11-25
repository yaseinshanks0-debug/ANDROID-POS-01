/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  QBPOS_AVAILABLE_QTY_FORMULAS,
  QBPOS_INVOICE_NUMBERINGS,
  QBPOS_PARITY_SOURCES,
  QBPOS_ROUNDING_MODES,
  type AppLanguage,
  type CartItem,
  type QbposParityConfig,
} from './types';
import { getCartItemUnitPricing } from './pos-calculations';

/**
 * Derived QBPOS arithmetic defaults. These are assumptions recorded as company
 * settings, not verified QBPOS behavior; rules stay `pending` until a second
 * independent live source confirms them.
 */
export const DEFAULT_QBPOS_PARITY_CONFIG = {
  source: QBPOS_PARITY_SOURCES.DERIVED,
  discountBeforeTax: true,
  roundingMode: QBPOS_ROUNDING_MODES.HALF_UP,
  decimals: 2,
  shippingTaxable: false,
  availableQtyFormula: QBPOS_AVAILABLE_QTY_FORMULAS.ON_HAND_HELD_PENDING,
  invoiceNumbering: QBPOS_INVOICE_NUMBERINGS.SEQUENTIAL_MAX_PLUS_ONE,
  allowNegativeAvailableQuantity: false,
} as const satisfies QbposParityConfig;

/** Fills missing company values with the derived defaults. */
export function resolveQbposParityConfig(
  config?: Partial<QbposParityConfig>
): QbposParityConfig {
  return { ...DEFAULT_QBPOS_PARITY_CONFIG, ...(config || {}) };
}

/** QBPOS-shaped receipt line. Existing `CartItem` values are adapted, not replaced. */
export interface QbposReceiptLineInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number;
  unitCost?: number;
  discountPercent?: number;
  realDiscountPercent?: number;
  priceLevel?: number;
  taxCode?: string;
  taxRatePercent?: number;
  commissionPercent?: number;
  commissionAmount?: number;
  isKit?: boolean;
  isReturned?: boolean;
}

export interface QbposLineItemResult {
  extPrice: number;
  extCost: number;
  extOriginalPrice: number;
  extDiscount: number;
  extTax: number;
  unitDiscount: number;
  realDiscPct: number;
  commissionAmount: number;
}

/** Single company tax context, mirroring the existing `settings` fields. */
export interface QbposTaxContext {
  taxRatePercent: number;
  isTaxInclusive: boolean;
  collectTax: boolean;
  shippingAmount: number;
}

export interface QbposReceiptTotalsInput {
  lines: readonly QbposReceiptLineInput[];
  tax: QbposTaxContext;
  globalDiscountPercent?: number;
  globalDiscountFixedAmount?: number;
}

export interface QbposReceiptTotalsResult {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  taxableSales: number;
}

export interface QbposAvailableQtyInput {
  onHand: number;
  held: number;
  pending: number;
}

export interface CartItemAdapterOptions {
  targetCurrency?: string;
  exchangeRates?: Record<string, number>;
  language?: AppLanguage;
}

interface LineRawValues {
  gross: number;
  discount: number;
  net: number;
  rate: number;
}

/** Half-up with a tiny tolerance for binary representation of decimal halves. */
export function roundHalfUpDerived(value: number, decimals: 2 = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  const scaled = Math.abs(value) * factor;
  const rounded = Math.floor(scaled + 0.5 + 1e-9);
  return (value < 0 ? -1 : 1) * rounded / factor;
}

function safeRate(rate: number | undefined): number {
  return Number.isFinite(rate) ? Math.max(0, rate as number) : 0;
}

function safeDiscount(percent: number | undefined): number {
  return Number.isFinite(percent) ? Math.max(0, Math.min(100, percent as number)) : 0;
}

function lineRawValues(line: QbposReceiptLineInput, rateOverride?: number): LineRawValues {
  const quantity = Number.isFinite(line.quantity) ? line.quantity : 0;
  const unitPrice = Number.isFinite(line.unitPrice) ? Math.max(0, line.unitPrice) : 0;
  const gross = quantity > 0 ? quantity * unitPrice : 0;
  const discount = gross * safeDiscount(line.discountPercent) / 100;
  return {
    gross,
    discount,
    net: Math.max(0, gross - discount),
    rate: safeRate(rateOverride ?? line.taxRatePercent),
  };
}

function hasLineValues(line: QbposReceiptLineInput): boolean {
  return (
    Boolean(line) &&
    Number.isFinite(line.quantity) &&
    line.quantity > 0 &&
    Number.isFinite(line.unitPrice) &&
    line.unitPrice >= 0
  );
}

/** R-SALE-3: derive all receipt-item extension fields from a single line. */
export function computeLineItemDerived(
  line: QbposReceiptLineInput,
  cfg: QbposParityConfig = DEFAULT_QBPOS_PARITY_CONFIG
): QbposLineItemResult {
  const empty: QbposLineItemResult = {
    extPrice: 0,
    extCost: 0,
    extOriginalPrice: 0,
    extDiscount: 0,
    extTax: 0,
    unitDiscount: 0,
    realDiscPct: 0,
    commissionAmount: 0,
  };
  if (!hasLineValues(line)) return empty;

  const round = (value: number) => roundHalfUpDerived(value, cfg.decimals);
  const raw = lineRawValues(line);
  const quantity = line.quantity;
  const discountPercent = safeDiscount(line.discountPercent);
  const cost = Number.isFinite(line.unitCost) ? Math.max(0, line.unitCost as number) : 0;
  const originalPrice = Number.isFinite(line.originalPrice)
    ? Math.max(0, line.originalPrice as number)
    : line.unitPrice;
  const commissionPercent = safeRate(line.commissionPercent);
  const commissionAmount = Number.isFinite(line.commissionAmount)
    ? Math.max(0, line.commissionAmount as number)
    : round(raw.gross * commissionPercent / 100);

  return {
    extPrice: round(raw.gross),
    extCost: round(quantity * cost),
    extOriginalPrice: round(quantity * originalPrice),
    extDiscount: round(raw.discount),
    extTax: round(raw.net * raw.rate / 100),
    unitDiscount: round(line.unitPrice * discountPercent / 100),
    realDiscPct: Number.isFinite(line.realDiscountPercent)
      ? (line.realDiscountPercent as number)
      : discountPercent,
    commissionAmount,
  };
}

/** R-SALE-2 / R-TAX-4: all derived receipt totals in one pass. */
export function computeReceiptTotalsDerived(
  input: QbposReceiptTotalsInput,
  cfg: QbposParityConfig = DEFAULT_QBPOS_PARITY_CONFIG
): QbposReceiptTotalsResult {
  const round = (value: number) => roundHalfUpDerived(value, cfg.decimals);
  const lines = (input.lines || []).filter(hasLineValues);
  const rate = safeRate(input.tax.taxRatePercent);
  const shipping = round(input.tax.shippingAmount);

  const linesWithRate = lines.map((line) => ({ ...line, taxRatePercent: rate }));
  const rawLines = linesWithRate.map((line) => lineRawValues(line, rate));
  const perLine = linesWithRate.map((line) => computeLineItemDerived(line, cfg));

  const grossRaw = rawLines.reduce((sum, raw) => sum + raw.gross, 0);
  const lineDiscountRaw = rawLines.reduce((sum, raw) => sum + raw.discount, 0);

  const globalDiscountRaw = resolveGlobalDiscount(input, grossRaw);
  const receiptLevel = cfg.roundingMode === QBPOS_ROUNDING_MODES.RECEIPT_LEVEL;

  const subtotal = receiptLevel ? round(grossRaw) : round(sumValues(perLine, 'extPrice'));
  const lineDiscount = receiptLevel
    ? round(lineDiscountRaw)
    : round(sumValues(perLine, 'extDiscount'));
  const discount = round(
    Math.min(subtotal, Math.max(0, lineDiscount + round(globalDiscountRaw)))
  );
  const net = Math.max(0, round(subtotal - discount));

  const taxableLines = lines.filter((line) => Boolean(line.taxCode));
  const taxableBasisLines = taxableLines.length > 0 ? taxableLines : lines;
  const taxableRaw = taxableBasisLines
    .map((line) => lineRawValues(line, rate))
    .reduce((sum, raw) => sum + raw.net, 0);

  let tax = 0;
  let total: number;
  const taxableSales = input.tax.collectTax ? round(taxableRaw) : 0;

  if (!input.tax.collectTax || rate === 0) {
    total = round(net + shipping);
  } else if (input.tax.isTaxInclusive) {
    const inclusiveBase = cfg.discountBeforeTax
      ? net + (cfg.shippingTaxable ? shipping : 0)
      : grossRaw + (cfg.shippingTaxable ? shipping : 0);
    tax = round(inclusiveBase - inclusiveBase / (1 + rate / 100));
    total = round(net + shipping);
  } else if (cfg.discountBeforeTax) {
    // One clamped tax base in both rounding modes: the global discount belongs
    // in the base, and an over-discounted receipt must never yield negative tax.
    const taxBase = Math.max(0, net + (cfg.shippingTaxable ? shipping : 0));
    tax = round(taxBase * rate / 100);
    total = round(net + shipping + tax);
  } else {
    const preDiscountBase = subtotal + (cfg.shippingTaxable ? shipping : 0);
    tax = round(preDiscountBase * rate / 100);
    total = round(preDiscountBase + tax - discount);
  }

  return { subtotal, discount, shipping, tax, total, taxableSales };
}

function sumValues(
  values: readonly QbposLineItemResult[],
  key: 'extPrice' | 'extDiscount' | 'extTax'
): number {
  return values.reduce((sum, value) => sum + value[key], 0);
}

function resolveGlobalDiscount(input: QbposReceiptTotalsInput, subtotal: number): number {
  const fixed = Number.isFinite(input.globalDiscountFixedAmount)
    ? Math.max(0, input.globalDiscountFixedAmount as number)
    : 0;
  if (fixed > 0) return Math.min(subtotal, fixed);
  return subtotal * safeDiscount(input.globalDiscountPercent) / 100;
}

/** R-ITEM-3: caller supplies on-hand/held/pending; no Product schema change. */
export function computeAvailableQuantityDerived(
  input: QbposAvailableQtyInput,
  cfg: QbposParityConfig = DEFAULT_QBPOS_PARITY_CONFIG
): number {
  const onHand = Number.isFinite(input.onHand) ? input.onHand : 0;
  const held = Number.isFinite(input.held) ? input.held : 0;
  const pending = Number.isFinite(input.pending) ? input.pending : 0;
  const available = onHand - held - pending;
  return cfg.allowNegativeAvailableQuantity ? available : Math.max(0, available);
}

/** R-SALE-5: largest existing number + 1, per company (caller filters). */
export function nextInvoiceNumberDerived(
  existingNumbers: readonly number[],
  _cfg: QbposParityConfig = DEFAULT_QBPOS_PARITY_CONFIG
): number {
  const valid = (existingNumbers || []).filter(
    (value): value is number => Number.isFinite(value) && value >= 0
  );
  return valid.length === 0 ? 1 : Math.max(...valid) + 1;
}

/** Adapts today's `CartItem` into the QBPOS-shaped line without changing it. */
export function fromCartItem(
  item: CartItem,
  options: CartItemAdapterOptions = {}
): QbposReceiptLineInput {
  const pricing = getCartItemUnitPricing(
    item,
    options.targetCurrency,
    options.exchangeRates,
    options.language
  );
  return {
    productId: item.product.id,
    quantity: item.quantity,
    unitPrice: pricing.unitPrice,
    originalPrice: item.product.previousSellingPrice,
    unitCost: item.product.costPrice,
    discountPercent: item.itemDiscountPercent,
  };
}
