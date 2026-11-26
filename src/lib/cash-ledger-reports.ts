/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  CashMovement,
  CashMovementKind,
  LedgerAccount,
} from './cash-ledger';
import {
  CASH_MOVEMENT_KINDS,
  LEDGER_ACCOUNTS,
  movementUsdAmount,
} from './cash-ledger';

export interface CashStatement {
  movementCount: number;
  totalIn: number;
  totalOut: number;
  closingBalance: number;
}

export interface PerformanceReport {
  revenueUsd: number;
  cogsUsd: number;
  operatingExpensesUsd: number;
  operatingProfitUsd: number;
  fxDifferenceUsd: number;
  netProfitUsd: number;
  excludedWithoutRate: number;
}

export interface CapitalReport {
  openingCapitalUsd: number;
  ownerDrawsUsd: number;
  retainedProfitUsd: number;
  closingCapitalUsd: number;
  closingCapitalSdgAtToday: number;
}

const REPORT_CATEGORIES = {
  REVENUE: 'revenue',
  COGS: 'cogs',
  OPERATING_EXPENSE: 'operatingExpense',
  OPENING_CAPITAL: 'openingCapital',
  OWNER_DRAW: 'ownerDraw',
  SUPPLIER_PAYMENT: 'supplierPayment',
  NONE: 'none',
} as const;

type ReportCategory = (typeof REPORT_CATEGORIES)[keyof typeof REPORT_CATEGORIES];

/** Classification is by movement kind only, never by the sign of a balance. */
const MOVEMENT_CATEGORIES: Record<CashMovementKind, ReportCategory> = {
  [CASH_MOVEMENT_KINDS.OPENING_BALANCE]: REPORT_CATEGORIES.OPENING_CAPITAL,
  [CASH_MOVEMENT_KINDS.SALE_CASH]: REPORT_CATEGORIES.REVENUE,
  [CASH_MOVEMENT_KINDS.SALE_CARD]: REPORT_CATEGORIES.REVENUE,
  [CASH_MOVEMENT_KINDS.SALE_QR]: REPORT_CATEGORIES.REVENUE,
  [CASH_MOVEMENT_KINDS.SALE_BANK_TRANSFER]: REPORT_CATEGORIES.REVENUE,
  [CASH_MOVEMENT_KINDS.BANK_TO_SAFE]: REPORT_CATEGORIES.NONE,
  [CASH_MOVEMENT_KINDS.SAFE_TO_BANK]: REPORT_CATEGORIES.NONE,
  [CASH_MOVEMENT_KINDS.OWNER_WITHDRAWAL]: REPORT_CATEGORIES.OWNER_DRAW,
  [CASH_MOVEMENT_KINDS.SUPPLIER_PAYMENT]: REPORT_CATEGORIES.SUPPLIER_PAYMENT,
  [CASH_MOVEMENT_KINDS.GOODS_RECEIPT]: REPORT_CATEGORIES.COGS,
  [CASH_MOVEMENT_KINDS.EXPENSE_ACCRUAL]: REPORT_CATEGORIES.OPERATING_EXPENSE,
  [CASH_MOVEMENT_KINDS.EXPENSE_SETTLEMENT]: REPORT_CATEGORIES.NONE,
};

function hasUsableRate(rate: number): boolean {
  return Number.isFinite(rate) && rate > 0;
}

/** Only these accounts carry an SDG monetary position that is revalued. */
const MONETARY_ACCOUNT_FLAGS: Record<LedgerAccount, boolean> = {
  [LEDGER_ACCOUNTS.SAFE]: true,
  [LEDGER_ACCOUNTS.BANK]: true,
  [LEDGER_ACCOUNTS.CUSTOMER]: true,
  [LEDGER_ACCOUNTS.SUPPLIER]: true,
  [LEDGER_ACCOUNTS.OWNER_EQUITY]: false,
  [LEDGER_ACCOUNTS.INVENTORY]: false,
};

/**
 * Signed SDG position change: +amount into a monetary destination, -amount out
 * of a monetary source, 0 when neither side is monetary. A monetary destination
 * takes precedence when both sides are monetary, so a cash sale (CUSTOMER to
 * SAFE) is revalued as the cash inflow, per the ruling on spec decision #4.
 */
