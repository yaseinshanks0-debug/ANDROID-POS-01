#Requires -Version 5.1
<#
  Decompile QBPOS 11.0 managed assemblies and dump their type inventory.
  Read-only: the QBPOS install is never modified.

  Usage:
    powershell -ExecutionPolicy Bypass -File scripts\qbpos-decompile.ps1
#>
param(
  [string]$InstallPath = 'C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0',
  [string]$OutDir = "$env:TEMP\opencode\qbpos-decompiled"
)

$ErrorActionPreference = 'Stop'
$env:DOTNET_ROOT = 'C:\Users\yasein\re-tools\dotnet-sdk'
$env:PATH = "$env:DOTNET_ROOT;$env:USERPROFILE\.dotnet\tools;$env:PATH"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

# ilspycmd 9.1 is the newest release compatible with the portable .NET 8 SDK.
# dotnet tool install --global ilspycmd --version 9.1.0.7988
foreach ($assembly in @('Intuit.RSG.QBPOSInterop.dll', 'QBPOSShell.Presentation.dll')) {
  $source = Join-Path $InstallPath $assembly
  if (-not (Test-Path $source)) { throw "Missing assembly: $source" }
  ilspycmd -o (Join-Path $OutDir "$assembly.cs") -r $InstallPath $source
  Write-Host "Decompiled $assembly"
}
