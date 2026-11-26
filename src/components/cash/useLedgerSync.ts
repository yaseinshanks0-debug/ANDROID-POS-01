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
import type { StockMovement } from '../../lib/types';

// POSContext supplies currentCompanyId at runtime but omits it from POSContextType.
type PosScope = ReturnType<typeof usePOS> & { currentCompanyId?: string };

// Matches the fail-safe sentinel used by CashLedgerProvider; never persist an empty scope.
const UNSCOPED_COMPANY_ID = 'comp-unscoped';

function receiptExchangeRate(
  currency: string | undefined,
  baseCurrency: string,
  rates: Record<string, number>
): number {
  const basePerUsd = rates.USD;
  if (!Number.isFinite(basePerUsd) || basePerUsd <= 0) return Number.NaN;
  const code = (currency ?? baseCurrency).trim().toUpperCase();
  const unitsPerBase = code === baseCurrency.trim().toUpperCase() ? 1 : rates[code];
  if (!Number.isFinite(unitsPerBase) || unitsPerBase <= 0) return Number.NaN;
  return basePerUsd / unitsPerBase;
}

function toReceiptInputs(
  stockMovements: readonly StockMovement[],
  baseCurrency: string,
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
    exchangeRate: receiptExchangeRate(movement.currency, baseCurrency, rates),
  }));
}

function scopeMovement(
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
  const pos: PosScope = usePOS();
  const { transactions, stockMovements, exchangeRates, settings, currentUser } = pos;
  const { recordMovements } = useCashLedger();

  const runtimeCompanyId = pos.currentCompanyId;
  const companyId =
    runtimeCompanyId && runtimeCompanyId.trim().length > 0
      ? runtimeCompanyId
      : UNSCOPED_COMPANY_ID;
  const createdBy = currentUser.id;
  const baseCurrency = settings.currency;

  const receiptInputs = useMemo(
    () => toReceiptInputs(stockMovements, baseCurrency, exchangeRates),
    [stockMovements, baseCurrency, exchangeRates]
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
