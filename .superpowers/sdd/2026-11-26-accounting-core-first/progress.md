# SDD ledger — plan: docs/superpowers/plans/2026-11-26-accounting-core-first.md

Spec (binding authority): `docs/superpowers/specs/2026-11-26-accounting-core-first-design.md`
Branch: `qbpos-parity` — local commits only, no push, no PR.
Initial HEAD (BASE for Task 1): `7960e12`

## Todos

- [x] Task 1 — Ledger contracts, exact enums and movement validation
- [x] Task 2 — Balances, double-entry lines and sufficient-funds guard
- [x] Task 3 — Idempotent adapters for sales and goods receipts
- [x] Task 4 — USD performance, capital and exchange-difference reports
- [x] Task 5 — Company-scoped persistence and CashLedgerContext
- [x] Task 6 — Navigation shell and idempotent sale/receipt sync
- [x] Task 7 — Daily cash-safe operations UI
- [x] Task 8 — Deferred daily expenses with two dates
- [x] Task 9 — Arabic statements in ReportsView
- [x] Task 10 — Full verification and documentation (complete: final checks, APK build and documentation recorded below)
- [ ] Final whole-branch review
- [ ] finishing-a-development-branch

## Pre-flight conflict scan

Bash is unavailable in this harness; the SDD scripts were reproduced with PowerShell. Scan performed by reading the full plan and spec before Task 1.

| Tasks | Producer → consumer | Finding / ruling |
|---|---|---|
| 1 ↔ 2 | T1: `CashMovement`, `LEDGER_ACCOUNTS`, `CASH_LEDGER_ERRORS`, fixtures → T2: balances, journal, guard | Clean. Names and signatures match. |
| 2 ↔ 3 | T2: `computeAccountBalances` → T3: bank-transfer balance test | Clean. |
| 3 ↔ 4 | T3: `movementUsdAmount`, kinds → T4: report builders | Clean; T4 tests use only kinds defined in T1. |
| 4 ↔ 8 | T4 establishes `EXPENSE_ACCRUAL` classification in prose; T8 pins it with tests | Clean — anticipatory prose, not duplicate implementation. |
| 5 ↔ 6 | T5: `CashLedgerProvider` → T6: app wiring | Clean. |
| 6 ↔ 7 | T6 creates minimal `CashSafeView.tsx` → T7 extends it | Clean. |
| 7 ↔ 8 | T7 creates UI → T8 adds expense form | Clean. |
| 8 ↔ 9 | T8 extends report builders → T9 consumes scalar fields | Clean. |

Per-task self-consistency:

| Task | Check | Finding / ruling |
|---|---|---|
| 1 | creates fixture file, lib and test; tests use its own constants | Clean. |
| 2 | Files list omits `cash-ledger-fixtures.ts`, but prose adds `emptyBalances()` there and the commit includes it | Ruling: the fixture file is part of Task 2's deliverable; brief text governs. |
| 3 | `ReceiptInput` defined in T1, consumed here | Clean. |
| 4 | signatures pinned; `closingRate` optional on `buildPerformanceReport` | Clean. |
| 5 | normalizer test uses raw objects | Clean. |
| 6 | nav grid corrected to `grid-cols-10` | Clean. |
| 7 | attachment validator is pure | Clean. |
| 8 | Files list corrected to reports + tests + UI | Clean. |
| 9 | UI-only task, verified by lint/test/manual | Clean; no new test required. |
| 10 | verification + progress log | Clean. |

Global-constraint conflicts:

- Constraint text says new tests live only in `cash-ledger*.test.ts`, but the plan explicitly names `cash-navigation.test.ts` (Task 6) and `ledger-attachment.test.ts` (Task 7). Ruling: the constraint means *no pre-existing test file is modified*; the explicitly named new files are authorised by the plan. Spec §Constraints forbids modifying existing tests, not creating new ones.
- No bash in harness: `sdd-workspace`, `task-brief` and `review-package` behaviour reproduced with PowerShell; exact output paths preserved under `.superpowers/sdd/2026-11-26-accounting-core-first/`.
- Model selection from the skill cannot be applied: the harness forbids setting `model` unless the user explicitly requests one. Subagents inherit the session default; recorded here as a deviation forced by the tool contract.

