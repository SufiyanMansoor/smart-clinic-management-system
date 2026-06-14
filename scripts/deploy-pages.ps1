# Deploy frontend to GitHub Pages (gh-pages branch)
param(
  [string]$ApiUrl = "",
  [string]$Repo = "SufiyanMansoor/smart-clinic-management-system"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$frontend = Join-Path $root "frontend"
$repoName = ($Repo -split "/")[-1]

Write-Host "Building frontend for GitHub Pages..." -ForegroundColor Cyan
Push-Location $frontend

$env:VITE_BASE_PATH = "/$repoName/"
if ($ApiUrl) { $env:VITE_API_URL = $ApiUrl }

npm run build
Copy-Item dist/index.html dist/404.html -Force

$tempDir = Join-Path $env:TEMP "scms-gh-pages-$(Get-Random)"
New-Item -ItemType Directory -Path $tempDir | Out-Null
Copy-Item -Recurse dist/* $tempDir

Push-Location $tempDir
git init | Out-Null
git checkout -b gh-pages 2>$null
git add -A
git commit -m "Deploy: $(Get-Date -Format 'yyyy-MM-dd HH:mm')" | Out-Null
git push -f "https://github.com/$Repo.git" gh-pages

Pop-Location
Pop-Location
Remove-Item -Recurse -Force $tempDir

Write-Host "Live: https://$($Repo.Split('/')[0]).github.io/$repoName/" -ForegroundColor Green
