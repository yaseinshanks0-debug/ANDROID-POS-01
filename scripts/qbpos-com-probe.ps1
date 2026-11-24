#Requires -Version 5.1
<#
  Observe QBPOS 11.0 behavior through QBPOSXMLRPLib.RequestProcessor.

  IMPORTANT:
  - Pass a disposable scratch copy of a company, never loria/sgarh originals.
  - QBPOS must already be running in the foreground with that company open
    (multi-user mode, administrator logged in). The SDK authorization dialog is
    triggered by BeginSession, not by OpenConnection.
  - OpenConnection(appID, appName) takes the SDK application identity.
  - BeginSession(connectionString) takes:
      Computer Name=<pc>;Company Data=<company>;Version=11

  Run with 32-bit PowerShell:
    C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -ExecutionPolicy Bypass `
      -File scripts\qbpos-com-probe.ps1 -CompanyName <scratch-company> `
      -RequestXml '<POSRequest>...</POSRequest>'
#>
param(
  [Parameter(Mandatory = $true)][string]$CompanyName,
  [Parameter(Mandatory = $true)][string]$RequestXml,
  [string]$ApplicationName = 'DataMigration',
  [string]$ComputerName = $env:COMPUTERNAME,
  [string]$Version = '11',
  [string]$CompanyPath = '',
  [int]$TimeoutSeconds = 60
)

$ErrorActionPreference = 'Stop'

$connectionString = "Computer Name=$ComputerName;Company Data=$CompanyName;Version=$Version"

$job = Start-Job -ScriptBlock {
  param($app, $connection, $request, $path)
  $rp = New-Object -ComObject QBPOSXMLRPLib.RequestProcessor
  $opened = $false
  $sessionId = ''
  try {
    # First argument is AppID, second is the application name shown in the
    # QBPOS authorization dialog. Both are the SDK application identity.
    $rp.OpenConnection($app, $app)
    $opened = $true
    Write-Output "OPEN_OK"
    if ($path) { Write-Output "SCRATCH_PATH=$path" }
    $sessionId = [string]$rp.BeginSession($connection)
    Write-Output "SESSION_OK"
    $response = [string]$rp.ProcessRequest($sessionId, $request)
    Write-Output $response
  } catch {
    Write-Output "COM_ERR: $($_.Exception.Message)"
  } finally {
    if ($sessionId) { try { $rp.EndSession($sessionId) } catch {} }
    if ($opened) { try { $rp.CloseConnection() } catch {} }
  }
} -ArgumentList $ApplicationName, $connectionString, $RequestXml, $CompanyPath

Write-Output "CONNECT_STRING=$connectionString"
if (Wait-Job $job -Timeout $TimeoutSeconds) {
  Receive-Job $job
} else {
  Write-Output "TIMEOUT after $TimeoutSeconds seconds (QBPOS authorization dialog may be hidden; the UI must be foreground with the scratch company open)"
}
Stop-Job $job -ErrorAction SilentlyContinue
Remove-Job $job -Force -ErrorAction SilentlyContinue
