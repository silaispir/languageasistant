# Creates "Mochi English" shortcuts (Desktop + Start menu) that open the app
# in its own small, phone-sized window with the pixel Mochi icon.
#
# Usage:  powershell -ExecutionPolicy Bypass -File desktop\install-shortcut.ps1 -Url https://mochi-english.vercel.app
param(
  [Parameter(Mandatory = $true)][string]$Url,
  [int]$Width = 430,
  [int]$Height = 860
)

$ErrorActionPreference = 'Stop'

# Keep the icon somewhere stable so the shortcut survives moving the repo.
$home_ = Join-Path $env:LOCALAPPDATA 'MochiEnglish'
New-Item -ItemType Directory -Force -Path $home_ | Out-Null
$icon = Join-Path $home_ 'mochi.ico'
Copy-Item -Force (Join-Path $PSScriptRoot 'mochi.ico') $icon

# Prefer Chrome (like Lunadoku); fall back to Edge, which every Windows has.
$candidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$browser = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { throw 'Chrome or Edge not found.' }

$targets = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Mochi English.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Programs')) 'Mochi English.lnk')
)

$shell = New-Object -ComObject WScript.Shell
foreach ($path in $targets) {
  $lnk = $shell.CreateShortcut($path)
  $lnk.TargetPath = $browser
  $lnk.Arguments = "--app=$Url --window-size=$Width,$Height"
  $lnk.IconLocation = "$icon,0"
  $lnk.Description = 'Mochi ile Ingilizce sohbet pratigi'
  $lnk.WorkingDirectory = Split-Path $browser
  $lnk.Save()
  Write-Host "Created $path"
}
Write-Host "Browser: $browser"
