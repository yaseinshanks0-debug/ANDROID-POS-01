# Ghidra Analysis of QBPOS Native Binaries

Runner: `scripts/qbpos-ghidra-headless.ps1` (Ghidra 12.2 headless + JDK 25; binaries copied to a temp folder so paths with spaces/parentheses do not break `analyzeHeadless.bat` argument parsing).

## QBPOSRepo.dll / QBPOSDDRepo.dll — completed

| Binary | Functions | Decompiled | Finding | Confidence |
|---|---|---|---|---|
| `QBPOSRepo.dll` | 76 (CRT startup/import stubs only: `GetStdHandle`, `MessageBoxA`, `RegOpenKeyExA`, `VirtualAlloc`, …) | 0 business functions | **Resource-only DLL.** All business data is an embedded `qdbapi` XML document (856 field records). No calculation logic to recover here. | High — independent confirmation: Ghidra function index + raw XML extraction (`scripts/qbpos-extract-dictionaries.py`) |
| `QBPOSDDRepo.dll` | 76 (same CRT stubs) | 0 business functions | **Resource-only DLL.** Embedded `qdbapi` XML with 350 display-field records (labels, formats, descriptions). | High — same two independent methods |

Consequence: product/customer/receipt **field structure** comes from these dictionaries; **calculation rules** must come from `qbpos.exe` and COM observation.

## qbpos.exe — in progress

Analysis script: `ExportQbposStrings.java` (exports all defined strings; finds functions referencing `tax`, `subtotal`, `discount`, `markdown`, `round`, `tender`, `receipt`, `grand total`, `change due`, `price level`, `sales tax`, `taxable`, `extended`, `layaway`, `voucher`; decompiles up to 250 such functions, ≤12 KB body each, 45 s timeout per function).

Intermediate artifacts (outside repository):
- `C:\Users\yasein\AppData\Local\Temp\opencode\ghidra-out\qbpos.exe.strings.txt`
- `C:\Users\yasein\AppData\Local\Temp\opencode\ghidra-out\qbpos.exe.decompiled.txt`
- `C:\Users\yasein\AppData\Local\Temp\opencode\ghidra-exe-log.txt`

Pending: select candidate functions, extract pseudocode excerpts, and pair each inferred rule with a second source (report display dictionary or COM observation) before applying it to Android. Rules without a second source remain marked **pending** in `docs/qbpos-behavior-spec.md`.

## Native-tool update: IDR

`qbpos.exe` is a Delphi XE3 binary, so **IDR** is a better fit than Ghidra for native structure work. It recovered 462 forms/DFMs and handler names but raised `EAccessViolation` before decompiling class methods. See `docs/qbpos/06-idr-assessment.md` for setup, artifacts, evidence and limitations. Ghidra remains a fallback only; the pending arithmetic rules are still unverified.
