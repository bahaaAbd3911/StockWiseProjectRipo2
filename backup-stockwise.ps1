# Makes one backup zip of everything that is NOT in git, so StockWise can be
# moved to another PC or restored later:
#   database.dump   the database (products, orders, users, settings...)
#   uploads\        uploaded images (backend\data\uploads)
#   backend.env     a copy of backend\.env (passwords and the login secret)
# The zip goes to the "backups" folder of the project (ignored by git).
# Double-click "Backup StockWise.cmd" to run it. Restore with "Setup StockWise.cmd".

param([switch]$NoPause)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$compose = Join-Path $backend 'docker-compose.dev.yml'

function Say($text) { Write-Host "  $text" }
function Step($text) { Write-Host ""; Write-Host "> $text" -ForegroundColor Cyan }
function Finish([int]$code) {
    if (-not $NoPause) { Write-Host ""; Read-Host "  Press Enter to close" | Out-Null }
    exit $code
}
function Fail($text) {
    Write-Host ""
    Write-Host "  PROBLEM: $text" -ForegroundColor Red
    Finish 1
}

# Runs an outside program; success is judged by its exit code (Windows
# PowerShell would otherwise stop on anything written to its error output).
function Invoke-Native([scriptblock]$command, [switch]$Quiet) {
    $saved = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        if ($Quiet) { & $command *> $null } else { & $command 2>&1 | ForEach-Object { "$_" } | Out-Host }
        return $LASTEXITCODE
    } finally { $ErrorActionPreference = $saved }
}

Write-Host ""
Write-Host "  StockWise - backup" -ForegroundColor Green
Write-Host "  ------------------"

Step "Checking Docker and the database"
if ((Invoke-Native { docker info --format '{{.ServerVersion}}' } -Quiet) -ne 0) {
    Fail "Docker Desktop is not running. Open it (or double-click 'Start StockWise.cmd'), then run this again."
}
if ((Invoke-Native { docker compose -f $compose up -d --wait db } -Quiet) -ne 0) {
    Fail "The database could not be started. Check that backend\.env exists and contains DEV_DB_PASSWORD."
}
Say "ready"

$stamp = Get-Date -Format 'yyyy-MM-dd_HHmm'
$backups = Join-Path $root 'backups'
$work = Join-Path $backups "stockwise-backup-$stamp"
$zip = "$work.zip"
New-Item -ItemType Directory -Force -Path $work | Out-Null

try {
    # ---- database ----
    Step "Saving the database"
    $dump = Join-Path $work 'database.dump'
    # pg_dump writes inside the container; docker cp copies the file out
    # byte for byte (piping binary data through PowerShell would corrupt it).
    if ((Invoke-Native { docker compose -f $compose exec -T db pg_dump -U postgres --format=custom -f /tmp/stockwise.dump ecommerce }) -ne 0) {
        Fail "pg_dump failed (see the message above)."
    }
    $dbContainer = (& docker compose -f $compose ps -q db).Trim()
    if ((Invoke-Native { docker cp "${dbContainer}:/tmp/stockwise.dump" $dump } -Quiet) -ne 0) { Fail "Could not copy the database file out of Docker." }
    Invoke-Native { docker compose -f $compose exec -T db rm -f /tmp/stockwise.dump } -Quiet | Out-Null
    # A backup that cannot be read back is not a backup: pg_restore must be
    # able to list its contents.
    if ((Invoke-Native { docker cp $dump "${dbContainer}:/tmp/check.dump" } -Quiet) -ne 0 -or
        (Invoke-Native { docker compose -f $compose exec -T db pg_restore --list /tmp/check.dump } -Quiet) -ne 0) {
        Fail "The database file could not be read back, so it was not kept."
    }
    Invoke-Native { docker compose -f $compose exec -T db rm -f /tmp/check.dump } -Quiet | Out-Null
    $check = Get-Content -Path $dump -Encoding Byte -TotalCount 5
    if ((-join ($check | ForEach-Object { [char]$_ })) -ne 'PGDMP') { Fail "The database file does not look like a PostgreSQL backup." }
    Say ("database.dump  {0:N0} KB" -f ((Get-Item $dump).Length / 1KB))

    # ---- uploaded images ----
    Step "Copying uploaded images"
    $uploads = Join-Path $backend 'data\uploads'
    if (Test-Path $uploads) {
        Copy-Item -Recurse -Path $uploads -Destination (Join-Path $work 'uploads')
        $n = (Get-ChildItem -Recurse -File (Join-Path $work 'uploads')).Count
        Say "$n file(s)"
    } else {
        Say "none yet"
    }

    # ---- settings ----
    Step "Copying settings (backend\.env)"
    $envFile = Join-Path $backend '.env'
    if (Test-Path $envFile) {
        Copy-Item $envFile (Join-Path $work 'backend.env')
        Say "included (it contains passwords: keep this backup private)"
    } else {
        Say "no backend\.env found - not included"
    }

    Set-Content -Path (Join-Path $work 'README.txt') -Encoding UTF8 -Value @"
StockWise backup made $(Get-Date -Format 'yyyy-MM-dd HH:mm') on $env:COMPUTERNAME.

  database.dump  the database (PostgreSQL custom format)
  uploads\       uploaded images
  backend.env    the settings file, WITH PASSWORDS

To restore it (on this or another PC): double-click "Setup StockWise.cmd" in
the project folder and choose this zip file.

KEEP THIS FILE PRIVATE: never email it, post it, or put it in git.
"@

    # ---- zip ----
    Step "Packing"
    Compress-Archive -Path (Join-Path $work '*') -DestinationPath $zip -Force
} finally {
    if (Test-Path $work) { Remove-Item -Recurse -Force $work }
}

Write-Host ""
Write-Host "  Backup ready:" -ForegroundColor Green
Write-Host "    $zip"
Write-Host ("    {0:N0} KB" -f ((Get-Item $zip).Length / 1KB))
Write-Host ""
Write-Host "  It contains your passwords. Keep it private: copy it to a USB stick or a" -ForegroundColor Yellow
Write-Host "  private cloud folder - never email it or put it in git." -ForegroundColor Yellow
Finish 0
