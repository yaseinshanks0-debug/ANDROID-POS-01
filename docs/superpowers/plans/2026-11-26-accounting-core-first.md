# Cash Ledger & Accounting Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an offline-first, Arabic-first cash/bank ledger and accounting core to the existing Android POS so money movements, daily expenses, product receipts, profit/loss and capital are recorded accurately from a fresh company with no historical migration.

**Architecture:** A pure TypeScript ledger library (`src/lib/cash-ledger.ts`, `cash-ledger-reports.ts`) owns validation, balances, double-entry lines, USD valuation and reports. A standalone `CashLedgerContext` persists company-scoped movements to `localStorage` through the existing persistence hooks; pure adapters derive movements from existing sales and stock receipts. A new `cash` tab provides the daily UI, and `ReportsView` gains Arabic statements. No changes to `pos-calculations.ts`.

**Tech Stack:** React 19 + TypeScript strict, Vite, Drizzle schema (read-only reference), `localStorage` via `src/context/pos-storage-helpers.ts`, `tsx --test` (Node test runner), Tailwind, Capacitor Android debug APK.

**Spec:** `docs/superpowers/specs/2026-11-26-accounting-core-first-design.md`

## Global Constraints

- Branch `qbpos-parity`; local commits only; **no push, no PR**. `GIT` = `C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe`.
- **Never modify** `src/lib/pos-calculations.ts`, any pre-existing test file, or any performance threshold. Baseline: `npm test` 310/310, `npm run lint` exit 0, APK builds. New tests live only in newly created `cash-ledger*.test.ts` files.
- TDD per task: failing test → make it pass → focused tests → commit. Commit after each task.
- Arabic first: inputs, labels, errors, reports and RTL. Company values are settings, not constants in UI.
- Fresh company only: no historical migration, no invented exchange rates or reference numbers. Old companies remain read-only with an Arabic warning in reports.
- One bank account and one cash safe per company, company-wide; `branchId` is metadata on each movement, not a separate account. The authoritative cash balance is **derived from movements**; `accounts.balance` is never a second source of truth.
- Payment mapping: `cash` → safe; `bank_transfer` → bank with mandatory `referenceNumber` + `attachmentDataUrl`; `card` and `qr_nfc` → bank as settlement. Stock movements of `type: 'restock'` are goods receipts.
- Rate convention: `exchangeRate` = currency units per 1 USD; USD value = `amount / exchangeRate`. Every new movement stores `exchangeRate` and `rateSource`.
- **Report classification is by `kind`, never by the sign of a derived counterparty balance.** `computeAccountBalances` is authoritative only for `SAFE`/`BANK` cash. `CUSTOMER`, `OWNER_EQUITY` and `INVENTORY` are clearing counterparties; their derived sign is not read by any report.
- Price repricing uses the existing `exchange-rate-repricing.ts` and `sdgPriceAdjustmentPolicy = 'proportional'`; never rewrite historical transactions.
- Offline-first; cloud/LAN sync is a later reconciliation phase, not a condition for recording.
- Reference is QBPOS 11.0 only. Screenshots are QBPOS 2013 / PRACTICE MODE and cannot promote any `[DERIVED]` rule. Do not open or modify `loria` or `sgarh`.

## Review Focus

These five input classes are implied by the spec but no single happy path pins them; each line names the task whose test owns it.

1. **Bank transfer missing reference or image** → rejected with an Arabic error, never stored half-documented; test in Task 1.
2. **Transfer larger than the source account balance** → blocked with an Arabic error before recording; test in Task 2.
3. **Owner withdrawal or supplier payment treated as an operating expense** → must be excluded from profit; test in Task 4.
4. **Deferred expense settled later at a different rate** → expensed once at accrual-date rate; settlement must not double-count or leak into sale margin; test in Task 8.
5. **Old sale with no `exchangeRateUsed`** → excluded from USD performance with a counted warning, never valued at today's rate; tests in Task 3 and Task 4.

Additionally, a negative/zero/non-finite amount is rejected (Task 1), and duplicate `sourceId` never creates a second movement (Task 3).

---

### Task 1: Ledger contracts, exact enums and movement validation

**Files:**
- Create: `src/lib/cash-ledger.ts`
- Create: `src/lib/__tests__/cash-ledger-fixtures.ts` (shared fixtures; not matched by `*.test.ts`)
- Test: `src/lib/__tests__/cash-ledger.test.ts`

