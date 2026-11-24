# Ghidra Analysis of QBPOS Native Binaries

Runner: `scripts/qbpos-ghidra-headless.ps1` (Ghidra 12.2 headless + JDK 25; binaries copied to a temp folder so paths with spaces/parentheses do not break `analyzeHeadless.bat` argument parsing).

## QBPOSRepo.dll / QBPOSDDRepo.dll — completed

| Binary | Functions | Decompiled | Finding | Confidence |
|---|---|---|---|---|
| `QBPOSRepo.dll` | 76 (CRT startup/import stubs only: `GetStdHandle`, `MessageBoxA`, `RegOpenKeyExA`, `VirtualAlloc`, …) | 0 business functions | **Resource-only DLL.** All business data is an embedded `qdbapi` XML document (856 field records). No calculation logic to recover here. | High — independent confirmation: Ghidra function index + raw XML extraction (`scripts/qbpos-extract-dictionaries.py`) |
| `QBPOSDDRepo.dll` | 76 (same CRT stubs) | 0 business functions | **Resource-only DLL.** Embedded `qdbapi` XML with 350 display-field records (labels, formats, descriptions). | High — same two independent methods |

Consequence: product/customer/receipt **field structure** comes from these dictionaries; **calculation rules** must come from `qbpos.exe` and COM observation.

## qbpos.exe — focused analysis completed (2026-11-24)

The whole-binary keyword script (`ExportQbposStrings.java`) was abandoned: two runs were
lost to timeouts/environment restarts. The successful approach was
**`-noanalysis` decompilation at explicit addresses**:

- `DecompileQbposTargets.java` — union of the round-2/3/4 target lists plus helper
  addresses; 49 targets, 4,855 output lines
  (`%TEMP%\opencode\ghidra-out\qbpos.targets.txt`, snapshots `qbpos.targets-round2…5.txt`).
- `ExploreQbposCalls.java` — breadth-first walk from 36 IDR-recovered handlers to depth 4;
  368 functions visited, 20 kept for x87 arithmetic or calls to numeric helpers
  (`%TEMP%\opencode\ghidra-out\qbpos.explore.txt`, 3,870 lines).
- `dump_va.py` — byte-level decoding of the referenced constants on a **copy** of the
  executable. No QBPOS installation or live company was touched.

Invocation (JDK 25):

```
analyzeHeadless <project> qbosstgt7 -import <temp>\qbpos-bin\qbpos.exe \
  -noanalysis -scriptPath <temp>\ghidra-target-scripts \
  -postScript DecompileQbposTargets.java -deleteProject
```

### Functions examined

