/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useCashLedger } from '../../context/CashLedgerContext';
import { usePOS } from '../../context/POSContext';
import {
  assertSufficientBalance,
  CASH_LEDGER_ERRORS,
  CASH_MOVEMENT_KINDS,
  computeAccountBalances,
  isBankTransferKind,
  LEDGER_ACCOUNTS,
  movementUsdAmount,
  RATE_SOURCES,
} from '../../lib/cash-ledger';
import type { LedgerAccount } from '../../lib/cash-ledger';
import { validateLedgerAttachment } from '../../lib/ledger-attachment';
import { getTranslation } from '../../lib/translations';
import { APP_LANGUAGES } from '../../lib/types';
import { useLedgerSync } from './useLedgerSync';

const OPENING_DESTINATIONS = {
  SAFE: { account: LEDGER_ACCOUNTS.SAFE, labelAr: 'الخزنة' },
  BANK: { account: LEDGER_ACCOUNTS.BANK, labelAr: 'البنك' },
} as const;
type OpeningDestinationKey = keyof typeof OPENING_DESTINATIONS;

const MOVEMENT_TYPES = {
  BANK_TO_SAFE: {
    kind: CASH_MOVEMENT_KINDS.BANK_TO_SAFE,
    fromAccount: LEDGER_ACCOUNTS.BANK,
    toAccount: LEDGER_ACCOUNTS.SAFE,
    labelAr: 'سحب من البنك إلى الخزنة',
    labelEn: 'Bank withdrawal to safe',
  },
  SAFE_TO_BANK: {
    kind: CASH_MOVEMENT_KINDS.SAFE_TO_BANK,
    fromAccount: LEDGER_ACCOUNTS.SAFE,
    toAccount: LEDGER_ACCOUNTS.BANK,
    labelAr: 'إيداع من الخزنة إلى البنك',
    labelEn: 'Safe deposit to bank',
  },
  OWNER_WITHDRAWAL: {
    kind: CASH_MOVEMENT_KINDS.OWNER_WITHDRAWAL,
    fromAccount: LEDGER_ACCOUNTS.SAFE,
    toAccount: LEDGER_ACCOUNTS.OWNER_EQUITY,
    labelAr: 'سحب نقدي لصاحب المحل',
    labelEn: 'Owner cash withdrawal',
  },
  SUPPLIER_PAYMENT: {
    kind: CASH_MOVEMENT_KINDS.SUPPLIER_PAYMENT,
    fromAccount: LEDGER_ACCOUNTS.BANK,
    toAccount: LEDGER_ACCOUNTS.SUPPLIER,
    labelAr: 'سداد مورد من البنك',
    labelEn: 'Supplier payment from bank',
  },
} as const;
type MovementTypeKey = keyof typeof MOVEMENT_TYPES;

const DEFERRED_EXPENSE = {
  fromAccount: LEDGER_ACCOUNTS.SUPPLIER,
  toAccount: LEDGER_ACCOUNTS.SAFE,
  labelAr: 'نفقة يومية مؤجلة',
  labelEn: 'Deferred daily expense',
} as const;

