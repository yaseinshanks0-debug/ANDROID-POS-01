/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Transaction } from '../types';
import {
  CASH_MOVEMENT_KINDS,
  LEDGER_ACCOUNTS,
  RATE_SOURCES,
  type LedgerAccount,
  type NewCashMovementInput,
  type ReceiptInput,
} from '../cash-ledger';

export function emptyBalances(): Record<LedgerAccount, number> {
  return {
    [LEDGER_ACCOUNTS.SAFE]: 0,
    [LEDGER_ACCOUNTS.BANK]: 0,
    [LEDGER_ACCOUNTS.CUSTOMER]: 0,
    [LEDGER_ACCOUNTS.SUPPLIER]: 0,
    [LEDGER_ACCOUNTS.OWNER_EQUITY]: 0,
    [LEDGER_ACCOUNTS.INVENTORY]: 0,
  };
}

export function baseInput(): NewCashMovementInput {
  return {
    companyId: 'comp-test',
    kind: CASH_MOVEMENT_KINDS.SALE_CASH,
    fromAccount: LEDGER_ACCOUNTS.CUSTOMER,
    toAccount: LEDGER_ACCOUNTS.SAFE,
    amount: 100000,
    currency: 'SDG',
    exchangeRate: 400,
    rateSource: RATE_SOURCES.TRANSACTION,
    occurredAt: '2026-11-26T10:00:00.000Z',
    descriptionAr: 'بيع نقدي تجريبي',
    descriptionEn: 'Test cash sale',
    createdBy: 'tester',
  };
}

export function saleFixture(): Pick<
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
> {
  return {
    id: 'sale-1',
    timestamp: '2026-11-26T10:00:00.000Z',
    branchId: 'branch-test',
    currency: 'SDG',
    exchangeRateUsed: 400,
    paymentMethod: 'cash',
    grandTotal: 100000,
    transferReference: undefined,
    transferReceiptImage: undefined,
    transferReceiptImages: undefined,
  };
}

export function receiptFixture(): ReceiptInput {
  return {
    id: 'receipt-1',
    timestamp: '2026-11-26T10:00:00.000Z',
    type: 'restock',
    quantityChange: 1,
    unitCost: 70000,
    currency: 'SDG',
    exchangeRate: 400,
    supplierName: 'مورد تجريبي',
    invoiceNumber: 'INV-1',
  };
}
