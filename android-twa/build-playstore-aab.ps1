param(
  [Parameter(Mandatory = $false)]
  [string]$Domain = ""
)

$ErrorActionPreference = "Stop"
$TwaDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ManifestPath = Join-Path $TwaDir "twa-manifest.json"

Write-Host "=== Saathi AI Google Play Store (.aab) Builder ===" -ForegroundColor Cyan

if ([string]::IsNullOrWhiteSpace($Domain)) {
  $Domain = Read-Host "Enter your live HTTPS domain (without https://, e.g. saathiai.in or saathi-ai.pages.dev)"
}
$Domain = $Domain.Trim() -replace '^https?://', '' -replace '/+$', ''
if ([string]::IsNullOrWhiteSpace($Domain)) {
  Write-Error "A valid HTTPS domain is required before packaging a Play Store TWA."
  exit 1
}

# Update twa-manifest.json with the target domain
$jsonText = Get-Content -Raw -Path $ManifestPath
$manifest = $jsonText | ConvertFrom-Json
$oldHost = $manifest.host
if ($oldHost -ne $Domain) {
  Write-Host "Updating TWA domain from '$oldHost' -> '$Domain'..." -ForegroundColor Yellow
  $updated = $jsonText.Replace("https://$oldHost", "https://$Domain").Replace("`"host`": `"$oldHost`"", "`"host`": `"$Domain`"")
  Set-Content -Path $ManifestPath -Value $updated -Encoding UTF8
}

# Verify Bubblewrap CLI
$bw = Get-Command bubblewrap -ErrorAction SilentlyContinue
if (-not $bw) {
  Write-Host "Bubblewrap CLI not found. Install it once with:" -ForegroundColor Yellow
  Write-Host "  npm install -g @bubblewrap/cli" -ForegroundColor White
  Write-Host "Then re-run: .\build-playstore-aab.ps1 -Domain $Domain" -ForegroundColor White
  exit 1
}

Push-Location $TwaDir
try {
  if (-not (Test-Path (Join-Path $TwaDir "app\build.gradle"))) {
    Write-Host "Generating Android Gradle project from twa-manifest.json..." -ForegroundColor Green
    bubblewrap update --skipPwaValidation
  }
  Write-Host "Building signed Google Play App Bundle (app-release-bundle.aab)..." -ForegroundColor Green
  bubblewrap build

  $aab = Join-Path $TwaDir "app-release-bundle.aab"
  if (Test-Path $aab) {
    Write-Host ""
    Write-Host "SUCCESS! Play Store bundle ready at:" -ForegroundColor Green
    Write-Host "  $aab" -ForegroundColor White
    Write-Host ""
    Write-Host "Next step (removes browser bar in TWA):" -ForegroundColor Cyan
    Write-Host "  1. Upload app-release-bundle.aab to Google Play Console -> Closed testing."
    Write-Host "  2. Copy SHA-256 cert fingerprint from Play Console -> Setup -> App signing."
    Write-Host "  3. Paste it into frontend\public\.well-known\assetlinks.json and redeploy frontend."
  }
} finally {
  Pop-Location
}
