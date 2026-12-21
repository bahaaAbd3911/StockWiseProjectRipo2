# Starts StockWise on this computer: Docker Desktop, the database and the API
# (in Docker), the website (npm run dev, in its own window), then opens the
# browser. Double-click "Start StockWise.cmd" next to this file to run it.
#
# Safe to run again while things are already running: it only starts what is
# missing. To stop the website, close its window (or press Ctrl+C in it).
# The database and the API keep running in Docker until you quit Docker
# Desktop; your data is kept either way.
#
# -NoBrowser: do everything except opening the browser.

param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'Front-End'
$compose = Join-Path $backend 'docker-compose.dev.yml'
$shopUrl = 'http://localhost:5173'
$apiHealth = 'http://localhost:8080/api/health'

function Say($text) { Write-Host "  $text" }
function Step($text) { Write-Host ""; Write-Host "> $text" -ForegroundColor Cyan }
function Fail($text) {
    Write-Host ""
    Write-Host "  PROBLEM: $text" -ForegroundColor Red
    Write-Host ""
    Read-Host "  Press Enter to close"
    exit 1
}

# Waits until $test returns $true, up to $seconds, showing dots while it waits.
function Wait-Until([scriptblock]$test, [int]$seconds) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        if (& $test) { Write-Host ""; return $true }
        Write-Host -NoNewline "."
        Start-Sleep -Seconds 2
    }
    Write-Host ""
    return $false
}

function Test-Url($url) {
    try {
        $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3
        return $r.StatusCode -eq 200
    } catch { return $false }
}

# Runs an outside program (docker, npm) and returns its exit code. Windows
# PowerShell treats anything such a program writes to its error output (docker
# writes its progress there) as an error, so "stop on error" is switched off
# while it runs; success is judged by the exit code instead.
function Invoke-Native([scriptblock]$command, [switch]$Quiet) {
    $saved = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        if ($Quiet) { & $command *> $null } else { & $command 2>&1 | ForEach-Object { "$_" } | Out-Host }
        return $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $saved
    }
}

function Test-Docker {
    return (Invoke-Native { docker info --format '{{.ServerVersion}}' } -Quiet) -eq 0
}

Write-Host ""
Write-Host "  StockWise - starting up" -ForegroundColor Green
Write-Host "  ------------------------"

# ---- 1. Docker Desktop (or Go, on a PC without Docker) ----
# Without Docker the API runs straight from the source with Go, using
# backend\.env as it is (e.g. the shared cloud database in DATABASE_URL).
$useGo = $false
Step "Docker Desktop"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    if (-not (Get-Command go -ErrorAction SilentlyContinue)) {
        Fail "Neither Docker nor Go is installed. Install Docker Desktop from docker.com (or Go from go.dev), then run this again."
    }
    $useGo = $true
    Say "not installed - the API will run with Go instead"
} elseif (Test-Docker) {
    Say "already running"
} else {
    $candidates = @(
        "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe",
        "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
    )
    $exe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $exe) { Fail "Docker Desktop was not found. Open it yourself, wait until it says it is running, then run this again." }
    Say "starting it (this can take a minute)"
    Start-Process $exe
    if (-not (Wait-Until { Test-Docker } 180)) {
        Fail "Docker Desktop did not start within 3 minutes. Open it, wait until it says it is running, then run this again."
    }
    Say "running"
}

# ---- 2. Database and API ----
Step "Database and API"
function Test-Api {
    try { (Invoke-RestMethod -Uri $apiHealth -TimeoutSec 3).status -eq 'ok' } catch { $false }
}
if ($useGo) {
    if (Test-Api) {
        Say "already running"
    } else {
        if (-not (Test-Path (Join-Path $backend '.env'))) {
            Fail "backend\.env is missing. Copy it from another PC (see docs\20-running-locally.md), then run this again."
        }
        Say "starting it with Go in its own window (close that window to stop the API)"
        Start-Process powershell -WorkingDirectory $backend -ArgumentList @(
            '-NoExit', '-NoProfile', '-Command',
            "`$host.UI.RawUI.WindowTitle = 'StockWise API - close this window to stop it'; go run ./cmd/api"
        )
        Say "waiting for the API (the first start compiles it, about a minute)"
        if (-not (Wait-Until { Test-Api } 300)) {
            Fail "The API did not become ready. Look at the 'StockWise API' window for the error."
        }
    }
} else {
    if ((Invoke-Native { docker compose -f $compose up -d } -Quiet) -ne 0) {
        Fail "Docker could not start the database and API. Check that backend\.env exists and contains DEV_DB_PASSWORD (see docs\20-running-locally.md)."
    }
    Say "waiting for the API (the first start after an update compiles it, about a minute)"
    if (-not (Wait-Until { Test-Api } 300)) {
        Fail "The API did not become ready. To see why, run this in the backend folder:  docker compose -f docker-compose.dev.yml logs api"
    }
}
Say "ready"

