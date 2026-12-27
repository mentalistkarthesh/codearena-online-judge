Set-Location "$PSScriptRoot\dist"
if (Test-Path "$PSScriptRoot\codearena-deploy.zip") { Remove-Item "$PSScriptRoot\codearena-deploy.zip" -Force }
Compress-Archive -Path ".\*" -DestinationPath "$PSScriptRoot\codearena-deploy.zip" -Force
Write-Host "ZIP created: $PSScriptRoot\codearena-deploy.zip"
Write-Host "Size: $((Get-Item "$PSScriptRoot\codearena-deploy.zip").Length) bytes"
