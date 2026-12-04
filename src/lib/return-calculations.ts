import { roundCurrencyValue } from './pos-calculations';
import {
  Transaction,
  TransactionInlineReturn,
  TransactionInlineReturnLineItem,
  Customer,
  Product,
  StockMovement,
} from './types';

export interface PartialReturnState {
  products: Product[];
  transactions: Transaction[];
  customers: Customer[];
  stockMovements: StockMovement[];
}

export interface PartialReturnItemInput {
  productId: string;
  quantity: number;
}

export interface PartialReturnPayload {
  transactionId: string;
  items: PartialReturnItemInput[];
  reason?: string;
  nowIso?: string;
  refundMethod?: string;
}

export interface PartialReturnResult extends PartialReturnState {
  applied: boolean;
  reason?: 'missing_transaction' | 'voided_transaction' | 'invalid_quantity' | 'quantity_exceeds_returnable';
  refundTotal: number;
}

function normalizeQuantity(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : 0;
}

function getReturnedQtyByProduct(transaction: Transaction): Map<string, number> {
  const map = new Map<string, number>();
  for (const ret of transaction.returns || []) {
    for (const item of ret.items || []) {
      map.set(
        item.productId,
        (map.get(item.productId) || 0) + normalizeQuantity(item.quantity)
      );
    }
  }
  return map;
}

export interface ReturnableSaleItem {
  productId: string;
  productName: string;
  soldQuantity: number;
  returnedQuantity: number;
  remainingQuantity: number;
  billedUnitPrice: number;
}

export function getReturnableSaleItems(transaction: Transaction): ReturnableSaleItem[] {
  const subtotal = Number(transaction.subtotal) > 0
    ? Number(transaction.subtotal)
    : (transaction.items || []).reduce((sum, line) => sum + (Number(line.total) || 0), 0);
  const grandTotalFactor =
    subtotal > 0 ? (Number(transaction.grandTotal) || 0) / subtotal : 0;
  const returned = getReturnedQtyByProduct(transaction);
  const byProduct = new Map<string, ReturnableSaleItem>();

  for (const item of transaction.items || []) {
    const sold = normalizeQuantity(item.quantity);
    const existing = byProduct.get(item.productId);
    if (existing) {
      existing.soldQuantity += sold;
      existing.remainingQuantity += sold;
      continue;
    }
    byProduct.set(item.productId, {
      productId: item.productId,
      productName: item.productName,
      soldQuantity: sold,
      returnedQuantity: 0,
      remainingQuantity: sold,
      billedUnitPrice: roundCurrencyValue(
        Math.max(0, ((Number(item.total) || 0) / Math.max(1, sold)) * grandTotalFactor)
      ),
    });
  }

  return Array.from(byProduct.values()).map((entry) => {
    const alreadyReturned = returned.get(entry.productId) || 0;
    return {
      ...entry,
      returnedQuantity: alreadyReturned,
      remainingQuantity: Math.max(0, entry.soldQuantity - alreadyReturned),
    };
  });
}

/**
 * Pure atomic transition for a partial sale return without changing the original invoice status.
 * Supports multiple returns per invoice until the sold quantity is exhausted.
 */
