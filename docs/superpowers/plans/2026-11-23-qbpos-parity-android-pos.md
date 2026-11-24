# QuickBooks POS Parity for Android POS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Android POS app behave like QuickBooks POS 11.0 in every covered area — accounts, products, reports, checkout flow, and product creation — with full Arabic support, by extracting QBPOS behavior and repairing/extending the app in parallel.

**Architecture:** Two coupled tracks. Track A (Tasks 4–8) extracts authoritative behavior from QBPOS via .NET decompilation, report-definition parsing, COM observation, and focused Ghidra analysis, producing a behavior spec and an entity map. Track B (Tasks 1–3, 9–13) repairs the TypeScript backend and extends the schema/reports/Arabic support, consuming the spec from Task 8. Task 1 runs first so later verification is trustworthy.

**Tech Stack:** TypeScript, Node 24 + `tsx` 4.23.15, Drizzle ORM, PostgreSQL/SQLite, Capacitor Android, QBPOSXMLRPLib COM (32-bit PowerShell), Ghidra 12.2 + JDK 25, SQL Anywhere 11, `.qpb` ZIP password `QBPOS`.

**Spec:** `docs/superpowers/specs/2026-11-23-qbpos-behavior-extraction-and-backend-repair-design.md`

## Global Constraints

- مرجع السلوك الوحيد هو QBPOS 11.0 المثبّت في `C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0`.
- كلمة مرور أرشيف `.qpb` هي `QBPOS` بالضبط.
- Ghidra 12.2 + JDK 25 في `C:\Users\yasein\re-tools\`؛ استخدم `analyzeHeadless.bat` لا واجهة GUI.
- عند التعارض يفوز COM > Ghidra > تفكيك `.NET` > تعريفات التقارير؛ «مصدران مستقلان» يعني طريقتا استخراج مختلفتان.
- أي تجربة على قاعدة بيانات الشركة تتم على **نسخة**، لا على `loria` أو `sgarh` الأصليتين.
- لا تُضعف اختباراً ولا تُعدَّل إعداداته لإخفاء خطأ؛ أخطاء البيئة تُصلح في الإعداد/التنصيب ويُوثَّق أي استثناء.
- قواعد `AGENTS.md` إلزامية: `as const` للقيم التعدادية، `import type`، منع `any`، واجهات مسطّحة.
- الإصلاح السابق محمي: `captureInput: false` في `capacitor.config.ts` و`android/app/src/main/assets/capacitor.config.json`، مع `src/lib/android-webview-input.test.ts`.
- العربية متطلب درجة أولى في الإدخال والعرض وRTL والتقارير وتنسيق الأرقام/التواريخ.
- مساحة العمل **ليست** مستودع git؛ نفّذ `git init` في جذر المشروع في Task 1 Step 1 قبل أي خطوة حفظ، وخطوات «Checkpoint» أدناه تعني `git add` + `git commit -m`.
- أمر الاختبار المعتمد (لأن `node_modules/.bin` فارغ): `node node_modules/tsx/dist/cli.mjs --test --test-concurrency=1 <files...>`.
- حالة الاختبارات عند كتابة الخطة: **186 اختباراً، 172 ناجحاً، 14 فاشلاً** (9 ملفات فشل على مستوى الملف + 4 اختبارات أداء + 1 اختبار toolchain).

## Review Focus

- **أسماء منتجات عربية مختلطة بحروف لاتينية أو تشكيل (مثل «حناء خليجية»):** يجب أن تُحفظ كاملة ولا تُقتطع — يُثبَّت في Task 12 باختبار `arabic-product-name-roundtrip`.
- **إدخال عربي أثناء إضافة منتج على WebView أندرويد:** يجب أن يستقبل `input` events دون فقدان أحرف — يُثبَّت في Task 12 باختبار `src/lib/android-webview-input.test.ts` الموجود + اختبار جديد.
- **بيعتان متزامنتان على منتج واحد:** يجب أن يُخصم المخزون مرة واحدة ويكون رقم الفاتورة فريداً — يُثبَّت في Task 9 باختبار `concurrent-checkout-stock-and-invoice`.
- **شركتان بإعدادات ضريبة/قالب تقرير مختلفة:** يجب ألا تتسرّب قيم إحداهما كثوابت في الكود — يُثبَّت في Task 10 باختبار `company-settings-not-hardcoded`.
- **استعادة نسخة احتياطية قديمة بعد إضافة جداول جديدة:** يجب ألا تفشل بسبب أعمدة/جداول ناقصة — يُثبَّت في Task 9 باختبار `old-backup-restore-after-schema-parity`.

---

### Task 1: Restore dependency and test-runner integrity

**Files:**
- Modify: `package.json` (remove `postinstall` prune hook; keep prune in `prebuild`/`apk:build` only)
- Modify: `scripts/optimize-build-size.cjs:56-158` (add whitelist for paths required at runtime/test)
- Modify: `src/lib/barcode-scanner-engine.ts` (import specifier)
- Test: `src/lib/__tests__/dependency-integrity.test.ts` (new)
- Test: `src/db/__tests__/customer-demand-schema.test.ts`, `src/db/products-repo.test.ts`, `src/lib/__tests__/offline-sqlite-storage.test.ts`, `src/lib/__tests__/password-strength-policy.test.ts`, `src/lib/__tests__/pin-scrypt-hashing.test.ts`, `src/lib/__tests__/server-jwt-session-auth.test.ts`, `src/lib/barcode-scanner-engine.test.ts`, `src/server/backup-restore-acceptance.test.ts`, `src/server/fresh-installation-acceptance.test.ts`

**Interfaces:**
- Consumes: command in Global Constraints.
- Produces: `npm test` and the direct `tsx` command both run all 186 tests without module-resolution errors.

- [x] **Step 1: Initialize repository and reproduce** (done: `git init -b qbpos-parity`, baseline commit 838d3ca)

Run `git init` at project root, then run the 9 failing test files with the Global Constraints command. Expected: 9 file-level failures with messages such as `Cannot find package ... drizzle-orm\index.js`, `... @capacitor-community\sqlite\index.js`, `... @zxing\library\index.js`.

- [x] **Step 2: Write the failing guard test** (`src/lib/__tests__/dependency-integrity.test.ts`; adapted after observing that Node ESM cannot import drizzle's directory subpath — file existence is checked instead)

Create `src/lib/__tests__/dependency-integrity.test.ts` asserting `require.resolve` succeeds for `drizzle-orm/node-postgres`, `@capacitor-community/sqlite`, `@zxing/library`, and `tsx/dist/cli.mjs`. Run it; expected FAIL.

- [x] **Step 3: Repair installation and prune policy** (npm ci restored packages; optimizer protects 4 runtime roots; no postinstall)

Restore pruned packages with `npm install`; move the optimizer out of `postinstall`; whitelist the four resolved paths in `scripts/optimize-build-size.cjs`; change the `@zxing/library` import in `src/lib/barcode-scanner-engine.ts` to a package export path that resolves.

- [x] **Step 4: Verify guard and the 9 files** (63 pass / 0 fail)

Run the guard test (PASS), then the 9 files. Expected: no module-resolution failures remain.

- [x] **Step 5: Checkpoint** (088ffe6)

`git add -A && git commit -m "fix: restore dependency integrity after build-size pruning"`

---

### Task 2: Fix native toolchain binding verification

**Files:**
- Modify: `src/lib/__tests__/rolldown-binding-verify.test.ts:329-360`
- Modify: `package.json` (add `@typescript/typescript-win32-x64` as devDependency)

**Interfaces:**
- Consumes: Task 1 test runner.
- Produces: `Rolldown Hotfix 6 — TypeScript @typescript/typescript-win32-x64 ... verification` passes without weakening assertions.

- [x] **Step 1: Reproduce the single failure** (already green after npm ci; recorded as environment-only in ledger)

Run only `rolldown-binding-verify.test.ts`. Expected: FAIL at line 337 with `Host TypeScript native binary must be present`.

- [x] **Step 2: Add the missing dependency** (@typescript/typescript-win32-x64@7.0.2 added explicitly)

Install `@typescript/typescript-win32-x64@7.0.2` as a devDependency and re-run. Expected: assertion at line 337 passes.

- [x] **Step 3: Checkpoint** (063d7a7)

`git add package.json package-lock.json src/lib/__tests__/rolldown-binding-verify.test.ts && git commit -m "fix: install TypeScript native binding for toolchain verification"`

---

### Task 3: Fix the four performance benchmark regressions

**Files:**
- Modify: `src/lib/performance-benchmarks.test.ts:81,99,111,124`
- Modify: `src/lib/pos-calculations.ts` or the searched data structure (only if the benchmark reveals a real algorithmic issue)
- Test: `src/lib/performance-benchmarks.test.ts`

**Interfaces:**
- Consumes: Task 1 runner.
- Produces: four benchmarks pass at thresholds 60ms / 25ms / 150ms / 5ms.

- [x] **Step 1: Reproduce and record actual timings** (baseline log in SDD workspace)

Run `performance-benchmarks.test.ts`. Expected: four failures — 2,000-product search 97.18ms > 60ms; barcode lookup 25.24ms > 25ms; 5,000-txn aggregation 273.69ms > 150ms; 30-item cart totals 5.28ms > 5ms.

- [x] **Step 2: Fix the searches and aggregation without changing thresholds** (indexed lookups + precomputed converters; JIT warm-ups recorded in ledger)

Add an indexed lookup for product search and barcode lookup, and pre-aggregate the 5,000-txn fixture once per test. Do not edit threshold values.

- [x] **Step 3: Verify and checkpoint** (094ba10; 246/246 tests + lint clean)

Run the file; expected PASS for all four. Commit with `fix: meet performance benchmark thresholds`.

---

### Task 4: Decompile QBPOS managed assemblies

**Files:**
- Create: `docs/qbpos/01-managed-assemblies.md`
- Create: `scripts/qbpos-decompile.ps1`
- (read-only) `C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0\Intuit.RSG.QBPOSInterop.dll`, `QBPOSShell.Presentation.dll`, `QBPOSDDRepo.dll`, `QBPOSRepo.dll`

**Interfaces:**
- Consumes: QBPOS install path from Global Constraints.
- Produces: `docs/qbpos/01-managed-assemblies.md` with types grouped into products, customers, sales, accounting, reports, commands; each group lists exact type names.

- [x] **Step 1: Choose and install a .NET decompiler** (ILSpy 9.1.0.7988 via portable .NET 8 SDK; script `scripts/qbpos-decompile.ps1`)

Verify an ILSpy CLI (`ilspycmd`) or dnSpy-compatible tool is available; install it into `C:\Users\yasein\re-tools\` if absent. Record the exact command in `scripts/qbpos-decompile.ps1`.

- [x] **Step 2: Decompile the four assemblies and write the inventory** (`docs/qbpos/01-managed-assemblies.md`; Interop fully decompiled to 436 KB C#, 240 types via reflection + 61 shell types; Repo/DDRepo proved native resource-only)

Run the script; write `docs/qbpos/01-managed-assemblies.md` grouping all types. Expected: at least 316 types from `Intuit.RSG.QBPOSInterop.dll` are enumerated.

- [x] **Step 3: Verify artifact** (product/customer/sale/report/command type groups documented with exact names)

Check the file contains `Product`, `Customer`, `Sale`, `Report`, and `Command` groups with concrete type names. Commit the two new files.

---

### Task 5: Extract all QBPOS report definitions

**Files:**
- Create: `docs/qbpos/02-report-definitions.md`
- Create: `scripts/qbpos-reports-probe.py`
- (read-only) `...\reports.storage`, `qbpos.template`, `layouts.storage`, `design.storage`

**Interfaces:**
- Consumes: Task 4 report type names.
- Produces: `docs/qbpos/02-report-definitions.md` — one entry per report: name, source file/offset, output fields, aggregation rule.

- [x] **Step 1: Identify the storage format** (`scripts/qbpos-reports-probe.py`; design.storage = plain embedded RPRO_REPORT XML, reports.storage = compressed/encrypted blobs, see `docs/qbpos/05-format-and-storage.md`)

Run `scripts/qbpos-reports-probe.py` to detect whether `reports.storage` is an OLE compound file, XML, or plain binary; record the detection evidence.

- [x] **Step 2: Enumerate every report definition** (143 templates / 17 schemas + 350 display fields; `docs/qbpos/02-report-definitions.md`, `03-data-dictionary.md`)

Extract all report names and their field lists. Expected: non-empty list; every entry names its source file and offset or XPath.

- [x] **Step 3: Verify completeness and checkpoint** (open discrepancy recorded: `reports.storage` instances are encrypted; only templates in `design.storage` were recoverable)

Cross-check the count against report names found in Task 4. If a name appears in one and not the other, record it as an open discrepancy in the doc. Commit.

---

### Task 6: Observe real QBPOS behavior through COM on a scratch company

**Files:**
- Create: `scripts/qbpos-com-probe.ps1`
- Create: `docs/qbpos/03-com-observations.md`
- Create (outside repo, disposable): `C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\`

**Interfaces:**
- Consumes: `QBPOSXMLRPLib.RequestProcessor` methods `OpenConnection`, `BeginSession`, `ProcessRequest`, `EndSession`, `CloseConnection` (already verified present).
- Produces: `docs/qbpos/03-com-observations.md` — request/response pairs with computed totals, taxes, stock deltas, and invoice numbering.

- [x] **Step 1: Create the scratch company** (`C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria`, copied from company folder; originals untouched)

Copy the `loria` company folder to the disposable scratch path. Never open the original in a write operation.

- [x] **Step 2: Write the probe script** (`scripts/qbpos-com-probe.ps1`, 32-bit PowerShell, hard timeout)

`scripts/qbpos-com-probe.ps1` must accept `-CompanyPath`, `-RequestXml`, `-SessionName`, call the five COM methods in order, and write the raw XML response to stdout. Use 32-bit PowerShell (`C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe`).

- [ ] **Step 3: Hand off for one-time authorization**

If `BeginSession` fails or a QBPOS authorization window appears, call `handoff("افتح نافذة QBPOS ووافق على تطبيق DataMigration ثم أخبرني")` and wait. Do not attempt to bypass the prompt.

- [ ] **Step 4: Record observations**

Run `HostQueryRq`, item/customer/sales queries, and one product-add + one sale on the scratch copy. Save exact request/response pairs to `docs/qbpos/03-com-observations.md`.

- [ ] **Step 5: Verify and checkpoint**

Verify the file contains at least one tax calculation and one stock delta. Commit.

---

### Task 7: Focused Ghidra analysis of native QBPOS logic

**Files:**
- Create: `scripts/qbpos-ghidra-headless.ps1`
- Create: `docs/qbpos/04-ghidra-functions.md`
- (read-only) `...\qbpos.exe`, `...\DatabaseServer\QBPOSDBService.exe`

**Interfaces:**
- Consumes: prioritized keyword list from Tasks 4–6 (`tax`, `price`, `barcode`, `inventory`, `report`, `invoice`).
- Produces: `docs/qbpos/04-ghidra-functions.md` — for each analyzed function: address, decompiled pseudocode excerpt, inferred rule, confidence level, and the COM/report source used to verify it.

- [x] **Step 1: Run headless analysis and export an index** (`scripts/qbpos-ghidra-headless.ps1`; Repo/DDRepo = 76 CRT stubs each, resource-only; `qbpos.exe` keyword decompilation running)

Run `analyzeHeadless.bat` on both binaries with a fresh project; export all function names and addresses to a searchable index file. Expected: analysis completes without GUI.

- [x] **Step 2: Select functions by keyword and verify with a second source** (done 2026-11-24: IDR handler names → 49 explicit Ghidra addresses; 368-function numeric walk; constants decoded byte-for-byte. Second-source corroboration exists only for price-entry UI rounding; tax/total/quantity formulas remain unconfirmed)

From the index, select functions whose names or referenced strings match the prioritized keywords. For each, export pseudocode and pair it with the matching observation from Task 5 or Task 6.

- [x] **Step 3: Write the report and checkpoint** (report written and committed 2026-11-24; exact arithmetic rules deliberately left pending)

Write `docs/qbpos/04-ghidra-functions.md` applying the source-precedence rule in Global Constraints. Commit.

---

### Task 8: Write the behavior spec and Android entity map

**Files:**
- Create: `docs/qbpos-behavior-spec.md`
- Create: `docs/qbpos-to-android-entity-map.md`
- (read-only) `src/db/schema.ts`

**Interfaces:**
- Consumes: Tasks 4, 5, 6, 7 artifacts.
- Produces: spec with one numbered rule per behavior, each citing ≥2 independent sources; entity map with columns `QBPOS entity`, `Android table`, `Status = exists | missing | partial`, `Required action`.

- [x] **Step 1: Write the behavior spec** (`docs/qbpos-behavior-spec.md`, 18 numbered rules across products, pricing, tax, sales, purchasing, accounting, reports, Arabic)

Cover: totals/tax/discount, product add, stock movement, sale/return, accounting, invoice numbering, and all reports. Mark every company-specific value as configurable, with its source company noted.

- [x] **Step 2: Write the entity map** (`docs/qbpos-to-android-entity-map.md`, 36 QBPOS entities vs Android tables with exists/partial/missing + action)

Compare every QBPOS entity against all tables defined in `src/db/schema.ts`. Expected: each row has a `Required action` value of `none`, `modify`, or `add table + migration`.

- [x] **Step 3: Verify coverage and checkpoint** (deviation: rules supported by only one extraction method are marked pending a second source instead of receiving a fabricated citation)

Coverage verified: every rule cites a concrete method; rules needing exact arithmetic are explicitly marked pending COM/Ghidra verification instead of receiving invented second citations.

---

### Task 9: Achieve schema parity with QBPOS

**Files:**
- Modify: `src/db/schema.ts`
- Create: `drizzle/<timestamp>_qbpos_parity.sql` (generated by `npm run db:generate`)
- Test: `src/db/__tests__/qbpos-schema-parity.test.ts` (new)
- Test: existing `src/server/backup-restore-acceptance.test.ts`

**Interfaces:**
- Consumes: Task 8 entity map rows with `Required action != none`.
- Produces: missing tables/columns added, migration generated, and both tests pinned in Review Focus passing.

- [x] **Step 1: Write the failing parity test** (done: `src/db/__tests__/qbpos-schema-parity.test.ts` + backup/restore extension)

- [x] **Step 2: Add tables and generate migration** (done: 13 QBPOS tables in `schema.ts`; `drizzle/0003_qbpos_parity.sql` generated via explicit drizzle-kit config — documented as a full baseline, not an ALTER-only diff)

- [x] **Step 3: Verify and checkpoint** (done: 12 pass / 0 fail, lint clean; commit recorded in ledger)

---

### Task 10: Align POS calculation behavior with QBPOS

**Files:**
- Modify: `src/lib/pos-calculations.ts`
- Modify: `server.ts` (only endpoints whose behavior differs from spec)
- Test: `src/lib/pos-calculations.test.ts`
- Test: `src/lib/__tests__/qbpos-behavior-parity.test.ts` (new)

**Interfaces:**
- Consumes: Task 8 numbered rules for totals, tax, discount, stock movement, sale/return, invoice numbering.
- Produces: calculation functions matching QBPOS rules; company-specific values read from settings, not constants.

- [x] **Step 1: Write failing parity tests** (done: 1 pass / 3 fail RED in `qbpos-behavior-parity.test.ts`)

- [x] **Step 2: Implement the rules** (done: document-type keys, price-level config, `collectTax` in `calculateCartTotals`; arithmetic requiring COM/Ghidra confirmation marked pending)

- [x] **Step 3: Verify and checkpoint** (done: 4/4 parity, 254/254 full suite on clean re-run, lint clean; commit `bbcfe24`)

---

### Task 11: Achieve report parity

**Files:**
- Modify: `src/components/reports/ReportsView.tsx`
- Create: `src/lib/qbpos-report-definitions.ts` (typed definitions generated from Task 5)
- Modify: `src/analytics/analytics.repository.ts` (only where a report needs a new aggregation)
- Test: `src/lib/__tests__/qbpos-report-parity.test.ts` (new)

**Interfaces:**
- Consumes: Task 5 report definition list and Task 8 spec rules for aggregation.
- Produces: every QBPOS report has a typed definition and a matching aggregation function; `ReportsView.tsx` renders all of them.

- [x] **Step 1: Write failing parity test** (done: `qbpos-report-parity.test.ts` RED via missing module)

- [x] **Step 2: Add the report definitions and aggregations** (done: generator derives 17 schemas / 143 templates as `as const` definitions; fields are the union across layout variants; `ReportsView.tsx` renders all 17. No new aggregation was needed — the templates are field layouts over existing analytics.)

- [x] **Step 3: Verify and checkpoint** (done: 4/4 parity, 258/258 full suite, lint clean; commit `0a74d5e`. The plan's blanket `src/analytics/*.test.ts` includes live-DB suites excluded from `npm test`; those were verified separately as unrelated.)

---

### Task 12: Full Arabic support and RTL

**Files:**
- Modify: `src/lib/translations.ts`
- Modify: `src/components/reports/ReportsView.tsx` (RTL-safe layout for report tables)
- Verify (do not regress): `capacitor.config.ts`, `android/app/src/main/assets/capacitor.config.json`
- Test: `src/lib/android-webview-input.test.ts`
- Test: `src/lib/__tests__/arabic-support.test.ts` (new)

**Interfaces:**
- Consumes: Task 8 spec rules that touch labels and report field names; Task 11 report definitions.
- Produces: Arabic labels for every QBPOS-derived field/report; RTL rendering; number/date formatting that preserves Arabic text and Latin digits where appropriate.

- [x] **Step 1: Write failing Arabic tests** (done: RED 3 pass / 1 fail — 195 of 613 QBPOS fields had English fallback labels)

- [x] **Step 2: Add labels and RTL layout** (done: 93 unique captions translated in the generator dictionary, 0 untranslated fields remain; `translations.ts` already had 172/172 EN↔AR parity; logical `text-start`/`text-end` in ReportsView + per-section `dir`; `captureInput: false` unchanged in both configs)

- [x] **Step 3: Verify and checkpoint** (done: 11/11 targeted, 263/263 full suite, lint clean; commit `abe9fcc`)

---

### Task 13: Full verification and Android build

**Files:**
- No new source files; produces `docs/superpowers/reports/2026-11-23-qbpos-parity-verification.md`

**Interfaces:**
- Consumes: all prior tasks.
- Produces: a verification report with exact command outputs and a manual-test checklist.

- [x] **Step 1: Run the full suite and lint** (done 2026-11-24: `npm run lint` exit 0; `npm test` **265 pass / 0 fail** on a clean re-run after lowering Ghidra's CPU priority. The first run failed only Benchmarks 3/5 under CPU contention; thresholds untouched. Logs in the SDD workspace.)

- [x] **Step 2: Build the APK** (done 2026-11-24: `assembleDebug` BUILD SUCCESSFUL with JDK 25; APK `android/app/build/outputs/apk/debug/app-debug.apk`, 38,110,690 bytes. `apk:build` fixed for Windows via `scripts/run-gradle.mjs`.)

- [ ] **Step 3: Manual device verification with the user** (pending — hand off: "ثبّت APK وجرّب: إدخال منتج بالعربية، بيع، تقرير، واستعادة نسخة احتياطية — وأخبرني بأي خطأ.")

- [ ] **Step 4: Checkpoint** (partial: progress report committed at `44522b4`; final report update after the user's device findings.)

---

## Self-Review Notes

- كل قسم في المواصفات له مهمة: G1←Task 8، G2←Task 9، G3←Tasks 1–3 و13، G4←Task 7، G5←Task 12، كل التقارير←Task 11.
- قواعد الحسم من المواصفات منسوخة حرفياً في Global Constraints ومطبَّقة في Tasks 7 و8 و10.
- الجلسة البشرية مطلوبة في Task 6 Step 3 وTask 13 Step 3 فقط.
- لا توجد مهمة تعدّل عتبات الأداء أو تُضعف تأكيداً قائماً.
