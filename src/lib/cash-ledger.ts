/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { StockMovement, SupportedCurrency, Transaction } from './types';
import { isRecord, PAYMENT_METHODS } from './types';

export const LEDGER_ACCOUNTS = {
  SAFE: 'safe',
  BANK: 'bank',
  CUSTOMER: 'customer',
  SUPPLIER: 'supplier',
  OWNER_EQUITY: 'owner_equity',
  INVENTORY: 'inventory',
} as const;
export type LedgerAccount = (typeof LEDGER_ACCOUNTS)[keyof typeof LEDGER_ACCOUNTS];

export const CASH_MOVEMENT_KINDS = {
  OPENING_BALANCE: 'opening_balance',
  SALE_CASH: 'sale_cash',
  SALE_CARD: 'sale_card',
  SALE_QR: 'sale_qr',
  SALE_BANK_TRANSFER: 'sale_bank_transfer',
  BANK_TO_SAFE: 'bank_to_safe',
  SAFE_TO_BANK: 'safe_to_bank',
  OWNER_WITHDRAWAL: 'owner_withdrawal',
  SUPPLIER_PAYMENT: 'supplier_payment',
  GOODS_RECEIPT: 'goods_receipt',
  EXPENSE_ACCRUAL: 'expense_accrual',
  EXPENSE_SETTLEMENT: 'expense_settlement',
} as const;
export type CashMovementKind =
  (typeof CASH_MOVEMENT_KINDS)[keyof typeof CASH_MOVEMENT_KINDS];

export const RATE_SOURCES = {
  TRANSACTION: 'transaction',
  MANUAL: 'manual',
  RATE_HISTORY: 'rate_history',
} as const;
export type RateSource = (typeof RATE_SOURCES)[keyof typeof RATE_SOURCES];

const SALE_MOVEMENT_CONFIG = {
  [PAYMENT_METHODS.CASH]: {
    kind: CASH_MOVEMENT_KINDS.SALE_CASH,
    toAccount: LEDGER_ACCOUNTS.SAFE,
  },
  [PAYMENT_METHODS.CARD]: {
    kind: CASH_MOVEMENT_KINDS.SALE_CARD,
    toAccount: LEDGER_ACCOUNTS.BANK,
  },
  [PAYMENT_METHODS.QR_NFC]: {
    kind: CASH_MOVEMENT_KINDS.SALE_QR,
    toAccount: LEDGER_ACCOUNTS.BANK,
  },
  [PAYMENT_METHODS.BANK_TRANSFER]: {
    kind: CASH_MOVEMENT_KINDS.SALE_BANK_TRANSFER,
    toAccount: LEDGER_ACCOUNTS.BANK,
  },
} as const;

export const JOURNAL_DR_CR = {
  DEBIT: 'debit',
  CREDIT: 'credit',
} as const;
export type JournalDrCr = (typeof JOURNAL_DR_CR)[keyof typeof JOURNAL_DR_CR];

export const CASH_LEDGER_ERRORS = {
  INVALID_AMOUNT: 'مبلغ الحركة يجب أن يكون أكبر من صفر',
  BANK_TRANSFER_REQUIRES_PROOF: 'تحويل بنكي يتطلب رقم عملية وصورة إشعار',
  INVALID_EXCHANGE_RATE: 'سعر الصرف غير صالح',
  INSUFFICIENT_SOURCE_BALANCE: 'رصيد المصدر غير كافٍ',
} as const;

export interface CashMovement {
  id: string;
  companyId: string;
  branchId?: string;
  kind: CashMovementKind;
  fromAccount: LedgerAccount;
  toAccount: LedgerAccount;
  amount: number;
  currency: SupportedCurrency;
  exchangeRate: number;
  rateSource: RateSource;
  referenceNumber?: string;
  attachmentDataUrl?: string;
  occurredAt: string;
  settledAt?: string;
  descriptionAr: string;
  descriptionEn: string;
  sourceId?: string;
  createdBy: string;
  createdAt: string;
}

export type NewCashMovementInput = Omit<CashMovement, 'id' | 'createdAt'> & {
  id?: string;
};

export interface ReceiptInput
  extends Pick<
    StockMovement,
    | 'id'
    | 'timestamp'
    | 'type'
    | 'quantityChange'
    | 'unitCost'
    | 'currency'
    | 'supplierName'
    | 'invoiceNumber'
  > {
  exchangeRate: number;
}

