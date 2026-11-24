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
  - DataMigration is the SDK application name sent by this script, NOT a menu
    item in QBPOS. Approve it in the dialog that appears after BeginSession.

  Run with 32-bit PowerShell. RequestXml defaults to HostQueryRq, so the whole
  invocation fits on one line in cmd.exe (PowerShell backtick continuation does
  not work there). Add -DryRun to print the parameters without touching COM.

    C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -ExecutionPolicy Bypass -File "scripts\qbpos-com-probe.ps1" -CompanyName <scratch-company> -CompanyPath "<scratch>\qbpos.db" -TimeoutSeconds 60
#>
param(
  [Parameter(Mandatory = $true)][string]$CompanyName,
  [string]$RequestXml = '<?xml version="1.0" encoding="utf-8"?><POSRequest><HostQueryRq /></POSRequest>',
  [string]$ApplicationName = 'DataMigration',
  [string]$ComputerName = $env:COMPUTERNAME,
  [string]$Version = '11',
  [string]$CompanyPath = '',
  [int]$TimeoutSeconds = 60,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$connectionString = "Computer Name=$ComputerName;Company Data=$CompanyName;Version=$Version"

if ($DryRun) {
  Write-Output "CONNECT_STRING=$connectionString"
  Write-Output "APPLICATION=$ApplicationName"
  Write-Output "REQUEST=$RequestXml"
  return
}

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
