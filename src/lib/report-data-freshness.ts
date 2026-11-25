import type { Product, StockMovement, Transaction } from './types';

export interface ReportDataFreshnessParams {
  products: readonly Product[];
  transactions: readonly Transaction[];
  stockMovements: readonly StockMovement[];
  windowDays?: number;
}

export interface ReportDataFreshness {
  productCount: number;
  transactionCount: number;
  stockMovementCount: number;
  excludedTransactionCount: number;
}

export function buildReportDataFreshness(
  params: ReportDataFreshnessParams,
  referenceDate: Date = new Date()
): ReportDataFreshness {
  const windowDays = params.windowDays ?? 30;
  const windowStart = new Date(referenceDate);
  windowStart.setHours(0, 0, 0, 0);
  windowStart.setDate(windowStart.getDate() - windowDays);

  let excludedTransactionCount = 0;
  for (const transaction of params.transactions) {
    const timestamp = new Date(transaction.timestamp);
    if (Number.isNaN(timestamp.getTime())) {
      continue;
    }
    if (timestamp < windowStart) {
      excludedTransactionCount += 1;
    }
  }

  return {
    productCount: params.products.length,
    transactionCount: params.transactions.length,
    stockMovementCount: params.stockMovements.length,
    excludedTransactionCount,
  };
}