export function computeAtomicPartialReturnStateTransition(input: {
  state: PartialReturnState;
  payload: PartialReturnPayload;
  loyaltyRate?: number;
}): PartialReturnResult {
  const { state, payload, loyaltyRate } = input;
  const txn = state.transactions.find((t) => t.id === payload.transactionId);
  const base = {
    ...state,
    applied: false,
    refundTotal: 0,
  };

  if (!txn) return { ...base, reason: 'missing_transaction' };
  if (txn.status === 'voided') {
    return { ...base, reason: 'voided_transaction' };
  }

  const byId = new Map<string, PartialReturnItemInput>();
  for (const item of payload.items || []) {
    if (!item?.productId) continue;
    const qty = normalizeQuantity(item.quantity);
    if (qty <= 0) return { ...base, reason: 'invalid_quantity' };
    byId.set(item.productId, { productId: item.productId, quantity: qty });
  }
  if (byId.size === 0) return { ...base, reason: 'invalid_quantity' };

  const soldQtyByProduct = new Map<string, number>();
  for (const item of txn.items || []) {
    soldQtyByProduct.set(
      item.productId,
      (soldQtyByProduct.get(item.productId) || 0) + normalizeQuantity(item.quantity)
    );
  }
  const returnedQtyByProduct = getReturnedQtyByProduct(txn);

  // Billed refund per unit: allocate grand total proportionally across line totals.
  // This preserves global discount/tax impact (option C: return is always recorded as refund amount).
  const subtotal = Number(txn.subtotal) > 0
    ? Number(txn.subtotal)
    : (txn.items || []).reduce((sum, line) => sum + (Number(line.total) || 0), 0);
  const grandTotalFactor = subtotal > 0 ? (Number(txn.grandTotal) || 0) / subtotal : 0;

  const billedUnitPriceByProduct = new Map<string, number>();
  for (const item of txn.items || []) {
    if (billedUnitPriceByProduct.has(item.productId)) continue;
    const soldQty = Math.max(1, normalizeQuantity(item.quantity));
    const lineUnit = (Number(item.total) || 0) / soldQty;
    billedUnitPriceByProduct.set(
      item.productId,
      roundCurrencyValue(Math.max(0, lineUnit * grandTotalFactor))
    );
  }

  let refundTotal = 0;
  const returnItems: TransactionInlineReturnLineItem[] = [];
  for (const item of byId.values()) {
    const soldQty = soldQtyByProduct.get(item.productId) || 0;
    const alreadyReturned = returnedQtyByProduct.get(item.productId) || 0;
    const remaining = Math.max(0, soldQty - alreadyReturned);
    if (item.quantity > remaining) {
      return { ...base, reason: 'quantity_exceeds_returnable' };
    }
    const unitPrice = billedUnitPriceByProduct.get(item.productId) || 0;
    const refundAmount = roundCurrencyValue(unitPrice * item.quantity);
    refundTotal = roundCurrencyValue(refundTotal + refundAmount);
    returnItems.push({
      productId: item.productId,
      quantity: item.quantity,
      refundAmount,
      saleUnit: (txn.items || []).find((line) => line.productId === item.productId)?.saleUnit,
    });
  }

  if (refundTotal <= 0) return { ...base, reason: 'invalid_quantity' };

  const nowIso = payload.nowIso || new Date().toISOString();
  const returnRecord: TransactionInlineReturn = {
    id: `RET-${nowIso.replace(/[^0-9]/g, '')}-${Math.random().toString(36).slice(2, 8)}`,
    saleId: txn.id,
    timestamp: nowIso,
    reason: payload.reason?.trim() || undefined,
    refundTotal,
    items: returnItems,
  };

  const previousStockByProduct = new Map<string, number>();
  const products = state.products.map((prod) => {
    const returned = returnItems.find((item) => item.productId === prod.id);
    if (!returned) return prod;
    const previousStock = Math.round(prod.stock || 0);
    previousStockByProduct.set(prod.id, previousStock);
    return {
      ...prod,
      stock: previousStock + returned.quantity,
      updatedAt: nowIso,
    };
  });

  const stockMovements = [
    ...state.stockMovements,
    ...returnItems.map<StockMovement>((item) => {
      const previousStock = previousStockByProduct.get(item.productId) ?? 0;
      return {
        id: `SM-RETURN-${nowIso.replace(/[^0-9]/g, '')}-${item.productId}-${Math.random().toString(36).slice(2, 6)}`,
        productId: item.productId,
        productName:
          state.products.find((prod) => prod.id === item.productId)?.name || item.productId,
        type: 'restock',
        quantityChange: item.quantity,
        previousStock,
        newStock: previousStock + item.quantity,
        reason: `Partial sale return (${txn.id})${payload.reason ? ` - ${payload.reason}` : ''}`,
        referenceId: txn.id,
        timestamp: nowIso,
      };
    }),
  ];

  const transactions = state.transactions.map((t) =>
    t.id !== txn.id
      ? t
      : {
          ...t,
          returns: [...(t.returns || []), returnRecord],
          debtAmount: roundCurrencyValue(
            Math.max(0, (t.debtAmount || 0) - refundTotal)
          ),
        }
  );

  const customers = state.customers.map((cust) => {
    if (cust.id !== txn.customerId) return cust;
    const debtReduction = Math.min(cust.totalDebt || 0, refundTotal);
    const pointsRate = typeof loyaltyRate === 'number' ? loyaltyRate : 0.1;
    return {
      ...cust,
      totalSpent: roundCurrencyValue(Math.max(0, (cust.totalSpent || 0) - refundTotal)),
      totalDebt: roundCurrencyValue(Math.max(0, (cust.totalDebt || 0) - debtReduction)),
      loyaltyPoints: Math.max(
        0,
        Math.round((cust.loyaltyPoints || 0) - refundTotal * pointsRate)
      ),
      updatedAt: nowIso,
    };
  });

  return {
    applied: true,
    refundTotal,
    products,
    transactions,
    customers,
    stockMovements,
  };
}
