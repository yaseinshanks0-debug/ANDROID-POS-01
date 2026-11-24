# IDR as a replacement for Ghidra on `qbpos.exe`

## Verdict

**Yes — IDR is the better first-choice tool for this binary**, but it is **not a complete replacement** for the still-pending arithmetic confirmation.

`qbpos.exe` is a 32-bit **Delphi XE3** executable (Borland/Delphi RTTI strings, `FastMM Borland Edition`, `TApplication`). IDR supports Delphi 2–XE4 and uses compiler-version knowledge bases, so it recognises VCL classes, forms and published event handlers directly. Ghidra treats the same file as an ordinary native PE and had not produced `qbpos.exe` strings/decompilation after two long runs.

## Setup used (all under temp, nothing written to the QBPOS install)

Home: `C:\Users\yasein\AppData\Local\Temp\opencode\idr`

| File | Source | Purpose |
|---|---|---|
| `Idr.exe` | `crypto2011/IDR` release `27_01_2019` / repo `bin/Idr.exe` | Main Win32 GUI |
| `dis.dll` | repo `bin/dis.dll` | Disassembler |
| `Icons.dll` | repo `bin/Icons.dll` | UI resources |
| `kb2013.bin` | extracted from repo `kb2013.7z` | Delphi XE3 knowledge base |
| `syskb2013.bin` | repo `syskb2013.bin` | System knowledge base |

Input binary: a **copy** at `C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-bin\qbpos.exe` (20,571,728 bytes). The original installation and the live `loria` / `sgarh` companies were never opened or modified by IDR.

## Run that succeeded

1. `Idr.exe "<temp>\qbpos-bin\qbpos.exe"` — autodetect returned “probably Delphi 4–2007, try manual selection”.
2. Manual version entry: `2013` (IDR's internal code for **Delphi XE3**).
3. Answered **Yes** to “Use native Knowledge Base?”.
4. Window title became:
   `Interactive Delphi Reconstructor by crypto: ...\qbpos.exe (Delphi-XE3)`.

Exported artifacts:

| Artifact | Count / size | Location |
|---|---|---|
| Recovered forms/DFMs | **462** | `%TEMP%\opencode\idr\Projects\*.dfm` |
| Delphi unit export | 1 file, 36,440 B (`_Unit1.pas`, imports/types only) | same folder |
| Lister export | 130,390 B (import names only) | `%TEMP%\opencode\idr\qbpos-lister.lst` |

## Native findings relevant to the pending rules

These are **form/resource metadata** recovered by IDR, not decompiled business logic. They provide method names that can be targeted by a COM probe or a second native pass.

| Pending rule | Recovered evidence | Interpretation |
|---|---|---|
| Available quantity formula | `CommittedFrame.dfm` table lists `Quantity on hand`, `Quantity On Order`, `Quantity on Customer Orders`, `Quantity on Held Documents`, `Quantity Pending`, `Quantity Available`; `CheckOnHand.dfm` has labels `lblQuantity`, `lblQuantitySO`, `lblQuantityAvail` and handler `edQtyKeyPress`; `ItemQuantities.dfm` / `ShowQtyFrame.dfm` / `CommittedFrame.dfm` use `cbxQtyChange`. | Confirms the **inputs QBPOS displays**; the arithmetic between them is still unverified. |
| Tax entry / order | `EditTaxCode.dfm` → `btnAddTaxRateClick`; `SetupTax.dfm` → `edTaxPercentExit`; `ChangeTaxCategory.dfm` has `lblTaxAreaName`, `lblTaxAreas`. | Confirms where tax rates/locations are entered/validated; exact line order and rounding still unverified. |
| Rounding | `RoundPrices.dfm` → `RoundBtnClick`; `CalculatePrices.dfm`, `CalcCostFrame.dfm`, `CalcPriceFrame.dfm`, `CalcPriceLevelFrame.dfm`. | Confirms distinct price-rounding UI; the rounding mode/precision is still unverified. |
| Receipt total math | `ApplyReward.dfm` contains the literal `New Total`; `CheckOnHand.dfm` and `ChangeWindow.dfm` expose total-related panels. | Does **not** yet give the total formula. |

## Limitation

The analysis thread raised `EAccessViolation` before unit recovery completed. As a result IDR produced the full form set but **no decompiled class methods** — the `_Unit1.pas` and Lister output contain only RTL/import declarations. Adjacent knowledge bases (`kb2012`, `kb2014`) were downloaded for a retry, but no completed run with them has been confirmed yet.

### Follow-up: focused Ghidra pass (2026-11-24)

IDR's handler names were used as **explicit addresses** for a Ghidra `-noanalysis`
decompilation pass (49 targets plus a 368-function numeric-call walk). That pass
succeeded where whole-binary analysis had timed out: it recovered the rounding
helper, the number-formatting path, the tax setup handlers, the total-edit handlers
and the quantity/rebuild handlers. See `docs/qbpos/04-ghidra-functions.md`.

The result is negative for the pending formulas: the recovered arithmetic is a
generic `RoundTo`-style helper and display formatting. Price-entry rounding now has
**two independent extraction methods** (IDR form metadata + Ghidra decompilation),
but tax/receipt/available-quantity arithmetic still has none.

Therefore:

- Keep IDR as the **primary native-structure tool** for this binary and Ghidra as
  the focused decompilation tool.
- Keep the exact tax order/rounding, receipt total math and available-quantity formula marked **pending** in `docs/qbpos-behavior-spec.md`.
- Use the recovered handler names (`btnAddTaxRateClick`, `edTaxPercentExit`, `RoundBtnClick`, `cbxQtyChange`, `edQtyKeyPress`) to focus the COM probe.
- Rules supported only by form metadata must not be presented as confirmed arithmetic; they remain single-source evidence until paired with COM observation or another extraction method.

## Licensing / scope note

Only compiler-version facts, UI strings and handler names are recorded here. No proprietary source code, DFM content, or asset from QuickBooks POS was copied into the repository. IDR and its knowledge bases live outside the repo in temp and operate only on a copied executable.