**Interfaces:**
- Consumes: `SupportedCurrency`, `StockMovement` from `src/lib/types.ts`.
- Produces (exact values — do not invent others):
  - `LEDGER_ACCOUNTS`: `SAFE:'safe'`, `BANK:'bank'`, `CUSTOMER:'customer'`, `SUPPLIER:'supplier'`, `OWNER_EQUITY:'owner_equity'`, `INVENTORY:'inventory'`.
  - `CASH_MOVEMENT_KINDS`: `OPENING_BALANCE:'opening_balance'`, `SALE_CASH:'sale_cash'`, `SALE_CARD:'sale_card'`, `SALE_QR:'sale_qr'`, `SALE_BANK_TRANSFER:'sale_bank_transfer'`, `BANK_TO_SAFE:'bank_to_safe'`, `SAFE_TO_BANK:'safe_to_bank'`, `OWNER_WITHDRAWAL:'owner_withdrawal'`, `SUPPLIER_PAYMENT:'supplier_payment'`, `GOODS_RECEIPT:'goods_receipt'`, `EXPENSE_ACCRUAL:'expense_accrual'`, `EXPENSE_SETTLEMENT:'expense_settlement'`.
  - `RATE_SOURCES`: `TRANSACTION:'transaction'`, `MANUAL:'manual'`, `RATE_HISTORY:'rate_history'`.
  - `CASH_LEDGER_ERRORS` with Arabic messages containing exactly: `مبلغ الحركة يجب أن يكون أكبر من صفر`, `تحويل بنكي يتطلب رقم عملية وصورة إشعار`, `سعر الصرف غير صالح`, `رصيد المصدر غير كافٍ`.
  - Extracted union types `LedgerAccount`, `CashMovementKind`, `RateSource` via `(typeof OBJ)[keyof typeof OBJ]`.
  - Flat interface `CashMovement` with fields: `id`, `companyId`, `branchId?`, `kind`, `fromAccount`, `toAccount`, `amount` (positive finite), `currency`, `exchangeRate` (positive finite), `rateSource`, `referenceNumber?`, `attachmentDataUrl?`, `occurredAt`, `settledAt?`, `descriptionAr`, `descriptionEn`, `sourceId?`, `createdBy`, `createdAt`.
  - `type NewCashMovementInput = Omit<CashMovement, 'id' | 'createdAt'> & { id?: string }`.
  - Flat interface `ReceiptInput` = `Pick<StockMovement, 'id'|'timestamp'|'type'|'quantityChange'|'unitCost'|'currency'|'supplierName'|'invoiceNumber'> & { exchangeRate: number }` (`StockMovement` itself stores no rate, so the caller supplies the rate of the receipt day).
  - `createCashMovement(input: NewCashMovementInput): CashMovement`.
  - `isBankTransferKind(kind: CashMovementKind): boolean` — true for `SALE_BANK_TRANSFER`, `BANK_TO_SAFE`, `SAFE_TO_BANK`, `OWNER_WITHDRAWAL`, `SUPPLIER_PAYMENT`.
  - `normalizeCashLedgerState(value: unknown): CashMovement[]` (used by Task 5).

- [ ] **Step 1: Create shared fixtures and write failing tests**

`cash-ledger-fixtures.ts` exports `baseInput()` returning a valid `NewCashMovementInput`: `companyId:'comp-test'`, `kind:SALE_CASH`, `fromAccount:CUSTOMER`, `toAccount:SAFE`, `amount:100000`, `currency:'SDG'`, `exchangeRate:400`, `rateSource:TRANSACTION`, `occurredAt:'2026-11-26T10:00:00.000Z'`, Arabic/English descriptions, `createdBy:'tester'`. Also export `saleFixture()` returning a `Pick<Transaction, 'id'|'timestamp'|'branchId'|'currency'|'exchangeRateUsed'|'paymentMethod'|'grandTotal'|'transferReference'|'transferReceiptImage'|'transferReceiptImages'>` with `id:'sale-1'`, rate `400`, total `100000`, `paymentMethod:'cash'`, and `receiptFixture()` returning a `ReceiptInput` (defined in Task 3) with `id:'receipt-1'`, `type:'restock'`, `quantityChange:1`, `unitCost:70000`, `currency:'SDG'`, `exchangeRate:400`, `supplierName:'مورد تجريبي'`, `invoiceNumber:'INV-1'`.

