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

Use **one line** — PowerShell backtick continuation fails in `cmd.exe`, and
`<`/`>` in an inline XML argument are parsed as redirection there. `RequestXml`
now defaults to `HostQueryRq`; add `-DryRun` to check the parameters without
touching COM.

```cmd
C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -ExecutionPolicy Bypass -File "C:\Users\yasein\Downloads\ANDROID-POS-01-main (2)\ANDROID-POS-01-main\scripts\qbpos-com-probe.ps1" -CompanyName loria_scratch -CompanyPath "C:\Users\yasein\AppData\Local\Temp\opencode\qbpos-scratch\loria\qbpos.db" -TimeoutSeconds 60
```

3. `DataMigration` is **not a QBPOS menu item** — it is the SDK application name
   sent by `-ApplicationName` in the probe. Approve it in the dialog that QBPOS
   displays after `BeginSession` (the current `qbpos.exe` process runs as
   `/Service -Embedding` with no window, so no dialog can appear until the UI is
   started in the foreground).

Until this is done, exact tax rounding/order-of-operations and invoice numbering (spec R-TAX-4, R-SALE-2/3/5) remain **unverified**; the Android implementation must keep its current arithmetic and treat any new value as company configuration.
