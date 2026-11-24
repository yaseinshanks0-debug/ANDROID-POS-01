# QBPOS parity — verification evidence and manual checklist

Branch: `qbpos-parity`. No push, no PR. Latest commits:
`2f8a3d2` (focused Ghidra evidence), `8672f3b` (IDR assessment) before it.

The extractions used a **copy** of `qbpos.exe` in `%TEMP%`. The live QBPOS
companies `loria` and `sgarh` were never opened or modified.

## Automated verification (latest recorded, 2026-11-24)

| Command | Result |
|---|---|
| `npm run lint` | exit 0, no TypeScript errors |
| `npm test` | **265 pass / 0 fail**, 10 suites, exit 0 |
| Targeted Arabic + report + WebView input guards | 11 pass / 0 fail |
| `npm run apk:build` with `JAVA_HOME=C:\Users\yasein\re-tools\jdk-25.0.5.1+2` | `assembleDebug` BUILD SUCCESSFUL |
| Built APK | `android/app/build/outputs/apk/debug/app-debug.apk` (38,110,690 bytes) |

Notes on the runs:

- An earlier `npm test` the same day failed only Benchmarks 3/5 (245.24 ms vs
  150 ms; 354.46 ms vs 250 ms) while Ghidra consumed CPU. Lowering the Java
  process priority produced the clean 265/265 pass. **No threshold or assertion
  was changed.**
- Default JDK 17 fails with `invalid source release: 21`; JDK 21+ is a build
  prerequisite. `scripts/run-gradle.mjs` makes the build command work on Windows.
- The commits after that suite run changed documentation only; no source, test or
  configuration file changed, so the suite result still describes the shipped code.
- `captureInput` remains `false` in `capacitor.config.ts` and
  `android/app/src/main/assets/capacitor.config.json` (guarded by
  `src/lib/android-webview-input.test.ts`).

## Manual device verification — checklist for the user

APK: `android/app/build/outputs/apk/debug/app-debug.apk`

1. Install the APK on the Android device (`adb install -r <apk>` or sideload).
2. **Arabic product entry:** add a product named «حناء خليجية 500g» and a mixed
   Arabic/Latin description. Save, reopen, edit — the text must survive
   byte-for-byte with no truncation, in both RTL and LTR UI.
3. **Arabic input:** type Arabic directly into the WebView form; no characters may
   be dropped during controlled-input updates.
4. **Sale:** create a sale with that product, a discount, a tax-enabled company
   setting, one cash tender and one card tender. Confirm subtotal, discount,
   tax, total and change due are displayed with correct Arabic labels and digits.
5. **Report:** open a sales/receipt report; verify RTL table direction, Arabic
   field captions and that values are not reordered or truncated.
6. **Backup restore:** take a backup, add a record, restore the older backup, and
   confirm the app still opens and the schema migration does not fail.
7. Report any error with the exact screen, input values and expected vs actual.

## Still blocked on the user (Task 6)

QBPOS runs as `qbpos.exe /Service -Embedding` (no UI), so the COM authorization
dialog cannot appear in that mode. To complete the COM observation:

1. Open the QBPOS UI in the foreground and register a **distinct scratch
   company** (never use `loria` or `sgarh`).
2. Approve the `DataMigration` application when QBPOS prompts.
3. Run `scripts/qbpos-com-probe.ps1`.

Focused Ghidra/IDR analysis found price-entry rounding, number formatting and
UI handlers but **no receipt/tax arithmetic**. Therefore `R-TAX-4`,
`R-SALE-2/3/5/6` and `R-ITEM-3` remain pending; exact calculation parity waits
for those COM observations.