# ---- 3. Website ----
Step "Website"
# The installed packages must match package-lock.json (the exact versions the
# project uses). After each install its fingerprint is saved in node_modules;
# when the file changes (e.g. a Dependabot update arrived with git pull), the
# packages are installed again.
$lockFile = Join-Path $frontend 'package-lock.json'
$modules = Join-Path $frontend 'node_modules'
$stampFile = Join-Path $modules '.stockwise-installed'
function Get-LockHash { (Get-FileHash -Path $lockFile -Algorithm SHA256).Hash }
$packagesCurrent = (Test-Path $modules) -and (Test-Path $stampFile) -and
    ((Get-Content $stampFile -Raw).Trim() -eq (Get-LockHash))

if (Test-Url $shopUrl) {
    Say "already running"
    if (-not $packagesCurrent) {
        Write-Host "  Note: the website's packages changed (for example after git pull). Close the" -ForegroundColor Yellow
        Write-Host "  'StockWise website' window and run this again to install them." -ForegroundColor Yellow
    }
} else {
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        Fail "Node.js is not installed. Install it from nodejs.org, then run this again."
    }
    if (-not $packagesCurrent) {
        if (Test-Path $modules) {
            Say "the website's packages changed - installing the new versions (a minute or two)"
        } else {
            Say "installing the website's packages (first time only, a few minutes)"
        }
        Push-Location $frontend
        $ok = (Invoke-Native { npm install --no-audit --no-fund }) -eq 0
        Pop-Location
        if (-not $ok) { Fail "npm install failed. Check your internet connection and run this again." }
        Set-Content -Path $stampFile -Value (Get-LockHash) -Encoding ASCII
    }
    Say "starting it in its own window (close that window to stop the website)"
    Start-Process powershell -WorkingDirectory $frontend -ArgumentList @(
        '-NoExit', '-NoProfile', '-Command',
        "`$host.UI.RawUI.WindowTitle = 'StockWise website - close this window to stop it'; npm run dev"
    )
    if (-not (Wait-Until { Test-Url $shopUrl } 120)) {
        Fail "The website did not start. Look at the 'StockWise website' window for the error."
    }
    Say "running"
}

# ---- 4. Browser ----
Write-Host ""
Write-Host "  StockWise is running:" -ForegroundColor Green
Write-Host "    Shop         $shopUrl"
Write-Host "    Admin panel  $shopUrl/admin"
Write-Host ""
# MAIL_DRIVER in backend\.env decides: "smtp" really sends emails; "log" (or no
# such line) only prints them in the API's log.
$mailLine = Get-Content (Join-Path $backend '.env') -ErrorAction SilentlyContinue |
    Where-Object { $_ -match '^\s*MAIL_DRIVER\s*=' } | Select-Object -Last 1
if ($mailLine -match '=\s*["'']?smtp\b') {
    Write-Host "  Emails (confirmation, password reset, orders) are REALLY SENT from this" -ForegroundColor Yellow
    Write-Host "  computer (MAIL_DRIVER=smtp in backend\.env)." -ForegroundColor Yellow
} else {
    Write-Host "  Emails (confirmation, password reset, orders) are not sent from this"
    if ($useGo) {
        Write-Host "  computer; they are printed in the 'StockWise API' window."
    } else {
        Write-Host "  computer; they are printed in the API log. To see them, run in the"
        Write-Host "  backend folder:  docker compose -f docker-compose.dev.yml logs api"
    }
}
Write-Host ""
if (-not $NoBrowser) {
    Start-Process $shopUrl
    Write-Host "  This window closes in 15 seconds."
    Start-Sleep -Seconds 15
}