| Function / address | Decompiled evidence (excerpt) | Inferred rule | Confidence | Second source |
|---|---|---|---|---|
| `RoundBtnClick` `0xC135D4` | Calls `ROUND_helper_C0EAA0` on the clicked price editor | Price-entry rounding UI exists | High | `[IDR]` `RoundPrices.dfm` → `RoundBtnClick` |
| `ROUND_helper_C0EAA0` `0xC0EAA0` | Mode byte at `Self+0x25`; allowed-cent list at `Self+0x28`; float `100.0` @`0xC0EC50`, `0.0` @`0xC0EC54`, double `0.01` @`0xC0EC58`. Modes 1/2 add 0.01 before and subtract after `RoundCore`; mode 5 snaps to the nearest configured cent modulo 100; negative result clamped to 0 | Configurable **price-entry** rounding, not receipt/tax arithmetic | High (two extraction methods for existence) | `[IDR]` form metadata; `[DD]` per-price fields |
| `RoundCore` `0x49DEB8` → inner `0x49DC54` | Builds a decimal factor `10^|ESI|` from float `10.0` @`0x49DEAC`; uses float `0.5` @`0x49DEB4`; truncates via `RoundInt_4036D0` / `Trunc64_4036DC` (FPU CW `0xF00`, `FISTP qword`); mode byte `BL` selects one of ten behaviours and a final sign correction. `0x4036D0` is a plain `FISTP`; `0x4036DC` is the truncating variant | Generic Delphi-style `RoundTo`, parameterised by mode — **no tax/receipt-specific arithmetic** | High | None needed: a generic helper cannot establish a business rule |
| `FloatFormat_49E768` `0x49E768` | Calls `RoundCore` with mode 5, then `FloatToStrF`-style formatting with decimal separator from `[0xEAAC88]`, group separator and negative marker from `[0xEAFE04]` | Number → **display string** conversion | High | `[DD]` `display_format` fields |
| `AllowedValue_C0EA3C` / `InRange_431E28` / `GetCount_406FDC` | Index 0 → `-last`, otherwise `element[index-1]`, final index → `first+100`; range check `lower ≤ cents ≤ upper` | Supports the allowed-cent snap list of the rounding helper only | High | Same helper family |
| `TaxCreate_DDE3B4` `0xDDE3B4` | Copies company tax fields at `+0x38/+0x39/+0x3A` into `FloatFormat_49E768`, then assigns the string to an edit on the form at `+0x378/+0x37C` | Populates tax UI **from company settings**; no computation | High | `[IDR]` `EditTaxCode.dfm`, `SetupTax.dfm` |
| `TaxApply_DE110C` `0xDE110C` | Copies form fields into a tax model and validates; no x87 arithmetic in the body | UI/model copy + validation only — **not** tax-computation proof | High | `[IDR]` `EditTaxCode.dfm` handlers |
| `TaxValidate_A31238` `0xA31238` | `StrToFloat` of an edit; `< 0` → "Point of Sale Message" error; `value < 1` is multiplied by 100 only after the "Invalid input" prompt returns IDYES (6); clamped to `[0,100]` (`0.0` @`0xA3148C`, `1.0` @`0xA314C8`, `100.0` @`0xA314CC`) | Percentage-entry validation/clamping | High | `[IDR]` `SetupTax.dfm` → `edTaxPercentExit` |
| `btnAddTaxRateClick` `0xDE0514`, `TaxRefresh_DE0EC0`, `TaxClear_A31548`, `TaxValidate_A31080` | Form/list manipulation and validation handlers; no arithmetic | Tax maintenance UI | High | `[IDR]` form metadata |
| `actTotalDueExecute` `0xB072A0`, `actTotalDueUpdate` `0xB072EC` | `B06EE0` (get model) then `B1E54C(model,2)` / `4870C4(editor, flag)`; editor enablement driven by byte `+0x559` and string comparisons | Total field focus/enablement only | High | None needed |
| `TotalEditChange` `0xA9C6B4`, `TotalEditEnter` `0xA9C7E0` | Non-empty edit → format `field(+0x3A0)` alone when `field(+0x3A8) == 0.0`, otherwise `+0x3A0 + +0x3A8`, into the edit at `+0x38C` | Narrow form-specific display sum; **not** the receipt total formula | Medium (field roles unknown) | None |
| `A30840` `0xA30840` | Builds HTML-ish note strings — `Pay <b>no taxes</b>`, `when price is <b>under</b>`, `and above` — with values passed through `FloatFormat_49E768` | Discount/tax conflict **message** construction | High | `[DD]` discount fields |
| `cbxQtyChange_CheckOnHand` `0xAA3E30` | `FindComponent_404BA0(list, 0xAA39CC)` walks the owner component list by class pointer, then calls virtual `VMT+0xE8`; the matched class is near the `TCommittedWrapFrame` name | UI refresh of a committed/quantity frame | Medium (VMT slot unresolved) | `[IDR]` `CheckOnHand.dfm`, `CommittedFrame.dfm` |
| `miRebuildAvailableClick` `0xCAAB9C` → `RebuildAvailableA_CB30BC`, `RebuildAvailableB_CB9870` | Gates on flags `+0x99`, `+0x7F4` and three boolean queries; sets an editor boolean via `0x4871CC` and a caption via `0x487064` — strings `Finalize Count` @`0xCB9934` and `Continue to …` @`0xCB9950` | Inventory-count UI enablement/caption; **no available-quantity formula** | High | `[IDR]` inventory-count forms |
| `edQtyChange_Discount1/2/3`, `actNetQtySoldExecute`, `actNetQtyReceivedExecute`, `actNetQtyAdjustedUpdate` | Handler bodies compare form fields and refresh dependent controls/report actions; no x87 arithmetic | Quantity/discount/report UI | Medium | `[IDR]` DFM handler names |

### Outcome for the pending rules

None of the recovered arithmetic is receipt/tax arithmetic. The x87 operations that do
exist are a generic decimal rounding helper and display-string formatting. The `0.01`
constant belongs to the price-entry rounding helper, **not** to tax rounding.
Therefore:

- **R-TAX-4**, **R-SALE-2**, **R-SALE-3**, **R-SALE-5**, **R-SALE-6** and **R-ITEM-3**
  remain **pending**. Ghidra supplies a second extraction *method* only for the
  existence of price-rounding and tax/quantity UI; it does not supply the exact
  formulas. COM observation on a scratch company is still required.
- The earlier `0x3CC3C000` / `0x1E5ED` bytes were instruction immediates in a
  neighbouring function, not rounding constants; they are not used as evidence.
- No Android calculation was changed from this pass.

## Native-tool update: IDR

`qbpos.exe` is a Delphi XE3 binary, so **IDR** is a better fit than Ghidra for native structure work. It recovered 462 forms/DFMs and handler names but raised `EAccessViolation` before decompiling class methods. See `docs/qbpos/06-idr-assessment.md` for setup, artifacts, evidence and limitations. Ghidra remains a fallback only; the pending arithmetic rules are still unverified.
