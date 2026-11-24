# QBPOS parity — saved progress (2026-11-23)

Status at the user-requested stop point. Work is on branch `qbpos-parity`; no push/PR.

## Complete and committed

| Task | Commit | Verification |
|---|---|---|
| 1 — dependency integrity | `088ffe6` | guard 3/3, repaired files 60/60 |
| 2 — native binding | `063d7a7` | 7/7 |
| 3 — benchmark regressions | `094ba10` | 6/6, full suite 246/246, lint clean |
| 4 — managed assemblies | (in `26daf4a` group) | 240 Interop + 61 Shell types, 436 KB C# |
| 5 — report definitions | (in `26daf4a` group) | 143 templates / 17 schemas / 350 display fields |
| 8 — spec + entity map | committed with docs | 18 rules, 36 entity mappings |
| 9 — schema parity | recorded in ledger | 12 pass / 0 fail, lint clean |
| 10 — calculation parity | `bbcfe24` | 4/4 parity, full suite 254/254 |
| 11 — report parity | `0a74d5e` | 4/4 parity, full suite 258/258, lint clean |
| 12 — Arabic / RTL | `abe9fcc` | 11/11 targeted, full suite 263/263, lint clean |

Committed in this final save: `docs/superpowers/plans/2026-11-23-qbpos-parity-android-pos.md`
(plan checkboxes synced for Tasks 9–12) and this report.

## Verification evidence (latest)

- `npm run lint` → exit 0, no TypeScript errors (latest run 2026-11-24).
- `npm test` → **265 pass / 0 fail**, 10 suites (clean re-run 2026-11-24,
  after the two new build-script tests were added). An earlier run the same day
  failed only Benchmarks 3/5 under CPU contention from Ghidra (245ms vs 150ms,
  354ms vs 250ms); no threshold or assertion was changed, and lowering the
  Ghidra process priority produced a clean pass.
- Targeted Arabic + report + WebView input guards → 11 pass / 0 fail.
- `captureInput` remains false in `capacitor.config.ts` and
  `android/app/src/main/assets/capacitor.config.json`.

## Deliberate deviations recorded during extraction

- `docs/qbpos/raw/report-template-index.json` templates are recoverable; the
  `reports.storage` instances are compressed/encrypted and remain a documented gap.
- QBPOS `fldDesc1` / `fldDesc2` mean ONE name and ONE description. Android keeps
  legacy `name`/`nameAr` columns but the UI defaults to one bilingual field.
- Task 9 migration `0003_qbpos_parity.sql` is a generated full baseline, not an
  ALTER-only diff (no committed drizzle meta journal existed).
- Exact tax order/rounding, receipt total math and available-qty formula remain
  pending a second extraction source; no values were invented.
- Task 11: `src/analytics/*.test.ts` includes live-DB suites excluded from
  `npm test`; their 15 failures without Postgres are unrelated to these changes.
- Performance benchmarks flake under back-to-back heavy runs; thresholds were
  never lowered and clean re-runs pass.

## Incomplete at the stop point

### Task 6 — COM observations (needs the user)
Blocked on one-time QBPOS authorization for the `DataMigration` application.
Observed sequence: `OPEN_OK` → `SESSION_ERR: Session is not created` →
`Unfamiliar parameter in the connection string - DataMigration` → timeout.
Required user action: approve `DataMigration` in the QBPOS UI, then run
`scripts/qbpos-com-probe.ps1` against the scratch company
`C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria\qbpos.db`.
Original companies `loria` / `sgarh` were never modified.

### Task 7 — native Ghidra analysis (rerunning)
The first bounded `ExportQbposStrings.java` run on `qbpos.exe` was terminated at
600 seconds (exit 143) during analysis; no output files were produced. A second
run with a 3600-second limit was launched on 2026-11-24 but was cancelled by a
harness server restart before completion. Two long-running attempts were lost
to environment restarts, so native function confirmation remains blocked;
do not claim it as verified. `QBPOSRepo.dll` / `QBPOSDDRepo.dll` remain confirmed
native resource-only stubs.

**IDR evaluation (2026-11-24):** because `qbpos.exe` is Delphi XE3, IDR was
tested as the native tool instead of Ghidra. On a copied binary it recognised
`Delphi-XE3`, exported 462 DFM forms and recovered handler names such as
`btnAddTaxRateClick`, `edTaxPercentExit`, `RoundBtnClick` and `cbxQtyChange`.
Full unit decompilation stopped with `EAccessViolation`, so the pending
arithmetic rules remain unverified. Details and limitations:
`docs/qbpos/06-idr-assessment.md`. No QBPOS installation or live company was
modified.

### Task 13 — Android build (APK built)
- `npm run apk:build` succeeded through `vite build` and `cap sync android`, then
  failed at `cd android && ./gradlew assembleDebug` because `./gradlew` is not
  executable from the Windows shell. Fixed on 2026-11-24 with a cross-platform
  helper: `scripts/run-gradle.mjs` (RED→GREEN test
  `src/lib/__tests__/android-build-script.test.ts`), and `apk:build` now calls
  `node scripts/run-gradle.mjs assembleDebug`.
- Default `JAVA_HOME` (JDK 17) fails with `invalid source release: 21`; the
  successful build used `JAVA_HOME=C:\Users\yasein\re-tools\jdk-25.0.5.1+2`.
  JDK 21+ is a build prerequisite.
- `gradlew.bat assembleDebug --no-daemon` with JDK 25: **BUILD SUCCESSFUL in
  6m 28s**. APK: `android/app/build/outputs/apk/debug/app-debug.apk`
  (38,110,690 bytes, built 2026-11-24).
- Manual device verification (install APK → Arabic product → sale → report →
  backup restore) has not been performed; the device still has the old APK.

## Next continuation steps

1. Read the background Gradle log and confirm/record the APK result.
2. Ask the user to approve `DataMigration`, then complete Task 6.
3. Rerun the bounded Ghidra export with a longer timeout if deeper native
   confirmation is still needed for the pending arithmetic rules.
4. Hand the finished APK to the user with the manual verification checklist.