const ACCOUNT_LABELS_AR: Record<LedgerAccount, string> = {
  [LEDGER_ACCOUNTS.SAFE]: 'الخزنة',
  [LEDGER_ACCOUNTS.BANK]: 'البنك',
  [LEDGER_ACCOUNTS.CUSTOMER]: 'العملاء',
  [LEDGER_ACCOUNTS.SUPPLIER]: 'الموردون',
  [LEDGER_ACCOUNTS.OWNER_EQUITY]: 'رأس مال صاحب المحل',
  [LEDGER_ACCOUNTS.INVENTORY]: 'المخزون',
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INPUT_CLASS =
  'w-full rounded-xl bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500';
const LABEL_CLASS = 'block text-xs font-bold text-neutral-300 mb-1.5';
const arabicNumber = new Intl.NumberFormat('ar', { maximumFractionDigits: 2 });

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

function toOccurredAt(dateInput: string): string | null {
  if (!DATE_PATTERN.test(dateInput)) return null;
  const date = new Date(`${dateInput}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function formatArabicDate(value: string): string {
  try {
    return new Intl.DateTimeFormat('ar', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function errorMessageAr(error: unknown, fallbackAr: string): string {
  return error instanceof Error ? error.message : fallbackAr;
}

export const CashSafeView: React.FC = () => {
  useLedgerSync();
  const { movements, recordMovement } = useCashLedger();
  const { settings, currentCompanyId, currentUser } = usePOS();
  const t = getTranslation(settings.language);

  const balances = useMemo(() => computeAccountBalances(movements), [movements]);
  const datedMovements = useMemo(
    () =>
      [...movements].sort(
        (a, b) =>
          b.occurredAt.localeCompare(a.occurredAt) ||
          b.createdAt.localeCompare(a.createdAt)
      ),
    [movements]
  );
  const unsettledExpenses = useMemo(() => {
    const nowIso = new Date().toISOString();
    return movements.filter(
      (movement) =>
        movement.kind === CASH_MOVEMENT_KINDS.EXPENSE_ACCRUAL &&
        (movement.settledAt === undefined || movement.settledAt > nowIso)
    );
  }, [movements]);

  const [openingDate, setOpeningDate] = useState(todayInputValue);
  const [openingCurrency, setOpeningCurrency] = useState(settings.currency);
  const [openingAmount, setOpeningAmount] = useState('');
  const [openingRate, setOpeningRate] = useState('');
  const [openingDestination, setOpeningDestination] =
    useState<OpeningDestinationKey>('SAFE');
  const [openingErrorAr, setOpeningErrorAr] = useState<string | null>(null);
  const [openingNoticeAr, setOpeningNoticeAr] = useState<string | null>(null);

  const [movementType, setMovementType] = useState<MovementTypeKey>('BANK_TO_SAFE');
  const [movementDate, setMovementDate] = useState(todayInputValue);
  const [movementCurrency, setMovementCurrency] = useState(settings.currency);
  const [movementAmount, setMovementAmount] = useState('');
  const [movementRate, setMovementRate] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [movementErrorAr, setMovementErrorAr] = useState<string | null>(null);
  const [movementNoticeAr, setMovementNoticeAr] = useState<string | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const [expenseDate, setExpenseDate] = useState(todayInputValue);
  const [expenseSettlementDate, setExpenseSettlementDate] = useState('');
  const [expenseCurrency, setExpenseCurrency] = useState(settings.currency);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseRate, setExpenseRate] = useState('');
  const [expenseErrorAr, setExpenseErrorAr] = useState<string | null>(null);
  const [expenseNoticeAr, setExpenseNoticeAr] = useState<string | null>(null);

  const handleOpeningSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setOpeningErrorAr(null);
    setOpeningNoticeAr(null);

    const amount = Number(openingAmount);
    const exchangeRate = Number(openingRate);
    const currency = openingCurrency.trim().toUpperCase();
    const occurredAt = toOccurredAt(openingDate);
    if (!Number.isFinite(amount) || amount <= 0) {
      setOpeningErrorAr(CASH_LEDGER_ERRORS.INVALID_AMOUNT);
      return;
    }
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      setOpeningErrorAr(CASH_LEDGER_ERRORS.INVALID_EXCHANGE_RATE);
      return;
    }
    if (!currency) {
      setOpeningErrorAr('يرجى إدخال رمز العملة');
      return;
    }
    if (!occurredAt) {
      setOpeningErrorAr('يرجى اختيار تاريخ صحيح');
      return;
    }

    try {
      recordMovement({
        companyId: currentCompanyId,
        kind: CASH_MOVEMENT_KINDS.OPENING_BALANCE,
        fromAccount: LEDGER_ACCOUNTS.OWNER_EQUITY,
        toAccount: OPENING_DESTINATIONS[openingDestination].account,
        amount,
        currency,
        exchangeRate,
        rateSource: RATE_SOURCES.MANUAL,
        occurredAt,
        descriptionAr: 'رصيد افتتاحي',
        descriptionEn: 'Opening balance',
        createdBy: currentUser.id,
      });
      setOpeningAmount('');
      setOpeningRate('');
      setOpeningNoticeAr('تم تسجيل الرصيد الافتتاحي بنجاح');
    } catch (error) {
      setOpeningErrorAr(errorMessageAr(error, CASH_LEDGER_ERRORS.INVALID_AMOUNT));
    }
  };

  const handleAttachmentChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (!file) return;
    setMovementNoticeAr(null);
    const validation = validateLedgerAttachment(file.size, file.type);
    if (!validation.ok) {
      setAttachmentDataUrl('');
      setAttachmentName('');
      setMovementErrorAr(validation.errorAr ?? 'الصورة المرفقة غير صالحة');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setMovementErrorAr('تعذّر قراءة الصورة');
        return;
      }
      setAttachmentDataUrl(reader.result);
      setAttachmentName(file.name);
      setMovementErrorAr(null);
    };
    reader.onerror = () => setMovementErrorAr('تعذّر قراءة الصورة');
    reader.readAsDataURL(file);
  };

  const handleMovementSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setMovementErrorAr(null);
    setMovementNoticeAr(null);

    const config = MOVEMENT_TYPES[movementType];
    const amount = Number(movementAmount);
    const exchangeRate = Number(movementRate);
    const currency = movementCurrency.trim().toUpperCase();
    const occurredAt = toOccurredAt(movementDate);
    const reference = referenceNumber.trim();
    if (!Number.isFinite(amount) || amount <= 0) {
      setMovementErrorAr(CASH_LEDGER_ERRORS.INVALID_AMOUNT);
      return;
    }
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      setMovementErrorAr(CASH_LEDGER_ERRORS.INVALID_EXCHANGE_RATE);
      return;
    }
    if (!currency) {
      setMovementErrorAr('يرجى إدخال رمز العملة');
      return;
    }
    if (!occurredAt) {
      setMovementErrorAr('يرجى اختيار تاريخ صحيح');
      return;
    }
    if (
      isBankTransferKind(config.kind) &&
      (reference.length === 0 || attachmentDataUrl.length === 0)
    ) {
      setMovementErrorAr(CASH_LEDGER_ERRORS.BANK_TRANSFER_REQUIRES_PROOF);
      return;
    }

    try {
      assertSufficientBalance(balances, config.fromAccount, amount);
      recordMovement({
        companyId: currentCompanyId,
        kind: config.kind,
        fromAccount: config.fromAccount,
        toAccount: config.toAccount,
        amount,
        currency,
        exchangeRate,
        rateSource: RATE_SOURCES.MANUAL,
        referenceNumber: reference || undefined,
        attachmentDataUrl: attachmentDataUrl || undefined,
        occurredAt,
        descriptionAr: config.labelAr,
        descriptionEn: config.labelEn,
        createdBy: currentUser.id,
      });
      setMovementAmount('');
      setMovementRate('');
      setReferenceNumber('');
      setAttachmentDataUrl('');
      setAttachmentName('');
      if (attachmentInputRef.current) attachmentInputRef.current.value = '';
      setMovementNoticeAr('تم تسجيل الحركة بنجاح');
    } catch (error) {
      setMovementErrorAr(errorMessageAr(error, CASH_LEDGER_ERRORS.INVALID_AMOUNT));
    }
  };

  const handleExpenseSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setExpenseErrorAr(null);
    setExpenseNoticeAr(null);

    const amount = Number(expenseAmount);
    const exchangeRate = Number(expenseRate);
    const currency = expenseCurrency.trim().toUpperCase();
    const occurredAt = toOccurredAt(expenseDate);
    const settlementDate = expenseSettlementDate.trim();
    const settledAt = settlementDate
      ? (toOccurredAt(settlementDate) ?? undefined)
      : undefined;
    if (!Number.isFinite(amount) || amount <= 0) {
      setExpenseErrorAr(CASH_LEDGER_ERRORS.INVALID_AMOUNT);
      return;
    }
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      setExpenseErrorAr(CASH_LEDGER_ERRORS.INVALID_EXCHANGE_RATE);
      return;
    }
    if (!currency) {
      setExpenseErrorAr('يرجى إدخال رمز العملة');
      return;
    }
    if (!occurredAt) {
      setExpenseErrorAr('يرجى اختيار تاريخ صحيح');
      return;
    }
    if (settlementDate && !settledAt) {
      setExpenseErrorAr('يرجى اختيار تاريخ سداد صحيح');
      return;
    }

    try {
      recordMovement({
        companyId: currentCompanyId,
        kind: CASH_MOVEMENT_KINDS.EXPENSE_ACCRUAL,
        fromAccount: DEFERRED_EXPENSE.fromAccount,
        toAccount: DEFERRED_EXPENSE.toAccount,
        amount,
        currency,
        exchangeRate,
        rateSource: RATE_SOURCES.MANUAL,
        occurredAt,
        settledAt,
        descriptionAr: DEFERRED_EXPENSE.labelAr,
        descriptionEn: DEFERRED_EXPENSE.labelEn,
        createdBy: currentUser.id,
      });
      setExpenseAmount('');
      setExpenseRate('');
      setExpenseSettlementDate('');
      setExpenseNoticeAr('تم تسجيل النفقة بنجاح');
    } catch (error) {
      setExpenseErrorAr(errorMessageAr(error, CASH_LEDGER_ERRORS.INVALID_AMOUNT));
    }
  };

  return (
    <section
      dir={settings.language === APP_LANGUAGES.AR ? 'rtl' : 'ltr'}
      className="flex-1 overflow-y-auto p-4 sm:p-6"
      data-testid="cash-safe-view"
    >
      <h1 className="text-lg font-semibold text-amber-300">{t.cashSafe}</h1>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-4">
          <p className="text-xs text-neutral-400">رصيد الخزنة</p>
          <p className="mt-1 text-xl font-semibold text-white">
            {arabicNumber.format(balances[LEDGER_ACCOUNTS.SAFE])}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-4">
          <p className="text-xs text-neutral-400">رصيد البنك</p>
          <p className="mt-1 text-xl font-semibold text-white">
            {arabicNumber.format(balances[LEDGER_ACCOUNTS.BANK])}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs text-neutral-500">
        الأرصدة مشتقة من الحركات بعملاتها الأصلية.
      </p>

      <form
        onSubmit={handleOpeningSubmit}
        className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900/70 p-4"
      >
        <h2 className="text-sm font-semibold text-white">تسجيل رصيد افتتاحي</h2>
        <p className="mt-1 text-xs text-neutral-400">
          من رأس مال صاحب المحل إلى الخزنة أو البنك في التاريخ المختار.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="opening-date" className={LABEL_CLASS}>
              التاريخ
            </label>
            <input
              id="opening-date"
              type="date"
              value={openingDate}
              onChange={(event) => setOpeningDate(event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="opening-destination" className={LABEL_CLASS}>
              الجهة المستلمة
            </label>
            <select
              id="opening-destination"
              value={openingDestination}
              onChange={(event) =>
                setOpeningDestination(event.target.value as OpeningDestinationKey)
              }
              className={INPUT_CLASS}
            >
              {(Object.keys(OPENING_DESTINATIONS) as OpeningDestinationKey[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {OPENING_DESTINATIONS[key].labelAr}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label htmlFor="opening-amount" className={LABEL_CLASS}>
              المبلغ
            </label>
            <input
              id="opening-amount"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={openingAmount}
              onChange={(event) => setOpeningAmount(event.target.value)}
              placeholder="مثال: 100000"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="opening-currency" className={LABEL_CLASS}>
              العملة
            </label>
            <input
              id="opening-currency"
              type="text"
              dir="ltr"
              maxLength={8}
              value={openingCurrency}
              onChange={(event) => setOpeningCurrency(event.target.value)}
              placeholder="SDG"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="opening-rate" className={LABEL_CLASS}>
              سعر الصرف (وحدات العملة مقابل 1 دولار)
            </label>
            <input
              id="opening-rate"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={openingRate}
              onChange={(event) => setOpeningRate(event.target.value)}
              placeholder="مثال: 600"
              className={INPUT_CLASS}
            />
          </div>
        </div>
        {openingErrorAr && (
          <p role="alert" className="mt-3 text-xs text-rose-300">
            {openingErrorAr}
          </p>
        )}
        {openingNoticeAr && (
          <p role="status" className="mt-3 text-xs text-emerald-300">
            {openingNoticeAr}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-400"
        >
          حفظ الرصيد الافتتاحي
        </button>
      </form>

      <form
        onSubmit={handleMovementSubmit}
        className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900/70 p-4"
      >
        <h2 className="text-sm font-semibold text-white">تسجيل حركة نقدية</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="movement-kind" className={LABEL_CLASS}>
              نوع الحركة
            </label>
            <select
              id="movement-kind"
              value={movementType}
              onChange={(event) =>
                setMovementType(event.target.value as MovementTypeKey)
              }
              className={INPUT_CLASS}
            >
              {(Object.keys(MOVEMENT_TYPES) as MovementTypeKey[]).map((key) => (
                <option key={key} value={key}>
                  {MOVEMENT_TYPES[key].labelAr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="movement-date" className={LABEL_CLASS}>
              التاريخ
            </label>
            <input
              id="movement-date"
              type="date"
              value={movementDate}
              onChange={(event) => setMovementDate(event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="movement-amount" className={LABEL_CLASS}>
              المبلغ
            </label>
            <input
              id="movement-amount"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={movementAmount}
              onChange={(event) => setMovementAmount(event.target.value)}
              placeholder="مثال: 50000"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="movement-currency" className={LABEL_CLASS}>
              العملة
            </label>
            <input
              id="movement-currency"
              type="text"
              dir="ltr"
              maxLength={8}
              value={movementCurrency}
              onChange={(event) => setMovementCurrency(event.target.value)}
              placeholder="SDG"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="movement-rate" className={LABEL_CLASS}>
              سعر الصرف (وحدات العملة مقابل 1 دولار)
            </label>
            <input
              id="movement-rate"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={movementRate}
              onChange={(event) => setMovementRate(event.target.value)}
              placeholder="مثال: 600"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="movement-reference" className={LABEL_CLASS}>
              رقم العملية (إلزامي للتحويل البنكي)
            </label>
            <input
              id="movement-reference"
              type="text"
              dir="ltr"
              value={referenceNumber}
              onChange={(event) => setReferenceNumber(event.target.value)}
              placeholder="رقم إشعار البنك"
              className={INPUT_CLASS}
            />
          </div>
          <div className="md:col-span-2">
            <span className={LABEL_CLASS}>صورة إشعار التحويل (إلزامية)</span>
            <div className="flex items-center gap-2">
              <label className="flex-1 cursor-pointer rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-center text-xs font-semibold text-neutral-300 hover:border-amber-500">
                {attachmentName || 'إرفاق صورة الإشعار'}
                <input
                  ref={attachmentInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAttachmentChange}
                  className="hidden"
                />
              </label>
              {attachmentDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentDataUrl('');
                    setAttachmentName('');
                    if (attachmentInputRef.current) {
                      attachmentInputRef.current.value = '';
                    }
                  }}
                  className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3 py-2.5 text-xs text-rose-300"
                >
                  إزالة الصورة
                </button>
              )}
            </div>
          </div>
        </div>
        {movementErrorAr && (
          <p role="alert" className="mt-3 text-xs text-rose-300">
            {movementErrorAr}
          </p>
        )}
        {movementNoticeAr && (
          <p role="status" className="mt-3 text-xs text-emerald-300">
            {movementNoticeAr}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-400"
        >
          حفظ الحركة
        </button>
      </form>

      <form
        onSubmit={handleExpenseSubmit}
        className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900/70 p-4"
      >
        <h2 className="text-sm font-semibold text-white">
          تسجيل نفقة يومية مؤجلة
        </h2>
        <p className="mt-1 text-xs text-neutral-400">
          تُقيَّد النفقة يوم حدوثها، وتُسدَّد لاحقاً؛ اترك تاريخ السداد فارغاً إذا
          لم يكن محدداً بعد.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="expense-date" className={LABEL_CLASS}>
              تاريخ النفقة
            </label>
            <input
              id="expense-date"
              type="date"
              value={expenseDate}
              onChange={(event) => setExpenseDate(event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="expense-settlement-date" className={LABEL_CLASS}>
              تاريخ السداد
            </label>
            <input
              id="expense-settlement-date"
              type="date"
              value={expenseSettlementDate}
              onChange={(event) => setExpenseSettlementDate(event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="expense-amount" className={LABEL_CLASS}>
              المبلغ
            </label>
            <input
              id="expense-amount"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={expenseAmount}
              onChange={(event) => setExpenseAmount(event.target.value)}
              placeholder="مثال: 50000"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="expense-currency" className={LABEL_CLASS}>
              العملة
            </label>
            <input
              id="expense-currency"
              type="text"
              dir="ltr"
              maxLength={8}
              value={expenseCurrency}
              onChange={(event) => setExpenseCurrency(event.target.value)}
              placeholder="SDG"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="expense-rate" className={LABEL_CLASS}>
              سعر الصرف (وحدات العملة مقابل 1 دولار)
            </label>
            <input
              id="expense-rate"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={expenseRate}
              onChange={(event) => setExpenseRate(event.target.value)}
              placeholder="مثال: 600"
              className={INPUT_CLASS}
            />
          </div>
        </div>
        {expenseErrorAr && (
          <p role="alert" className="mt-3 text-xs text-rose-300">
            {expenseErrorAr}
          </p>
        )}
        {expenseNoticeAr && (
          <p role="status" className="mt-3 text-xs text-emerald-300">
            {expenseNoticeAr}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-400"
        >
          حفظ النفقة
        </button>
      </form>

      <div className="mt-6">
        <h2 className="text-sm font-semibold text-white">النفقات غير المسددة</h2>
        {unsettledExpenses.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-400">
            لا توجد نفقات مؤجلة مستحقة السداد.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {unsettledExpenses.map((movement) => (
              <li
                key={movement.id}
                className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    {movement.descriptionAr || DEFERRED_EXPENSE.labelAr}
                  </span>
                  <span className="text-xs text-neutral-400">
                    {arabicNumber.format(movement.amount)} {movement.currency}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400">
                  <span>
                    تاريخ النفقة: {formatArabicDate(movement.occurredAt)}
                  </span>
                  <span>
                    تاريخ السداد:{' '}
                    {movement.settledAt
                      ? formatArabicDate(movement.settledAt)
                      : 'غير محدد'}
                  </span>
                  <span>
                    ما يعادل {arabicNumber.format(movementUsdAmount(movement))}{' '}
                    دولار
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6">
        <h2 className="text-sm font-semibold text-white">سجل الحركات</h2>
        {datedMovements.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-400">
            لا توجد حركات مسجّلة في الخزنة أو البنك بعد.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {datedMovements.map((movement) => (
              <li
                key={movement.id}
                className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    {movement.descriptionAr || 'حركة نقدية'}
                  </span>
                  <span className="text-xs text-neutral-400">
                    {formatArabicDate(movement.occurredAt)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400">
                  <span>
                    من {ACCOUNT_LABELS_AR[movement.fromAccount]} إلى{' '}
                    {ACCOUNT_LABELS_AR[movement.toAccount]}
                  </span>
                  <span>
                    {arabicNumber.format(movement.amount)} {movement.currency}
                  </span>
                  <span>
                    ما يعادل {arabicNumber.format(movementUsdAmount(movement))} دولار
                  </span>
                  {movement.referenceNumber && (
                    <span>رقم العملية: {movement.referenceNumber}</span>
                  )}
                  {movement.attachmentDataUrl && (
                    <a
                      href={movement.attachmentDataUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-300 hover:underline"
                    >
                      عرض الإشعار
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
