$ErrorActionPreference = "Stop"

$HelperDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$OutDir = Join-Path $HelperDir "bin"

Write-Host "Building NotchBarHelper.exe (.NET 8 WinRT bridge)..." -ForegroundColor Cyan
dotnet publish (Join-Path $HelperDir "NotchBarHelper.csproj") `
  -c Release `
  -r win-x64 `
  --self-contained false `
  -p:PublishSingleFile=true `
  -o $OutDir

Write-Host "Built helper binary at: $OutDir\NotchBarHelper.exe" -ForegroundColor Green