export interface JournalLine {
  account: LedgerAccount;
  drCr: JournalDrCr;
  amountUsd: number;
  memoAr: string;
  memoEn: string;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isFiniteRate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isKnownKind(value: unknown): value is CashMovementKind {
  return (
    typeof value === 'string' &&
    Object.values(CASH_MOVEMENT_KINDS).some((kind) => kind === value)
  );
}

function isKnownAccount(value: unknown): value is LedgerAccount {
  return (
    typeof value === 'string' &&
    Object.values(LEDGER_ACCOUNTS).some((account) => account === value)
  );
}

function isKnownRateSource(value: unknown): value is RateSource {
  return (
    typeof value === 'string' &&
    Object.values(RATE_SOURCES).some((source) => source === value)
  );
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function nextMovementId(): string {
  return `cm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isBankTransferKind(kind: CashMovementKind): boolean {
  return (
    kind === CASH_MOVEMENT_KINDS.SALE_BANK_TRANSFER ||
    kind === CASH_MOVEMENT_KINDS.BANK_TO_SAFE ||
    kind === CASH_MOVEMENT_KINDS.SAFE_TO_BANK ||
    kind === CASH_MOVEMENT_KINDS.OWNER_WITHDRAWAL ||
    kind === CASH_MOVEMENT_KINDS.SUPPLIER_PAYMENT
  );
}

export function createCashMovement(input: NewCashMovementInput): CashMovement {
  if (!isPositiveFiniteNumber(input.amount)) {
    throw new Error(CASH_LEDGER_ERRORS.INVALID_AMOUNT);
  }
  if (!isPositiveFiniteNumber(input.exchangeRate)) {
    throw new Error(CASH_LEDGER_ERRORS.INVALID_EXCHANGE_RATE);
  }
  if (
    isBankTransferKind(input.kind) &&
    (!isNonEmptyString(input.referenceNumber) ||
      !isNonEmptyString(input.attachmentDataUrl))
  ) {
    throw new Error(CASH_LEDGER_ERRORS.BANK_TRANSFER_REQUIRES_PROOF);
  }

  const movement: CashMovement = {
    id: isNonEmptyString(input.id) ? input.id : nextMovementId(),
    companyId: input.companyId,
    kind: input.kind,
    fromAccount: input.fromAccount,
    toAccount: input.toAccount,
    amount: input.amount,
    currency: input.currency,
    exchangeRate: input.exchangeRate,
    rateSource: input.rateSource,
    occurredAt: input.occurredAt,
    descriptionAr: input.descriptionAr,
    descriptionEn: input.descriptionEn,
    createdBy: input.createdBy,
    createdAt: new Date().toISOString(),
  };
  if (input.branchId !== undefined) movement.branchId = input.branchId;
  if (input.referenceNumber !== undefined) {
    movement.referenceNumber = input.referenceNumber;
  }
  if (input.attachmentDataUrl !== undefined) {
    movement.attachmentDataUrl = input.attachmentDataUrl;
  }
  if (input.settledAt !== undefined) movement.settledAt = input.settledAt;
  if (input.sourceId !== undefined) movement.sourceId = input.sourceId;
  return movement;
}

export function buildSaleMovement(
  transaction: Pick<
    Transaction,
    | 'id'
    | 'timestamp'
    | 'branchId'
    | 'currency'
    | 'exchangeRateUsed'
    | 'paymentMethod'
    | 'grandTotal'
    | 'transferReference'
    | 'transferReceiptImage'
    | 'transferReceiptImages'
  >,
): CashMovement | null {
  const exchangeRate = transaction.exchangeRateUsed;
  if (!isFiniteRate(exchangeRate)) return null;

  const config = SALE_MOVEMENT_CONFIG[transaction.paymentMethod];
  if (!config) return null;

  return createCashMovement({
    companyId: '',
    branchId: transaction.branchId,
    kind: config.kind,
    fromAccount: LEDGER_ACCOUNTS.CUSTOMER,
    toAccount: config.toAccount,
    amount: transaction.grandTotal,
    currency: transaction.currency ?? 'SDG',
    exchangeRate,
    rateSource: RATE_SOURCES.TRANSACTION,
    referenceNumber: transaction.transferReference,
    attachmentDataUrl:
      transaction.transferReceiptImages?.[0] ?? transaction.transferReceiptImage,
    occurredAt: transaction.timestamp,
    descriptionAr: `بيع ${transaction.paymentMethod}`,
    descriptionEn: `Sale (${transaction.paymentMethod})`,
    sourceId: transaction.id,
    createdBy: 'system',
  });
}

export function buildReceiptMovements(
  stockMovements: readonly ReceiptInput[],
): CashMovement[] {
  const movements: CashMovement[] = [];
  for (const stockMovement of stockMovements) {
    if (
      stockMovement.type !== 'restock' ||
      !isFiniteRate(stockMovement.exchangeRate)
    ) {
      continue;
    }
    movements.push(
      createCashMovement({
        companyId: '',
        kind: CASH_MOVEMENT_KINDS.GOODS_RECEIPT,
        fromAccount: LEDGER_ACCOUNTS.INVENTORY,
        toAccount: LEDGER_ACCOUNTS.SUPPLIER,
        amount: (stockMovement.unitCost ?? Number.NaN) * stockMovement.quantityChange,
        currency: stockMovement.currency ?? 'SDG',
        exchangeRate: stockMovement.exchangeRate,
        rateSource: RATE_SOURCES.TRANSACTION,
        referenceNumber: stockMovement.invoiceNumber,
        occurredAt: stockMovement.timestamp,
        descriptionAr: stockMovement.supplierName
          ? `استلام بضاعة من ${stockMovement.supplierName}`
          : 'استلام بضاعة',
        descriptionEn: stockMovement.supplierName
          ? `Goods receipt from ${stockMovement.supplierName}`
          : 'Goods receipt',
        sourceId: stockMovement.id,
        createdBy: 'system',
      }),
    );
  }
  return movements;
}

export function mergeMovementsById(
  existing: readonly CashMovement[],
  incoming: readonly CashMovement[],
): CashMovement[] {
  const merged: CashMovement[] = [];
  const seenSourceIds = new Set<string>();
  for (const movement of [...existing, ...incoming]) {
    if (movement.sourceId !== undefined) {
      if (seenSourceIds.has(movement.sourceId)) continue;
      seenSourceIds.add(movement.sourceId);
    }
    merged.push(movement);
  }
  return merged;
}

export function movementUsdAmount(movement: CashMovement): number {
  return movement.amount / movement.exchangeRate;
}

export function computeAccountBalances(
  movements: readonly CashMovement[],
): Record<LedgerAccount, number> {
  const balances: Record<LedgerAccount, number> = {
    [LEDGER_ACCOUNTS.SAFE]: 0,
    [LEDGER_ACCOUNTS.BANK]: 0,
    [LEDGER_ACCOUNTS.CUSTOMER]: 0,
    [LEDGER_ACCOUNTS.SUPPLIER]: 0,
    [LEDGER_ACCOUNTS.OWNER_EQUITY]: 0,
    [LEDGER_ACCOUNTS.INVENTORY]: 0,
  };
  for (const movement of movements) {
    balances[movement.fromAccount] -= movement.amount;
    balances[movement.toAccount] += movement.amount;
  }
  return balances;
}

export function buildJournalLines(movement: CashMovement): JournalLine[] {
  const amountUsd = movementUsdAmount(movement);
  return [
    {
      account: movement.toAccount,
      drCr: JOURNAL_DR_CR.DEBIT,
      amountUsd,
      memoAr: movement.descriptionAr,
      memoEn: movement.descriptionEn,
    },
    {
      account: movement.fromAccount,
      drCr: JOURNAL_DR_CR.CREDIT,
      amountUsd,
      memoAr: movement.descriptionAr,
      memoEn: movement.descriptionEn,
    },
  ];
}

export function assertSufficientBalance(
  balances: Record<LedgerAccount, number>,
  fromAccount: LedgerAccount,
  amount: number,
): void {
  if (balances[fromAccount] < amount) {
    throw new Error(CASH_LEDGER_ERRORS.INSUFFICIENT_SOURCE_BALANCE);
  }
}

export function normalizeCashLedgerState(value: unknown): CashMovement[] {
  const entries: unknown[] = Array.isArray(value) ? value : [];
  const movements: CashMovement[] = [];
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    if (!isNonEmptyString(entry.id)) continue;
    if (!isKnownKind(entry.kind)) continue;
    if (!isKnownAccount(entry.fromAccount)) continue;
    if (!isKnownAccount(entry.toAccount)) continue;
    if (!isPositiveFiniteNumber(entry.amount)) continue;
    if (!isPositiveFiniteNumber(entry.exchangeRate)) continue;

    const movement: CashMovement = {
      id: entry.id,
      companyId: readString(entry.companyId),
      kind: entry.kind,
      fromAccount: entry.fromAccount,
      toAccount: entry.toAccount,
      amount: entry.amount,
      currency: typeof entry.currency === 'string' ? entry.currency : 'SDG',
      exchangeRate: entry.exchangeRate,
      rateSource: isKnownRateSource(entry.rateSource)
        ? entry.rateSource
        : RATE_SOURCES.MANUAL,
      occurredAt: readString(entry.occurredAt),
      descriptionAr: readString(entry.descriptionAr),
      descriptionEn: readString(entry.descriptionEn),
      createdBy: readString(entry.createdBy),
      createdAt: readString(entry.createdAt),
    };
    if (typeof entry.branchId === 'string') movement.branchId = entry.branchId;
    if (typeof entry.referenceNumber === 'string') {
      movement.referenceNumber = entry.referenceNumber;
    }
    if (typeof entry.attachmentDataUrl === 'string') {
      movement.attachmentDataUrl = entry.attachmentDataUrl;
    }
    if (typeof entry.settledAt === 'string') movement.settledAt = entry.settledAt;
    if (typeof entry.sourceId === 'string') movement.sourceId = entry.sourceId;
    movements.push(movement);
  }
  return movements;
}
