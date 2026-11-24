# QBPOS COM Observations (scratch company only)

## Safety

- Live companies `loria` and `sgarh` were **never** opened for write operations.
- Probe target: disposable copy `C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria\qbpos.db`.
- Runner: `scripts/qbpos-com-probe.ps1` under 32-bit PowerShell (`C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe`) with a hard timeout.
- COM type: `QBPOSXMLRPLib.RequestProcessor` (version 11.0), methods `OpenConnection`, `BeginSession`, `ProcessRequest`, `EndSession`, `CloseConnection`.

## Attempt log

| # | Request | Result | Interpretation |
|---|---|---|---|
| 1 | `OpenConnection('DataMigration', <original loria db>)` then `BeginSession('')` | `OPEN_OK` then `SESSION_ERR: Session is not created` | Connection string accepted, but the SDK application must be authorized in the QBPOS UI before a session can be created. |
| 2 | `OpenConnection('DataMigration', 'C:\...\loria')` (directory form) | `Unfamiliar parameter in the connection string - DataMigration` | The application name is rejected in this form; use the full `.db` path and complete the UI authorization. |
| 3 | `HostQueryRq` on scratch copy via `scripts/qbpos-com-probe.ps1` | `TIMEOUT after 25 seconds` | Blocked on the one-time authorization prompt; no request/response pairs obtained yet. |

## Corrected SDK usage (2026-11-24)

The earlier attempts passed the database path to `OpenConnection`. That is wrong
for `QBPOSXMLRPLib.RequestProcessor`:

- `OpenConnection(appID, appName)` takes the **SDK application identity** only.
- `BeginSession(connectionString)` takes
  `Computer Name=<pc>;Company Data=<company>;Version=11`.
- The authorization dialog is triggered by `BeginSession`, and QBPOS must be
  running in the **foreground** with the company open, in multi-user mode,
  administrator logged in. A `qbpos.exe /Service -Embedding` process alone will
  not show any dialog.

`scripts/qbpos-com-probe.ps1` now uses these parameters and prints the exact
connection string it sends.

## Pending human action

1. Start the QBPOS **UI** (not just the background COM service), log in as
   administrator, and open/register the disposable scratch company copy at
   `C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria\qbpos.db`
   under a distinct company name so the original `loria` is never selected.
2. Keep the QBPOS window in the foreground, then re-run:

```powershell
C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -ExecutionPolicy Bypass `
  -File scripts\qbpos-com-probe.ps1 `
  -CompanyName '<scratch-company-name>' `
  -CompanyPath 'C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria\qbpos.db' `
  -RequestXml '<?xml version="1.0" encoding="utf-8"?><POSRequest><HostQueryRq /></POSRequest>' `
  -TimeoutSeconds 60
```

3. Approve `DataMigration` in the dialog that appears after `BeginSession`.

Until this is done, exact tax rounding/order-of-operations and invoice numbering (spec R-TAX-4, R-SALE-2/3/5) remain **unverified**; the Android implementation must keep its current arithmetic and treat any new value as company configuration.
