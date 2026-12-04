import type { Transaction, TransactionInlineReturn } from './types';

function safeNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function totalReturnRefund(returns: TransactionInlineReturn[] | undefined): number {
  return roundMoney(
    (returns || []).reduce((sum, ret) => sum + Math.max(0, safeNumber(ret?.refundTotal)), 0)
  );
}

function unionReturns(
  existing: TransactionInlineReturn[] | undefined,
  incoming: TransactionInlineReturn[] | undefined
): TransactionInlineReturn[] {
  const byId = new Map<string, TransactionInlineReturn>();
  for (const ret of [...(existing || []), ...(incoming || [])]) {
    if (!ret?.id) continue;
    const previous = byId.get(ret.id);
    if (!previous || safeNumber(ret.refundTotal) >= safeNumber(previous.refundTotal)) {
      byId.set(ret.id, ret);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) =>
      (Date.parse(a.timestamp || '') || 0) - (Date.parse(b.timestamp || '') || 0)
  );
}

/**
 * Merges two copies of the same sale without losing partial returns or regressing
 * debt settlements/void status when a stale LAN snapshot arrives.
 */
export function mergeTransactionRecord<T extends Partial<Transaction> & { id: string }>(
  existing: T,
  incoming: T
): T {
  const existingPaid = safeNumber(existing.amountPaid);
  const incomingPaid = safeNumber(incoming.amountPaid);
  const existingReturnsCount = existing.returns?.length || 0;
  const incomingReturnsCount = incoming.returns?.length || 0;

  let base: T;
  let baseReturns: TransactionInlineReturn[] | undefined;
  if (incomingPaid > existingPaid) {
    base = { ...existing, ...incoming };
    baseReturns = incoming.returns;
  } else if (incomingPaid < existingPaid) {
    base = { ...incoming, ...existing };
    baseReturns = existing.returns;
  } else if (incomingReturnsCount >= existingReturnsCount) {
    base = { ...existing, ...incoming };
    baseReturns = incoming.returns;
  } else {
    base = { ...incoming, ...existing };
    baseReturns = existing.returns;
  }

  const mergedReturns = unionReturns(existing.returns, incoming.returns);
  const unionRefundTotal = totalReturnRefund(mergedReturns);
  const baseRefundTotal = totalReturnRefund(baseReturns);
  const extraRefund = Math.max(0, roundMoney(unionRefundTotal - baseRefundTotal));

  const baseDebt = safeNumber(base.debtAmount);
  const mergedDebt = roundMoney(Math.max(0, baseDebt - extraRefund));

  const merged: T = {
    ...base,
    status: existing.status === 'voided' || incoming.status === 'voided' ? 'voided' : base.status,
    ...(mergedReturns.length > 0 ? { returns: mergedReturns } : {}),
    ...(base.debtAmount !== undefined || mergedReturns.length > 0
      ? { debtAmount: mergedDebt }
      : {}),
  };

  return merged;
}
