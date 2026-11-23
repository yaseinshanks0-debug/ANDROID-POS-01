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

## Pending human action

Open QuickBooks POS 11.0, approve the `DataMigration` SDK application when the authorization window appears, then re-run:

```powershell
C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -ExecutionPolicy Bypass `
  -File scripts\qbpos-com-probe.ps1 `
  -CompanyPath 'C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria\qbpos.db' `
  -RequestXml '<?xml version="1.0" encoding="utf-8"?><POSRequest><HostQueryRq /></POSRequest>' `
  -TimeoutSeconds 60
```

Until this is done, exact tax rounding/order-of-operations and invoice numbering (spec R-TAX-4, R-SALE-2/3/5) remain **unverified**; the Android implementation must keep its current arithmetic and treat any new value as company configuration.