## Completions

- Task 1: complete (commits 7960e12..c3d1962, review clean)
- Task 1: minor (deferred): `cash-ledger.ts` normalizer invents `SDG`/`MANUAL` defaults for missing persisted metadata; final review to triage.
- Task 1: minor (deferred): `normalizeCashLedgerState` and `isBankTransferKind` lack committed focused tests; Task 5 depends on the normalizer — final review to triage.
- Task 1 ⚠️ resolved by controller: branch `qbpos-parity`, clean tree, no push/PR verified with git; lint exit 0 and `npm test` 314/314 re-run by controller; TDD RED/GREEN output present in report; APK build belongs to Task 10, not Task 1.
- Task 1 BASE for Task 2: `c3d1962`
- Task 2: complete (commits c3d1962..1bcf160, review clean)
- Task 2: minor (deferred): `assertSufficientBalance` tested only on the overdrawn path — sufficient/equal boundary unasserted; final review to triage.
- Task 2: minor (deferred): journal test omits `account`/`memoAr`/`memoEn`/debit-side assertions; final review to triage.
- Task 2: minor (deferred): six-account zero initialization duplicated between production and fixture; final review to triage.
- Task 2 ⚠️ resolved by controller: branch `qbpos-parity`, clean tree, no push/PR verified with git; lint exit 0 and `npm test` 318/318 re-run by controller; TDD RED/GREEN in report; `.data` files dirtied by controller's test run were restored.
- Task 2 BASE for Task 3: `1bcf160`
- Task 3: plan-text contradiction found before commit — binding test 1 calls `buildSaleMovement` with `paymentMethod: 'bank_transfer'` and no proof fields, while Task 3 Step 3 + spec require `SALE_BANK_TRANSFER` to validate reference + attachment through `createCashMovement`. **Ruling (spec is binding authority):** add `transferReference: 'OP-1'` and `transferReceiptImage: 'data:image/png;base64,AAAA'` to that single bank-transfer case only; keep its `toAccount === BANK` assertion and the other four tests verbatim; never weaken validation, downgrade the kind, or bypass `createCashMovement`.
- Task 3: carried forward — adapters must pass placeholder `companyId: ''` / `createdBy: 'system'` because the binding `Pick<Transaction, ...>` signature omits those fields; Task 6 must override them with the active company and user at sync time.
- Task 3: complete — commit `41a66c1`, focused 13/13, lint exit 0, controller full suite 323/323 twice.
- Task 3: performance flake investigated with systematic-debugging — implementer's single full run failed Benchmark 3 at 168.48ms vs 150ms; controller got 3/3 focused passes and 2/2 full-suite passes; `performance-benchmarks.test.ts:6-17` imports `pos-calculations.ts`, not `cash-ledger.ts`; threshold and pre-existing test untouched. Ruling: transient wall-clock contention, documented only; final verification must be re-run, never "fixed" by editing a threshold or test.
- Task 3 BASE for Task 4: `41a66c1`
- Task 3: review Approved; minors (deferred): hardcoded `'SDG'` fallback at adapter boundary; `unitCost ?? NaN` aborts a batch instead of skipping; Arabic description embeds raw payment-method token; mandated tests lack kind/provenance/attachment/dedup assertions; `SALE_MOVEMENT_CONFIG` lookup not compile-time exhaustive. Final review to triage.
- Task 3 ⚠️ resolved by controller: TDD RED/GREEN output present in report; branch/clean tree/no push verified with git; Arabic source read directly (UTF-8) to confirm glyphs, with raw English payment token noted as a deferred minor above.
- Task 4: review found an Important sign defect → entered fix loop. **Controller ruling (spec decision #4 is binding):** `fxDifferenceUsd` is a signed revaluation gain/loss of the net SDG monetary position = USD value at `closingRate` minus USD value at each movement's stored rate. On depreciation 400→500, a 100000 SDG cash inflow gives −50 USD, so `netProfitUsd = operatingProfitUsd + fxDifferenceUsd = 200`, not 300. Monetary accounts: `SAFE`, `BANK`, `CUSTOMER`, `SUPPLIER`; non-monetary: `INVENTORY`, `OWNER_EQUITY`. Signed SDG amount: `+amount` when a monetary account is the destination, `−amount` when it is the source, `0` when both/neither side is monetary. Historical sale margin stays at the stored rate. Tasks 8–9 must consume this signed convention. Pin it with a focused test in the already-new report test file.
- Task 4: minors (deferred): lexicographic ISO date-window comparison (UTC-`Z` invariant undocumented); `closingBalance` is period net flow (Task 9 must label it accordingly); invalid `closingRate` silently yields 0 for FX and the today-rate SDG view (Task 9 must surface a warning).
- Task 4 fix round 1: commit `5701121`, focused 7/7 (RED `50 !== -50` → GREEN), lint 0, full suite 330/330. Fixer correctly flagged that the controller's "both monetary → 0" clause contradicted the binding sale test (`CUSTOMER → SAFE`). **Correction to the earlier ruling:** `CUSTOMER` is a clearing counterparty, not a real receivable; destination precedence is confirmed for `CUSTOMER → SAFE/BANK`, so the sale yields the pinned −50.
- Task 4 fix round 2 ruling (`[DERIVED]` arithmetic from spec decision #4, not a QBPOS rule upgrade): FX direction is pinned by `kind`, not by account pair, because internal transfers and supplier payments/settlements change cash and liability equally and must produce no FX line, while liability-creating movements carry the opposite sign. Exhaustive map: `OPENING_BALANCE`/`SALE_*` = +1; `BANK_TO_SAFE`/`SAFE_TO_BANK`/`SUPPLIER_PAYMENT`/`EXPENSE_SETTLEMENT` = 0; `OWNER_WITHDRAWAL`/`GOODS_RECEIPT`/`EXPENSE_ACCRUAL` = −1. Sale at 400→500 remains −50; Task 8's accrual/settlement tests pass without a closing rate.
- Task 4: complete after two fix rounds (1c805ed → 5701121 → c19b5f7); scoped re-review Approved; controller re-ran lint (exit 0) and full suite (333/333) on `qbpos-parity` with clean tree and no push/PR.
- Task 4 ⚠️ resolved by controller: TDD RED/GREEN output in all three reports; branch/clean/no push verified with git; UI labelling of `closingBalance` and today-rate view carried to Task 9; invalid-`closingRate` warning carried to Task 9 / final review.
- Task 4 BASE for Task 5: `c19b5f7`
- Task 5: review found three Important issues → entered fix loop. **Controller ruling:** consume runtime `currentCompanyId` through a local narrowed type (brief forbids editing `POSContext.tsx`), with a `comp-unscoped` sentinel when absent; set `mirrorGlobalProdKey: false`; use exact Arabic error `يجب استخدام دفتر النقد داخل مزوّد الدفتر فقط`; correct report inaccuracies; defer the scope-isolation coverage-gap minor.
- Task 5: complete after one fix round (6b2a3b8 → d4c12f6); scoped re-review Approved; controller re-ran lint (exit 0) and full suite (334/334) with clean tree on `qbpos-parity`, no push/PR.
- Task 5: minor (deferred): no React runtime harness verifies scoped hydration/switch isolation; PRACTICE constant key and production runtime id were verified by re-review, not DOM tests. Final review to triage.
- Task 5 BASE for Task 6: `d4c12f6`
- Task 6 controller finding (pre-review): `currentCompanyId` is **not** a member of `POSContextType` nor of the runtime `posContextValue` object (`POSContext.tsx:1723-1870`); line 1287 that a previous reviewer cited is an argument to `useCurrenciesAndSettingsDomain`, not the context value. Therefore Task 5's narrowed type and Task 6's sync both fall back to `comp-unscoped`, which breaks mandatory company scoping. Needs a real fix: expose the internal id through `POSContextType` + `posContextValue` and remove both narrowed-type fallbacks.
- Task 6 controller finding (pre-review): `receiptExchangeRate()` uses live `exchangeRates`, not the receipt-day rate from `exchangeRateHistory`; plan explicitly requires the caller to supply the receipt-day rate and the spec forbids fallback rates. Needs verdict on dated-history lookup vs skipping unrated receipts.
- Task 6: review confirmed both findings. **Controller ruling** in `task-6-review-findings.md`: expose `currentCompanyId` from `POSContextType`/`posContextValue` (authorised four-line scope expansion), delete both narrowed `PosScope` types, reconstruct receipt-day rate from `exchangeRateHistory` by walking back from current rate, and add five pure-function tests. Entered fix loop; no move to Task 7 before re-review.
- Task 6 fix: `8b9029e → b13935d`; focused RED (missing exports) → GREEN 6/6, lint 0, full suite 340/340. Scoped re-review Approved.
- Task 6: complete after one fix round; controller re-ran lint (exit 0) and full suite (340/340) on `qbpos-parity`, clean tree, no push/PR.
- Task 6 minors (deferred): `settings.currency` assumed as rate-map base although map is SDG-based; sync runs only on cash-tab mount. Manual UI check deferred to Task 10.
- Task 6 BASE for Task 7: `b13935d`
- Task 7: submitted `b0e3754` (feat(ledger): add Arabic cash-safe operations); focused 2/2, lint 0, full suite 342/342; task-scoped review Approved. Controller re-ran lint (exit 0) and full suite (342/342), clean tree, no push/PR.
- Task 7 minors (deferred to final review): rejected attachment file leaves stale value in hidden input so reselecting the same file won't fire `onChange`; no automated coverage of validate-before-`readAsDataURL` UI ordering (manual check blocked).
- Task 7 / pre-existing core carry-forward (not Task 7 findings): `isBankTransferKind` includes owner withdrawals and supplier payments; `computeAccountBalances`/`assertSufficientBalance` sum and compare raw amounts across currencies (UI labels the strip honestly and shows per-movement USD separately).
- Task 7 BASE for Task 8: `b0e3754`
- Task 8: submitted `8524c4f` (feat(ledger): accrue daily expenses with separate settlement date); focused 12/12, lint 0, full suite 344/344; task-scoped review Approved. Controller re-ran lint (exit 0) and full suite (344/344), clean tree, no push/PR.
- Task 8 minor (deferred): `unsettledExpenses` memo depends only on `movements`, so crossing a `settledAt` boundary during an open session leaves stale listing until a movement-driven recompute.
- Task 8 brief-level concern carried to final review (not a Task 8 finding): binding accrual pair `SUPPLIER → SAFE` is unconventional for an expense but was pinned by the approved brief and copied consistently into the UI.
- Task 8 BASE for Task 9: `8524c4f`
- Task 9: submitted `4bf83d9` (feat(reports): add Arabic cash, USD performance and capital statements); lint 0, full suite 344/344. Review found one Important issue: SDG-valued rows are labelled with the switchable `settings.currency`; fixed in `0b0e587` (fix(reports): label SDG statements and net profit clearly) and scoped re-review Approved. Controller re-ran lint (exit 0) and full suite (344/344), clean tree, no push/PR.
- Task 9 minors/carry-forward: manual UI check deferred to Task 10; no date-range picker (section covers all recorded movements, labelled as such); no new automated test because the approved brief had none.
- Task 9 BASE for Task 10: `0b0e587`
- Whole-branch review started 2026-11-26 over 14 commits `7960e12..0b0e587` before Task 10 build/documentation.
- Whole-branch review: one Important integration gap — `useLedgerSync()` called only in tab-gated `CashSafeView`, so reports can show empty/stale after a checkout sale. Controller ruling in `whole-branch-review-findings.md`: move the call to always-mounted `POSAppInner` in `App.tsx`. All other deferred items accepted or tracked after launch. Fix loop entered; no Task 10 build until re-review passes.
- Whole-branch fix: `0b0e587 → ff90d99` (fix(ledger): sync movements for all tabs); lint 0, full suite 344/344; scoped re-review Approved. Whole branch Ready for Task 10 verification.

## Task 10 — التحقق النهائي / Final verification and documentation

**All 10 tasks are complete.** Verification ran on branch `qbpos-parity` at the final feature HEAD `ff90d99`, clean tree, local commits only (no push, no PR). This progress-log commit follows that HEAD.

### Commands and results

| Command | Result |
|---|---|
| `npm run lint` (`tsc --noEmit`) | exit **0**, no diagnostics |
| `npm test` (full suite, run once) | exit **0** — tests **344**, suites **10**, pass **344**, fail **0**, cancelled **0**, skipped **0**, todo **0**, duration_ms **170227.5921** |
| `$env:JAVA_HOME='C:\Users\yasein\AppData\Local\Temp\opencode\jdk25-extract\jdk-25.0.5.1+2'; npm run apk:build` | exit **0** — `BUILD SUCCESSFUL in 4m 1s`, 216 actionable tasks (27 executed, 189 up-to-date) |

- The 344 tests cover the 310 baseline tests plus the new `cash-ledger*` tests.
- Benchmark 3 (30-day revenue trend, 5000 transactions) passed at 320.8512ms with no re-run; no threshold, test or `pos-calculations.ts` edit was made.
- Tests dirtied `.data/exchange-rates.json`, `.data/platform-onboarding-state.json`, `.data/products.json` and `.data/store-state.json`; all four tracked files were restored with `git checkout --` before staging. Tree clean apart from this documentation file.

### APK artifact

- Path (relative): `android/app/build/outputs/apk/debug/app-debug.apk`
- Path (absolute): `C:\Users\yasein\Downloads\ANDROID-POS-01-main (2)\ANDROID-POS-01-main\android\app\build\outputs\apk\debug\app-debug.apk`
- Byte size (`Get-Item.Length`): **38987499**
- SHA-256 (`Get-FileHash -Algorithm SHA256`): **`4DD20E9DCD046C83588D7E9D411323DD305B499FEA9913F0F0445F64BFD7101C`**

### Final triage — `whole-branch-review-findings.md`

- One **Important** integration gap: `useLedgerSync()` was tab-gated in `CashSafeView`, so reports could show empty/stale after a checkout sale. Fixed in `ff90d99` (`fix(ledger): sync movements for all tabs`) by calling the hook unconditionally in the always-mounted `POSAppInner` in `src/App.tsx` and removing it from `CashSafeView`; scoped re-review Approved, lint exit 0 and full suite 344/344 re-run by controller.
- All other deferred items were accepted or tracked after launch: T1 normalizer defaults; T2 guard-test shape and fixture duplication; T3 cosmetic fallbacks and raw Arabic payment token; T4 date-window/label/rate-guard resolutions; T5 no React runtime harness; T6 rate-map base assumption; T7 proof-kind scope, raw cross-currency balances, stale hidden-file input and no UI-ordering test; T8 unsettled-expenses memo staleness and brief-pinned `SUPPLIER → SAFE` accrual pair; T9 all-period reporting with no date picker or new test; manual movements omit `branchId`. No new Critical or Important findings.

### Acceptance limits — still pending, not passed checks

- Acceptance on a scratch company/device is still pending; no device session was available in this environment.
- `loria` and `sgarh` were not opened or modified.
- No QBPOS 11.0 rule was promoted from 2013 screenshots.
- Manual UI checks remain pending: cash-flow operations, reports after a checkout sale in the same session (without visiting the cash tab) and bank proof handling.

### Post-verification policy fix and APK refresh (2026-11-26)

- The agreed `sdgPriceAdjustmentPolicy = 'proportional'` default was missing from the 10-task decomposition; it was added in a separate one-task plan and committed as `fbcc9e9` (`fix(settings): default SDG repricing to proportional`) with a new regression test. Fresh companies now start proportional; saved company settings still override the default. No repricing function, existing test, threshold or UI was changed.
- Controller verification on final code: `npm run lint` exit 0, full `npm test` 345/345, clean tree, branch `qbpos-parity`, no push/PR.
- APK rebuilt after that fix with the required JDK: `BUILD SUCCESSFUL in 49s`; byte size **38987506**; SHA-256 **`082E0A6DFE51BEAB8C86D3B5A8A62E44B202F035CA663A12A6086C91F4962B94`**. This supersedes the earlier hash `4DD20E9D...` recorded above, which belonged to the pre-fix build.

