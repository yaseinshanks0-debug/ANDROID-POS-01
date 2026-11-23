#Requires -Version 5.1
<#
  Headless Ghidra analysis of QBPOS native binaries.
  The QBPOS install is read-only; binaries are copied to a temp dir first so
  paths with spaces/parentheses cannot break analyzeHeadless.bat argument parsing.

  Usage:
    powershell -ExecutionPolicy Bypass -File scripts\qbpos-ghidra-headless.ps1
#>
param(
  [string]$InstallPath = 'C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0',
  [string]$GhidraPath = 'C:\Users\yasein\re-tools\ghidra_12.2_PUBLIC',
  [string]$JdkPath = 'C:\Users\yasein\re-tools\jdk-25.0.5.1+2',
  [string]$WorkDir = "$env:TEMP\opencode",
  [string]$ScriptDir = "$env:TEMP\opencode\ghidra-scripts"
)

$ErrorActionPreference = 'Stop'
$env:JAVA_HOME = $JdkPath
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

$binDir = Join-Path $WorkDir 'qbpos-bin'
$projectDir = Join-Path $WorkDir 'ghidra-proj'
New-Item -ItemType Directory -Force -Path $binDir, $projectDir | Out-Null
Copy-Item (Join-Path $InstallPath 'qbpos.exe'),
          (Join-Path $InstallPath 'QBPOSRepo.dll'),
          (Join-Path $InstallPath 'QBPOSDDRepo.dll') -Destination $binDir -Force

$analyzer = Join-Path $GhidraPath 'support\analyzeHeadless.bat'
& $analyzer $projectDir qbposexe -import (Join-Path $binDir 'qbpos.exe') -overwrite `
  -scriptPath $ScriptDir -postScript ExportQbposStrings.java -deleteProject
& $analyzer $projectDir qbposrepo -import (Join-Path $binDir 'QBPOSRepo.dll') `
  (Join-Path $binDir 'QBPOSDDRepo.dll') -overwrite -scriptPath $ScriptDir `
  -postScript ExportQbpos.java -deleteProject