```ts
test('createCashMovement rejects zero, negative and non-finite amounts in Arabic', () => {
  for (const amount of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => createCashMovement({ ...baseInput(), amount }), /مبلغ الحركة يجب أن يكون أكبر من صفر/);
  }
});

test('createCashMovement rejects an invalid exchange rate in Arabic', () => {
  for (const exchangeRate of [0, -1, Number.NaN]) {
    assert.throws(() => createCashMovement({ ...baseInput(), exchangeRate }), /سعر الصرف غير صالح/);
  }
});

test('createCashMovement requires a reference number and attachment for every bank transfer kind', () => {
  for (const kind of [SALE_BANK_TRANSFER, BANK_TO_SAFE, SAFE_TO_BANK, OWNER_WITHDRAWAL, SUPPLIER_PAYMENT]) {
    assert.throws(
      () => createCashMovement({ ...baseInput(), kind, referenceNumber: undefined, attachmentDataUrl: undefined }),
      /تحويل بنكي يتطلب رقم عملية وصورة إشعار/
    );
  }
});

test('createCashMovement accepts a cash sale and stamps an id', () => {
  const movement = createCashMovement(baseInput());
  assert.ok(movement.id.length > 0);
  assert.equal(movement.amount, 100000);
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger.test.ts`
Expected: FAIL — module `cash-ledger` not found / exports undefined.

- [ ] **Step 3: Implement the contracts in `src/lib/cash-ledger.ts`**

Follow `.agents/skills/typescript/SKILL.md`: const objects first, extracted unions, flat interfaces, no `any`, `import type` for type-only imports. All errors are Arabic strings from `CASH_LEDGER_ERRORS`. `normalizeCashLedgerState` returns only entries with non-empty `id`, a known `kind`, a known account pair, positive finite `amount` and positive finite `exchangeRate`.

- [ ] **Step 4: Run tests and verify they pass**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger.test.ts`
Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/cash-ledger.ts src/lib/__tests__/cash-ledger-fixtures.ts src/lib/__tests__/cash-ledger.test.ts
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): add cash movement contracts and validation"
```

---

### Task 2: Balances, double-entry lines and sufficient-funds guard

**Files:**
- Modify: `src/lib/cash-ledger.ts`
- Modify test: `src/lib/__tests__/cash-ledger.test.ts`

**Interfaces:**
- Consumes: `CashMovement`, `LEDGER_ACCOUNTS`, `CASH_LEDGER_ERRORS`, fixtures from Task 1.
- Produces:
  - Flat interface `JournalLine` with scalar fields `account`, `drCr`, `amountUsd`, `memoAr`, `memoEn`.
  - `movementUsdAmount(movement: CashMovement): number` = `amount / exchangeRate`.
  - `computeAccountBalances(movements: readonly CashMovement[]): Record<LedgerAccount, number>`.
  - `buildJournalLines(movement: CashMovement): JournalLine[]`.
  - `assertSufficientBalance(balances: Record<LedgerAccount, number>, fromAccount: LedgerAccount, amount: number): void`.

- [ ] **Step 1: Write failing tests**

```ts
test('computeAccountBalances derives cash balances and leaves the safe untouched by a bank withdrawal', () => {
  const openSafe = createCashMovement({ ...baseInput(), kind: OPENING_BALANCE, fromAccount: OWNER_EQUITY, toAccount: SAFE, amount: 500000 });
  const openBank = createCashMovement({ ...baseInput(), kind: OPENING_BALANCE, fromAccount: OWNER_EQUITY, toAccount: BANK, amount: 200000 });
  const withdrawal = createCashMovement({ ...baseInput(), kind: BANK_TO_SAFE, fromAccount: BANK, toAccount: SAFE, amount: 90000, referenceNumber: 'OP-1', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const balances = computeAccountBalances([openSafe, openBank, withdrawal]);
  assert.equal(balances.safe, 590000);
  assert.equal(balances.bank, 110000);
});

test('buildJournalLines produces equal debit and credit in USD', () => {
  const lines = buildJournalLines(createCashMovement({ ...baseInput(), amount: 100000, exchangeRate: 400 }));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].amountUsd, 250);
  assert.equal(lines[1].amountUsd, 250);
  assert.notEqual(lines[0].drCr, lines[1].drCr);
});

test('assertSufficientBalance throws an Arabic error when the source is overdrawn', () => {
  assert.throws(() => assertSufficientBalance({ ...emptyBalances(), safe: 1000 }, SAFE, 2000), /رصيد المصدر غير كافٍ/);
});

test('movementUsdAmount uses the rate stored on the movement', () => {
  assert.equal(movementUsdAmount(createCashMovement({ ...baseInput(), exchangeRate: 500 })), 200);
});
```

`emptyBalances()` is a small fixture helper added to `cash-ledger-fixtures.ts` returning all six accounts at zero.

