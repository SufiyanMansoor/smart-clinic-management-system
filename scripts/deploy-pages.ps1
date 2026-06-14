# Deploy frontend to GitHub Pages (gh-pages branch)
param(
  [string]$ApiUrl = "",
  [string]$Repo = "SufiyanMansoor/smart-clinic-management-system"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$frontend = Join-Path $root "frontend"
$repoName = ($Repo -split "/")[-1]
$username = ($Repo -split "/")[0]

Write-Host "Building frontend for GitHub Pages..." -ForegroundColor Cyan
Push-Location $frontend

$env:VITE_BASE_PATH = "/$repoName/"
if ($ApiUrl) {
  $env:VITE_API_URL = $ApiUrl
} else {
  Remove-Item Env:VITE_API_URL -ErrorAction SilentlyContinue
}

npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; exit 1 }

Copy-Item dist/index.html dist/404.html -Force

$tempDir = Join-Path $env:TEMP "scms-gh-pages-$(Get-Random)"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
Copy-Item -Recurse dist/* $tempDir

Push-Location $tempDir
$date = Get-Date -Format "yyyy-MM-dd"
$ErrorActionPreference = "Continue"
git init 2>$null | Out-Null
git checkout -b gh-pages 2>$null | Out-Null
git add -A 2>$null | Out-Null
git commit -m "Deploy $date" -q 2>$null | Out-Null
git push -f "https://github.com/$Repo.git" gh-pages 2>&1 | Out-String | Out-Null
$pushOk = $LASTEXITCODE -eq 0
$ErrorActionPreference = "Stop"

if (-not $pushOk) {
  Write-Host "Deploy failed - check git credentials" -ForegroundColor Red
  Pop-Location
  Pop-Location
  exit 1
}

Pop-Location
Pop-Location
Remove-Item -Recurse -Force $tempDir -ErrorAction SilentlyContinue

$liveUrl = "https://$username.github.io/$repoName/"
Write-Host "Live: $liveUrl" -ForegroundColor Green
