#Requires -Version 5.1
<#
  Observe QBPOS 11.0 behavior through QBPOSXMLRPLib.RequestProcessor.
  IMPORTANT: pass a disposable scratch copy of a company, never loria/sgarh originals.
  Run with 32-bit PowerShell:
    C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -ExecutionPolicy Bypass \
      -File scripts\qbpos-com-probe.ps1 -CompanyPath <scratch\qbpos.db> -RequestXml '<POSRequest>...</POSRequest>'
#>
param(
  [Parameter(Mandatory = $true)][string]$CompanyPath,
  [Parameter(Mandatory = $true)][string]$RequestXml,
  [string]$ApplicationName = 'DataMigration',
  [string]$SessionName = '',
  [int]$TimeoutSeconds = 30
)

$ErrorActionPreference = 'Stop'

$job = Start-Job -ScriptBlock {
  param($app, $company, $session, $request)
  $rp = New-Object -ComObject QBPOSXMLRPLib.RequestProcessor
  $opened = $false
  $sessionId = ''
  try {
    $rp.OpenConnection($app, $company)
    $opened = $true
    $sessionId = [string]$rp.BeginSession($session)
    $response = [string]$rp.ProcessRequest($sessionId, $request)
    Write-Output $response
  } finally {
    if ($sessionId) { try { $rp.EndSession($sessionId) } catch {} }
    if ($opened) { try { $rp.CloseConnection() } catch {} }
  }
} -ArgumentList $ApplicationName, $CompanyPath, $SessionName, $RequestXml

if (Wait-Job $job -Timeout $TimeoutSeconds) {
  Receive-Job $job
} else {
  Write-Output "TIMEOUT after $TimeoutSeconds seconds (QBPOS may be waiting for one-time UI authorization)"
}
Stop-Job $job -ErrorAction SilentlyContinue
Remove-Job $job -Force -ErrorAction SilentlyContinue