- [ ] **Step 2: Run tests and verify they fail**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger.test.ts`
Expected: FAIL — exported functions missing.

- [ ] **Step 3: Implement the functions in `src/lib/cash-ledger.ts`**

`computeAccountBalances` adds `amount` to `toAccount` and subtracts it from `fromAccount` for every account; do not clamp negative values — the guard is a separate explicit check. `buildJournalLines` emits two lines with opposite `drCr` values whose `amountUsd` both equal `movementUsdAmount`; the account-side mapping by `kind` is left to the implementer as long as debits equal credits. `assertSufficientBalance` compares against the source account only.

- [ ] **Step 4: Run tests and verify they pass**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger.test.ts`
Expected: PASS — 8 tests.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/cash-ledger.ts src/lib/__tests__/cash-ledger-fixtures.ts src/lib/__tests__/cash-ledger.test.ts
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): derive balances and double-entry lines"
```

---

### Task 3: Idempotent adapters for sales and goods receipts

**Files:**
- Modify: `src/lib/cash-ledger.ts`
- Modify test: `src/lib/__tests__/cash-ledger.test.ts`

**Interfaces:**
- Consumes: `Transaction`, `StockMovement` from `src/lib/types.ts`; Task 1–2 exports and fixtures.
- Produces:
  - `buildSaleMovement(transaction: Pick<Transaction, 'id'|'timestamp'|'branchId'|'currency'|'exchangeRateUsed'|'paymentMethod'|'grandTotal'|'transferReference'|'transferReceiptImage'|'transferReceiptImages'>): CashMovement | null`.
  - `buildReceiptMovements(stockMovements: readonly ReceiptInput[]): CashMovement[]`.
  - `mergeMovementsById(existing: readonly CashMovement[], incoming: readonly CashMovement[]): CashMovement[]`.

- [ ] **Step 1: Write failing tests**

```ts
test('buildSaleMovement maps each payment method to exactly one account', () => {
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'cash' })?.toAccount, SAFE);
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'card' })?.toAccount, BANK);
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'qr_nfc' })?.toAccount, BANK);
  assert.equal(buildSaleMovement({ ...saleFixture(), paymentMethod: 'bank_transfer' })?.toAccount, BANK);
});

test('buildSaleMovement returns null when the transaction has no usable rate', () => {
  assert.equal(buildSaleMovement({ ...saleFixture(), exchangeRateUsed: undefined }), null);
  assert.equal(buildSaleMovement({ ...saleFixture(), exchangeRateUsed: Number.NaN }), null);
});

test('a bank-transfer sale never changes the safe balance', () => {
  const sale = buildSaleMovement({ ...saleFixture(), paymentMethod: 'bank_transfer', transferReference: 'OP-9', transferReceiptImage: 'data:image/png;base64,AAAA' });
  assert.ok(sale);
  assert.equal(computeAccountBalances([sale]).safe, 0);
  assert.equal(computeAccountBalances([sale]).bank, 100000);
});

test('buildReceiptMovements creates one supplier movement per restock invoice', () => {
  const results = buildReceiptMovements([receiptFixture(), { ...receiptFixture(), id: 'sale-2', type: 'sale' }]);
  assert.equal(results.length, 1);
  assert.equal(results[0].kind, GOODS_RECEIPT);
  assert.equal(results[0].toAccount, SUPPLIER);
  assert.equal(results[0].amount, 70000);
});

test('mergeMovementsById ignores duplicate sourceId', () => {
  const first = createCashMovement({ ...baseInput(), sourceId: 'sale-1' });
  const again = createCashMovement({ ...baseInput(), sourceId: 'sale-1' });
  assert.equal(mergeMovementsById([], [first, again]).length, 1);
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger.test.ts`
Expected: FAIL — adapter functions missing.

- [ ] **Step 3: Implement the adapters in `src/lib/cash-ledger.ts`**

Map `paymentMethod` with the Global Constraints mapping; `card`/`qr_nfc` use `SALE_CARD`/`SALE_QR`, `bank_transfer` uses `SALE_BANK_TRANSFER` and requires reference/attachment via `createCashMovement`. Set `sourceId = transaction.id` / `stockMovement.id`, `rateSource = RATE_SOURCES.TRANSACTION`, `exchangeRate = transaction.exchangeRateUsed` for sales and `receiptInput.exchangeRate` for receipts. Attachments come from `transferReceiptImages?.[0] ?? transferReceiptImage`. Return `null` for a sale when `exchangeRateUsed` is missing or non-finite; skip a receipt when its `exchangeRate` is missing or non-finite. Do not call `assertSufficientBalance` inside adapters — that belongs to the UI.

- [ ] **Step 4: Run tests and verify they pass**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger.test.ts`
Expected: PASS — 13 tests.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/cash-ledger.ts src/lib/__tests__/cash-ledger.test.ts
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): derive idempotent sale and receipt movements"
```

---

### Task 4: USD performance, capital and exchange-difference reports

**Files:**
- Create: `src/lib/cash-ledger-reports.ts`
- Test: `src/lib/__tests__/cash-ledger-reports.test.ts` (imports the shared fixtures)

**Interfaces:**
- Consumes: `CashMovement`, `movementUsdAmount`, `LEDGER_ACCOUNTS`, `CASH_MOVEMENT_KINDS` from Tasks 1–3.
- Produces (flat scalar fields only):
  - `CashStatement`: `movementCount`, `totalIn`, `totalOut`, `closingBalance`.
  - `PerformanceReport`: `revenueUsd`, `cogsUsd`, `operatingExpensesUsd`, `operatingProfitUsd`, `fxDifferenceUsd`, `netProfitUsd`, `excludedWithoutRate`.
  - `CapitalReport`: `openingCapitalUsd`, `ownerDrawsUsd`, `retainedProfitUsd`, `closingCapitalUsd`, `closingCapitalSdgAtToday`.
  - `buildCashStatement(movements: readonly CashMovement[], account: LedgerAccount, fromIso: string, toIso: string): CashStatement`.
  - `buildPerformanceReport(movements: readonly CashMovement[], closingRate?: number): PerformanceReport`.
  - `buildCapitalReport(movements: readonly CashMovement[], closingRate: number): CapitalReport`.
  - `buildFxDifference(movements: readonly CashMovement[], closingRate: number): number`.

- [ ] **Step 1: Write failing tests**

```ts
test('a later rate change does not alter a stored sale USD value', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const report = buildPerformanceReport([sale]);
  assert.equal(report.revenueUsd, 250);
  assert.equal(buildPerformanceReport([sale], 500).revenueUsd, 250);
});

