/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo } from 'react';
import { useCashLedger } from '../../context/CashLedgerContext';
import { usePOS } from '../../context/POSContext';
import {
  buildReceiptMovements,
  buildSaleMovement,
  mergeMovementsById,
} from '../../lib/cash-ledger';
import type {
  CashMovement,
  NewCashMovementInput,
  ReceiptInput,
} from '../../lib/cash-ledger';
import type { ExchangeRateHistoryEntry, StockMovement } from '../../lib/types';

// Matches the fail-safe sentinel used by CashLedgerProvider; never persist an empty scope.
const UNSCOPED_COMPANY_ID = 'comp-unscoped';

function rateAt(
  timestamp: string,
  code: string,
  history: readonly ExchangeRateHistoryEntry[],
  rates: Record<string, number>
): number {
  const laterChanges = history
    .filter(
      (entry) =>
        entry.currency.trim().toUpperCase() === code &&
        entry.timestamp > timestamp
    )
    .sort((a, b) =>
      a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0
    );
  const rate =
    laterChanges.length > 0 ? laterChanges[0].previousRate : rates[code];
  return Number.isFinite(rate) && rate > 0 ? rate : Number.NaN;
}

/**
 * Reconstructs the rate in effect on the receipt day from the current rate and
 * the earliest later dated change; never substitutes an invented fallback.
 */
export function receiptExchangeRateAt(
  timestamp: string,
  currency: string | undefined,
  baseCurrency: string,
  history: readonly ExchangeRateHistoryEntry[],
  rates: Record<string, number>
): number {
  const code = (currency ?? baseCurrency).trim().toUpperCase();
  const usdRate = rateAt(timestamp, 'USD', history, rates);
  const currencyRate =
    code === 'SDG' ? 1 : rateAt(timestamp, code, history, rates);
  return Number.isFinite(usdRate) &&
    usdRate > 0 &&
    Number.isFinite(currencyRate) &&
    currencyRate > 0
    ? usdRate / currencyRate
    : Number.NaN;
}

function toReceiptInputs(
  stockMovements: readonly StockMovement[],
  baseCurrency: string,
  history: readonly ExchangeRateHistoryEntry[],
  rates: Record<string, number>
): ReceiptInput[] {
  return stockMovements.map((movement) => ({
    id: movement.id,
    timestamp: movement.timestamp,
    type: movement.type,
    quantityChange: movement.quantityChange,
    unitCost: movement.unitCost,
    currency: movement.currency,
    supplierName: movement.supplierName,
    invoiceNumber: movement.invoiceNumber,
    exchangeRate: receiptExchangeRateAt(
      movement.timestamp,
      movement.currency,
      baseCurrency,
      history,
      rates
    ),
  }));
}

export function scopeMovement(
  movement: CashMovement,
  companyId: string,
  createdBy: string
): NewCashMovementInput {
  const { id: _id, createdAt: _createdAt, ...input } = movement;
  return { ...input, companyId, createdBy };
}

/**
 * Derives ledger movements from existing sales and goods receipts. The effect
 * depends only on source data, scope and the stable recordMovements callback —
 * never on ledger movements — while sourceId keeps repeated syncs idempotent.
 */
export function useLedgerSync(): void {
  const {
    transactions,
    stockMovements,
    exchangeRates,
    exchangeRateHistory,
    settings,
    currentUser,
    currentCompanyId,
  } = usePOS();
  const { recordMovements } = useCashLedger();

  const companyId =
    currentCompanyId && currentCompanyId.trim().length > 0
      ? currentCompanyId
      : UNSCOPED_COMPANY_ID;
  const createdBy = currentUser.id;
  const baseCurrency = settings.currency;

  const receiptInputs = useMemo(
    () =>
      toReceiptInputs(
        stockMovements,
        baseCurrency,
        exchangeRateHistory,
        exchangeRates
      ),
    [stockMovements, baseCurrency, exchangeRateHistory, exchangeRates]
  );

  const derivedInputs = useMemo<NewCashMovementInput[]>(() => {
    const sales: CashMovement[] = [];
    for (const transaction of transactions) {
      try {
        const movement = buildSaleMovement(transaction);
        if (movement) sales.push(movement);
      } catch {
        // Invalid source data (e.g. transfer without proof) is skipped, never repaired.
      }
    }

    const receipts: CashMovement[] = [];
    for (const receiptInput of receiptInputs) {
      try {
        receipts.push(...buildReceiptMovements([receiptInput]));
      } catch {
        // Invalid receipt amounts are skipped; no fallback rate or amount is invented.
      }
    }

    return mergeMovementsById([], [...sales, ...receipts]).map((movement) =>
      scopeMovement(movement, companyId, createdBy)
    );
  }, [transactions, receiptInputs, companyId, createdBy]);

  useEffect(() => {
    if (derivedInputs.length === 0) return;
    recordMovements(derivedInputs);
  }, [derivedInputs, recordMovements]);
}