function signedMonetarySdgAmount(movement: CashMovement): number {
  if (MONETARY_ACCOUNT_FLAGS[movement.toAccount]) return movement.amount;
  if (MONETARY_ACCOUNT_FLAGS[movement.fromAccount]) return -movement.amount;
  return 0;
}

export function buildCashStatement(
  movements: readonly CashMovement[],
  account: LedgerAccount,
  fromIso: string,
  toIso: string,
): CashStatement {
  let movementCount = 0;
  let totalIn = 0;
  let totalOut = 0;

  for (const movement of movements) {
    if (movement.occurredAt < fromIso || movement.occurredAt > toIso) continue;
    let touchesAccount = false;
    if (movement.toAccount === account) {
      totalIn += movement.amount;
      touchesAccount = true;
    }
    if (movement.fromAccount === account) {
      totalOut += movement.amount;
      touchesAccount = true;
    }
    if (touchesAccount) movementCount += 1;
  }

  return {
    movementCount,
    totalIn,
    totalOut,
    closingBalance: totalIn - totalOut,
  };
}

/**
 * Signed revaluation gain/loss of the net SDG monetary position: the USD value
 * at the closing rate minus the USD value at each movement's stored rate.
 * Historical USD figures stay at their stored rates; this line is reported
 * separately and never enters the sale margin.
 */
export function buildFxDifference(
  movements: readonly CashMovement[],
  closingRate: number,
): number {
  if (!hasUsableRate(closingRate)) return 0;

  let differenceUsd = 0;
  for (const movement of movements) {
    if (!hasUsableRate(movement.exchangeRate)) continue;
    const signedSdgAmount = signedMonetarySdgAmount(movement);
    if (signedSdgAmount === 0) continue;
    differenceUsd +=
      signedSdgAmount / closingRate - signedSdgAmount / movement.exchangeRate;
  }
  return differenceUsd;
}

export function buildPerformanceReport(
  movements: readonly CashMovement[],
  closingRate?: number,
): PerformanceReport {
  let revenueUsd = 0;
  let cogsUsd = 0;
  let operatingExpensesUsd = 0;
  let excludedWithoutRate = 0;

  for (const movement of movements) {
    if (!hasUsableRate(movement.exchangeRate)) {
      excludedWithoutRate += 1;
      continue;
    }
    const amountUsd = movementUsdAmount(movement);
    switch (MOVEMENT_CATEGORIES[movement.kind]) {
      case REPORT_CATEGORIES.REVENUE:
        revenueUsd += amountUsd;
        break;
      case REPORT_CATEGORIES.COGS:
        cogsUsd += amountUsd;
        break;
      case REPORT_CATEGORIES.OPERATING_EXPENSE:
        operatingExpensesUsd += amountUsd;
        break;
      default:
        break;
    }
  }

  const operatingProfitUsd = revenueUsd - cogsUsd - operatingExpensesUsd;
  const fxDifferenceUsd =
    closingRate === undefined ? 0 : buildFxDifference(movements, closingRate);
  const netProfitUsd = operatingProfitUsd + fxDifferenceUsd;

  return {
    revenueUsd,
    cogsUsd,
    operatingExpensesUsd,
    operatingProfitUsd,
    fxDifferenceUsd,
    netProfitUsd,
    excludedWithoutRate,
  };
}

export function buildCapitalReport(
  movements: readonly CashMovement[],
  closingRate: number,
): CapitalReport {
  let openingCapitalUsd = 0;
  let ownerDrawsUsd = 0;

  for (const movement of movements) {
    if (!hasUsableRate(movement.exchangeRate)) continue;
    const amountUsd = movementUsdAmount(movement);
    switch (MOVEMENT_CATEGORIES[movement.kind]) {
      case REPORT_CATEGORIES.OPENING_CAPITAL:
        openingCapitalUsd += amountUsd;
        break;
      case REPORT_CATEGORIES.OWNER_DRAW:
        ownerDrawsUsd += amountUsd;
        break;
      default:
        break;
    }
  }

  const retainedProfitUsd = buildPerformanceReport(movements).netProfitUsd;
  const closingCapitalUsd =
    openingCapitalUsd - ownerDrawsUsd + retainedProfitUsd;

  return {
    openingCapitalUsd,
    ownerDrawsUsd,
    retainedProfitUsd,
    closingCapitalUsd,
    closingCapitalSdgAtToday: hasUsableRate(closingRate)
      ? closingCapitalUsd * closingRate
      : 0,
  };
}