test('movements without a usable rate are excluded and counted', () => {
  const broken = { ...baseInput(), exchangeRate: Number.NaN } as CashMovement;
  const report = buildPerformanceReport([broken]);
  assert.equal(report.revenueUsd, 0);
  assert.equal(report.excludedWithoutRate, 1);
});

test('owner withdrawals and supplier payments never reduce operating profit', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const draw = createCashMovement({ ...baseInput(), kind: OWNER_WITHDRAWAL, fromAccount: BANK, toAccount: OWNER_EQUITY, amount: 90000, exchangeRate: 400, referenceNumber: 'OP-2', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const pay = createCashMovement({ ...baseInput(), kind: SUPPLIER_PAYMENT, fromAccount: BANK, toAccount: SUPPLIER, amount: 70000, exchangeRate: 400, referenceNumber: 'OP-3', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const report = buildPerformanceReport([sale, draw, pay]);
  assert.equal(report.operatingExpensesUsd, 0);
  assert.equal(report.operatingProfitUsd, 250);
});

test('fx difference is a separate line and does not enter the sale margin', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const report = buildPerformanceReport([sale], 500);
  assert.equal(report.operatingProfitUsd, 250);
  assert.equal(report.fxDifferenceUsd, buildFxDifference([sale], 500));
  assert.notEqual(report.fxDifferenceUsd, 0);
});

test('buildCapitalReport shows historical USD capital and a labelled today-rate SDG view', () => {
  const opening = createCashMovement({ ...baseInput(), kind: OPENING_BALANCE, amount: 400000, exchangeRate: 400, fromAccount: OWNER_EQUITY, toAccount: SAFE });
  const report = buildCapitalReport([opening], 500);
  assert.equal(report.openingCapitalUsd, 1000);
  assert.equal(report.closingCapitalSdgAtToday, 500000);
});

test('buildCashStatement filters by date range', () => {
  const old = createCashMovement({ ...baseInput(), occurredAt: '2026-01-01T00:00:00.000Z' });
  const current = createCashMovement({ ...baseInput(), occurredAt: '2026-11-26T00:00:00.000Z' });
  const statement = buildCashStatement([old, current], SAFE, '2026-11-01T00:00:00.000Z', '2026-11-30T00:00:00.000Z');
  assert.equal(statement.movementCount, 1);
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger-reports.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the report builders in `src/lib/cash-ledger-reports.ts`**

Classify by `kind`: revenue = `SALE_*`; cogs = `GOODS_RECEIPT`; operating expenses = `EXPENSE_ACCRUAL`; owner draws = `OWNER_WITHDRAWAL`; supplier payments = `SUPPLIER_PAYMENT`; `EXPENSE_SETTLEMENT` is classified nowhere in revenue/cogs/operating expenses (Task 8 pins this). Use each movement's own `exchangeRate` via `movementUsdAmount` for every historical value. The optional `closingRate` of `buildPerformanceReport` is used **only** to set `fxDifferenceUsd` via `buildFxDifference`, never to value a sale. `buildCapitalReport` uses its own `closingRate` only for `closingCapitalSdgAtToday`. `excludedWithoutRate` counts movements whose `exchangeRate` is not finite or ≤ 0. `buildFxDifference` compares the USD value of monetary balances at their stored rates versus the closing rate and returns only that difference.

- [ ] **Step 4: Run tests and verify they pass**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger-reports.test.ts`
Expected: PASS — 6 tests.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/cash-ledger-reports.ts src/lib/__tests__/cash-ledger-reports.test.ts
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): add USD performance and capital reports"
```

---

### Task 5: Company-scoped persistence and CashLedgerContext

**Files:**
- Modify: `src/context/pos-storage-helpers.ts:64-96`
- Create: `src/context/CashLedgerContext.tsx`
- Test: `src/lib/__tests__/cash-ledger-storage.test.ts`

**Interfaces:**
- Consumes: `normalizeCashLedgerState` from Task 1; `usePersistCompanyScopedSlice` from `src/context/domains/usePersistStorageState.ts`; `STORAGE_KEYS`/`PRACTICE_STORAGE_KEYS` from `pos-storage-helpers.ts`.
- Produces:
  - `STORAGE_KEYS.CASH_LEDGER = 'dqnamo_pos_cash_ledger_v1'` and `PRACTICE_STORAGE_KEYS.CASH_LEDGER = 'dqnamo_pos_practice_cash_ledger_v1'`.
  - `CashLedgerContextValue` with `movements: CashMovement[]`, `recordMovement(input: NewCashMovementInput): void`, `recordMovements(inputs: readonly NewCashMovementInput[]): void`, `openingBalanceUsd: number`.
  - `CashLedgerProvider` and `useCashLedger(): CashLedgerContextValue`.

- [ ] **Step 1: Write failing test**

```ts
test('normalizeCashLedgerState drops malformed persisted entries', () => {
  const cleaned = normalizeCashLedgerState([
    { id: 'ok', kind: 'sale_cash', fromAccount: 'customer', toAccount: 'safe', amount: 1000, exchangeRate: 400, currency: 'SDG' },
    { id: '', kind: 'sale_cash', fromAccount: 'customer', toAccount: 'safe', amount: 1000, exchangeRate: 400, currency: 'SDG' },
    { id: 'bad', kind: 'sale_cash', fromAccount: 'customer', toAccount: 'safe', amount: -1, exchangeRate: 400, currency: 'SDG' },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].id, 'ok');
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger-storage.test.ts`
Expected: FAIL — malformed entries retained or export missing.

- [ ] **Step 3: Implement persistence and provider**

Add only the two storage keys in `pos-storage-helpers.ts`. In `CashLedgerContext.tsx` hold `movements` in `useState`, initialize via `normalizeCashLedgerState`, persist with `usePersistCompanyScopedSlice` using `prodBaseKey: STORAGE_KEYS.CASH_LEDGER` and `practiceKey: PRACTICE_STORAGE_KEYS.CASH_LEDGER`, and implement `recordMovement`/`recordMovements` with `createCashMovement` + `mergeMovementsById`. Clear/reload state when `currentCompanyId` or `workspaceMode` changes, following `POSContext.tsx`.

- [ ] **Step 4: Run test and verify it passes**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger-storage.test.ts`
Expected: PASS — 1 test.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/context/pos-storage-helpers.ts src/context/CashLedgerContext.tsx src/lib/__tests__/cash-ledger-storage.test.ts
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): persist company-scoped cash movements"
```

---

### Task 6: Navigation shell and idempotent sale/receipt sync

**Files:**
- Modify: `src/lib/types.ts:726-737`
- Modify: `src/lib/translations.ts:8-21` and the `ar` block near lines 210-211
- Modify: `src/components/layout/BottomNavigation.tsx:8-18,30-40,59`
- Modify: `src/App.tsx:7,138-139,200-205`
- Create: `src/components/cash/CashSafeView.tsx` (minimal shell)
- Create: `src/components/cash/useLedgerSync.ts`
- Test: `src/lib/__tests__/cash-navigation.test.ts`

**Interfaces:**
- Consumes: `CashLedgerProvider`, `useCashLedger` from Task 5; `buildSaleMovement`, `buildReceiptMovements`, `mergeMovementsById` from Task 3; `transactions` and `stockMovements` from `usePOS()` (confirmed at `POSContext.tsx:168,171`).
- Produces: `APP_NAV_TABS.CASH = 'cash'`; translation key `cashSafe` in both `en` and `ar`; `useLedgerSync(): void`.

- [ ] **Step 1: Write failing test**

```ts
test('the cash tab and its Arabic/English labels exist', () => {
  assert.equal(APP_NAV_TABS.CASH, 'cash');
  assert.ok(translations.en.cashSafe.length > 0);
  assert.ok(translations.ar.cashSafe.length > 0);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-navigation.test.ts`
Expected: FAIL — `CASH` undefined / `cashSafe` undefined.

- [ ] **Step 3: Wire navigation and sync**

Add `CASH: 'cash'` to `APP_NAV_TABS`; add `cashSafe: 'Safe / Bank'` in `en` and `cashSafe: 'الخزنة'` in `ar`; add a `Vault` nav item and change `grid-cols-9` to `grid-cols-10` in `BottomNavigation.tsx:59` (keep the single-row `h-16` nav); wrap `POSAppInner` with `CashLedgerProvider` inside `POSProvider` in `App.tsx`; render `{activeTab === 'cash' && <CashSafeView />}`; in `useLedgerSync`, watch `transactions` and `stockMovements` and call `recordMovements` with the adapter output, relying on `sourceId` idempotence.

- [ ] **Step 4: Verify build and tests**

Run: `npm run lint` then `npm test`
Expected: exit 0; all 310 baseline tests plus the new `cash-ledger*` tests pass. Manual: the `cash` tab opens and shows the Arabic empty state.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/types.ts src/lib/translations.ts src/components/layout/BottomNavigation.tsx src/App.tsx src/components/cash src/lib/__tests__/cash-navigation.test.ts
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): add safe/bank tab and idempotent sync"
```

---

### Task 7: Daily cash-safe operations UI

**Files:**
- Create: `src/lib/ledger-attachment.ts`
- Test: `src/lib/__tests__/ledger-attachment.test.ts`
- Modify: `src/components/cash/CashSafeView.tsx`

**Interfaces:**
- Consumes: `useCashLedger`, `computeAccountBalances`, `assertSufficientBalance`, `CASH_MOVEMENT_KINDS`, `LEDGER_ACCOUNTS` from Tasks 1–6.
- Produces: `validateLedgerAttachment(sizeBytes: number, mimeType: string): { ok: boolean; errorAr?: string }` and `MAX_LEDGER_ATTACHMENT_BYTES = 512 * 1024`.

- [ ] **Step 1: Write failing test**

```ts
test('validateLedgerAttachment rejects images over 512KB with an Arabic error', () => {
  assert.equal(validateLedgerAttachment(512 * 1024, 'image/png').ok, true);
  const result = validateLedgerAttachment(512 * 1024 + 1, 'image/png');
  assert.equal(result.ok, false);
  assert.match(result.errorAr ?? '', /حجم الصورة/);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/ledger-attachment.test.ts`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement the attachment guard and the UI**

`validateLedgerAttachment` is pure (takes size and MIME, not a browser `File`; accepts `image/png`, `image/jpeg`, `image/webp`). In `CashSafeView.tsx` add: opening-balance form (equity → safe/bank at the user-chosen date), movement form with kind/amount/currency/rate/reference/attachment, `assertSufficientBalance` before `recordMovement`, Arabic balance strip for safe and bank, a dated movement list, and a visible Arabic error when a bank-transfer reference or image is missing.

- [ ] **Step 4: Verify**

Run: `npm run lint` then `npm test`
Expected: exit 0; all tests pass. Manual: record an opening balance, a bank-to-safe withdrawal with reference and image, and a cash payout; verify balances update and an overdrawn source is blocked.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/ledger-attachment.ts src/lib/__tests__/ledger-attachment.test.ts src/components/cash/CashSafeView.tsx
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): add Arabic cash-safe operations"
```

---

### Task 8: Deferred daily expenses with two dates

**Files:**
- Modify: `src/lib/cash-ledger-reports.ts`
- Modify test: `src/lib/__tests__/cash-ledger-reports.test.ts`
- Modify: `src/components/cash/CashSafeView.tsx`

**Interfaces:**
- Consumes: `EXPENSE_ACCRUAL`, `EXPENSE_SETTLEMENT`, `occurredAt`, `settledAt` from Task 1; `buildPerformanceReport`, `buildFxDifference` from Task 4; `useCashLedger` from Task 5.
- Produces: no new exports — this task pins the accrual/settlement behaviour with tests and exposes it in the UI.

- [ ] **Step 1: Write failing tests**

```ts
test('a deferred expense is recognised once at its accrual-date rate', () => {
  const accrual = createCashMovement({ ...baseInput(), kind: EXPENSE_ACCRUAL, fromAccount: SUPPLIER, toAccount: SAFE, amount: 200000, exchangeRate: 400, occurredAt: '2026-11-01T00:00:00.000Z', settledAt: '2026-11-07T00:00:00.000Z' });
  const report = buildPerformanceReport([accrual], 500);
  assert.equal(report.operatingExpensesUsd, 500);
  assert.equal(report.excludedWithoutRate, 0);
});

test('settling a deferred expense later never double-counts it or touches the sale margin', () => {
  const sale = createCashMovement({ ...baseInput(), kind: SALE_CASH, amount: 100000, exchangeRate: 400 });
  const accrual = createCashMovement({ ...baseInput(), kind: EXPENSE_ACCRUAL, fromAccount: SUPPLIER, toAccount: SAFE, amount: 200000, exchangeRate: 400, occurredAt: '2026-11-01T00:00:00.000Z', settledAt: '2026-11-07T00:00:00.000Z' });
  const settlement = createCashMovement({ ...baseInput(), kind: EXPENSE_SETTLEMENT, fromAccount: BANK, toAccount: SUPPLIER, amount: 200000, exchangeRate: 500, occurredAt: '2026-11-07T00:00:00.000Z', referenceNumber: 'OP-7', attachmentDataUrl: 'data:image/png;base64,AAAA' });
  const report = buildPerformanceReport([sale, accrual, settlement]);
  assert.equal(report.operatingExpensesUsd, 500);
  assert.equal(report.operatingProfitUsd, -250);
  assert.equal(report.fxDifferenceUsd, 0);
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger-reports.test.ts`
Expected: FAIL — accrual/settlement not classified; expense counted twice.

- [ ] **Step 3: Implement classification and the UI**

Extend `buildPerformanceReport` so `EXPENSE_ACCRUAL` counts once in `operatingExpensesUsd` at its own `exchangeRate`, and `EXPENSE_SETTLEMENT` counts nowhere in revenue, cogs or operating expenses — its rate difference is surfaced only through `buildFxDifference` when a closing rate is supplied. In `CashSafeView.tsx` add an expense form with separate Arabic-labelled «تاريخ النفقة» (`occurredAt`) and «تاريخ السداد» (`settledAt`) inputs, and list unsettled accruals with their due date.

- [ ] **Step 4: Verify**

Run: `npx tsx --test --test-concurrency=1 src/lib/__tests__/cash-ledger-reports.test.ts` then `npm run lint` then `npm test`
Expected: PASS — 8 report tests; lint and full suite clean.

- [ ] **Step 5: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/cash-ledger.ts src/lib/cash-ledger-reports.ts src/lib/__tests__/cash-ledger-reports.test.ts src/components/cash/CashSafeView.tsx
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(ledger): accrue daily expenses with separate settlement date"
```

---

### Task 9: Arabic statements in ReportsView

**Files:**
- Modify: `src/components/reports/ReportsView.tsx`

**Interfaces:**
- Consumes: `buildCashStatement`, `buildPerformanceReport`, `buildCapitalReport`, `buildFxDifference` from Task 4; `useCashLedger` from Task 5.
- Produces: a labelled RTL section in `ReportsView` showing safe/bank statement, USD performance, exchange difference, and capital; Arabic warnings described below.

- [ ] **Step 1: Add the section**

Render the report builders' scalar fields with Arabic labels and RTL layout. Do not add new calculation logic to the component. Show «العملة غير مسجّلة لهذه العمليات» whenever `excludedWithoutRate > 0`, and «لا توجد حركات مسجّلة لهذه الشركة» when the company has no ledger movements (old companies). Label the SDG capital figure explicitly as «بسعر اليوم».

- [ ] **Step 2: Verify**

Run: `npm run lint` then `npm test`
Expected: exit 0; all tests pass. Manual: after a sale and a bank-to-safe transfer, the statement shows both movements and the USD performance figure matches the stored rate, not today's rate.

- [ ] **Step 3: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/components/reports/ReportsView.tsx
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "feat(reports): add Arabic cash, USD performance and capital statements"
```

---

### Task 10: Full verification and documentation

**Files:**
- Create: `.superpowers/sdd/2026-11-26-accounting-core/progress.md`

- [ ] **Step 1: Run the full checks**

Run: `npm run lint`, then `npm test`, then
`$env:JAVA_HOME='C:\Users\yasein\AppData\Local\Temp\opencode\jdk25-extract\jdk-25.0.5.1+2'; npm run apk:build`

Expected: lint exit 0; all 310 baseline tests plus the new `cash-ledger*` tests pass; `BUILD SUCCESSFUL`. Restore any tracked `.data/*.json` files changed by tests before committing.

- [ ] **Step 2: Record the artifact and acceptance limits**

Record APK size and SHA-256 in `progress.md`. State explicitly: acceptance on a scratch company/device is still pending; no device session was available; `loria` and `sgarh` were not opened or modified; no QBPOS 11.0 rule was promoted from 2013 screenshots.

- [ ] **Step 3: Commit the log**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add .superpowers/sdd/2026-11-26-accounting-core/progress.md
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "docs(accounting): record core verification and APK hash"
```
