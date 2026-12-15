# Build the existing private Affiliate Finder for inclusion in the Windows desktop installer.
# This file is PUBLIC; the original app source is not.
# Use Windows PowerShell and a trusted copy of SKYNZ_Affiliate_Intelligence_v0.1 extracted locally.
param([Parameter(Mandatory=$true)][string]$SourcePath)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$src = Resolve-Path $SourcePath
if (!(Test-Path (Join-Path $src 'app.py')) -or !(Test-Path (Join-Path $src 'web\index.html'))) {
  throw 'Not an Affiliate Intelligence v0.1 source folder. It must contain app.py and web/index.html.'
}
$dest = Join-Path $root 'build-assets\affiliate-finder'
New-Item -ItemType Directory -Path $dest -Force | Out-Null
$env:PYTHONDONTWRITEBYTECODE = '1'
py -3 -m pip install --disable-pip-version-check 'pyinstaller>=6,<7'
if ($LASTEXITCODE -ne 0) { throw 'Could not install PyInstaller.' }
Push-Location $src
try {
  py -3 -m unittest discover -s tests -v
  if ($LASTEXITCODE -ne 0) { throw 'Affiliate Intelligence tests failed.' }
  py -3 -m PyInstaller --clean --noconfirm --onefile --name Affiliate-Finder --distpath $dest --workpath (Join-Path $root '.private-build-work') --specpath (Join-Path $root '.private-build-work') --add-data 'web;web' app.py
  if ($LASTEXITCODE -ne 0) { throw 'Affiliate Intelligence package failed.' }
} finally { Pop-Location }
if (!(Test-Path (Join-Path $dest 'Affiliate-Finder.exe'))) { throw 'Affiliate-Finder.exe not produced.' }
Write-Host 'Built the original Affiliate Intelligence app privately into the desktop bundle assets.'
