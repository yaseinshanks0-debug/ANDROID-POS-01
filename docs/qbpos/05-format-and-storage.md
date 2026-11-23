# QBPOS File Formats & Storage (extraction findings)

## `.qpb` company backup
- ZIP archive, password `QBPOS`.
- Contains `verinfo` (`11.0 A4 / 22.0`), company `.db` (SQL Anywhere), and storage blobs.
- Sample used: `C:\ProgramData\Intuit\QuickBooks Point of Sale 11.0\Data\Sample\qbpos.db` (read-only reference; live companies `loria`/`sgarh` untouched).

## Company database
- **SQL Anywhere 11.0.1.2569** (server `dbserv11.dll`, engine `dbeng11`/`dbsrv11`).
- **Pages encrypted**: raw page reads yield no readable identifiers/strings. Schema/data cannot be recovered from the file alone.
- Access paths: (a) running `QBPOSDBServiceV11` + ODBC/`dblib11.dll` (32-bit), (b) COM `QBPOSXMLRPLib`, (c) the app itself. No SQL Anywhere ODBC driver is registered on this machine; no `dbisql`/`dbeng` client tools shipped with the install.
- The **field schema is recoverable without the DB**: it is embedded in `QBPOSRepo.dll` / `QBPOSDDRepo.dll` as a `qdbapi` XML data dictionary (856 + 350 records) — extracted byte-exact (see `03-data-dictionary.md`).

## Storage blobs
| file | format | content | extraction |
|---|---|---|---|
| `design.storage` | concatenated `RPRO_REPORT` XML | 143 print/report templates, 17 schemas | parsed (offsets + fields) → `raw/report-template-index.json` |
| `layouts.storage` | XML grid layouts + toolbar INI | screen layouts | strings extracted |
| `reports.storage` | compressed/encrypted (GIF-like blobs) | report instances | **not** plain XML; no readable schema recovered |
| `qbpos.template` | SQL Anywhere 11 | empty company template | same encryption as company DB |

## Implication for Android parity
- Field/model/report structure comes from the **embedded dictionaries + templates** (fully extracted, no DB needed).
- Exact runtime calculations (rounding, tax order, numbering) come from **Ghidra (`qbpos.exe`) + COM observation**, not the encrypted DB.
