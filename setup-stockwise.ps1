# Prepares this PC to run StockWise: settings, database, images, packages.
# Double-click "Setup StockWise.cmd" to run it.
#
#   - with a backup zip (made by "Backup StockWise.cmd"): restores the
#     database, the uploaded images and backend\.env from it
#   - without one: an empty shop, with a new backend\.env and new random
#     passwords
#
# Existing data is never replaced silently: if this PC already has a
# database with data, you must type "replace" to overwrite it.
#
#   -Backup <zip>   use this backup (otherwise a file dialog asks)
#   -Empty          set up an empty shop without asking for a backup
#   -NoStart        do not install packages or start the website at the end

param([string]$Backup, [switch]$Empty, [switch]$NoStart)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'Front-End'
$compose = Join-Path $backend 'docker-compose.dev.yml'
$envFile = Join-Path $backend '.env'

function Say($text) { Write-Host "  $text" }
function Step($text) { Write-Host ""; Write-Host "> $text" -ForegroundColor Cyan }
function Fail($text) {
    Write-Host ""
    Write-Host "  PROBLEM: $text" -ForegroundColor Red
    Write-Host ""
    if (-not $NoStart) { Read-Host "  Press Enter to close" | Out-Null }
    exit 1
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

# Runs SQL in the development database container; returns the output text.
function Invoke-Sql([string]$database, [string]$sql) {
    $saved = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $out = & docker compose -f $compose exec -T db psql -U postgres -d $database -v ON_ERROR_STOP=1 -At -c $sql 2>&1
        if ($LASTEXITCODE -ne 0) { throw "SQL failed: $out" }
        return ($out | Out-String).Trim()
    } finally { $ErrorActionPreference = $saved }
}

function New-Secret([int]$bytes) {
    $b = New-Object byte[] $bytes
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
    return -join ($b | ForEach-Object { $_.ToString('x2') })
}

Write-Host ""
Write-Host "  StockWise - setup" -ForegroundColor Green
Write-Host "  -----------------"

# ---- 1. Programs ----
Step "Checking the programs"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Fail "Docker Desktop is not installed. Install it from docker.com, start it once, then run this again."
}
if (-not $NoStart -and -not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Fail "Node.js is not installed. Install the LTS version from nodejs.org, then run this again."
}
if ((Invoke-Native { docker info --format '{{.ServerVersion}}' } -Quiet) -ne 0) {
    Fail "Docker Desktop is not running. Open it, wait until it says it is running, then run this again."
}
Say "Docker and Node.js found"

# ---- 2. Which backup ----
Step "Backup to restore"
if (-not $Backup -and -not $Empty) {
    Add-Type -AssemblyName System.Windows.Forms
    $dialog = New-Object System.Windows.Forms.OpenFileDialog
    $dialog.Title = 'Choose a StockWise backup (Cancel = start with an empty shop)'
    $dialog.Filter = 'StockWise backup (*.zip)|*.zip'
    $start = Join-Path $root 'backups'
    if (Test-Path $start) { $dialog.InitialDirectory = $start }
    if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $Backup = $dialog.FileName }
}
$extracted = $null
if ($Backup) {
    if (-not (Test-Path $Backup)) { Fail "Backup not found: $Backup" }
    $extracted = Join-Path ([IO.Path]::GetTempPath()) ("stockwise-restore-" + [Guid]::NewGuid().ToString('N'))
    Expand-Archive -Path $Backup -DestinationPath $extracted
    if (-not (Test-Path (Join-Path $extracted 'database.dump'))) {
        Remove-Item -Recurse -Force $extracted
        Fail "That zip is not a StockWise backup (no database.dump inside)."
    }
    Say "using $Backup"
} else {
    Say "none - setting up an empty shop"
}

try {
    # ---- 3. Settings (backend\.env) ----
    Step "Settings (backend\.env)"
    $backupEnv = if ($extracted) { Join-Path $extracted 'backend.env' } else { $null }
    if (Test-Path $envFile) {
        Say "already present - kept as it is"
    } elseif ($backupEnv -and (Test-Path $backupEnv)) {
        Copy-Item $backupEnv $envFile
        Say "taken from the backup"
    } else {
        $dbPassword = New-Secret 24
        $lines = Get-Content (Join-Path $backend '.env.example')
        $lines = $lines | ForEach-Object {
            if ($_ -match '^JWT_SECRET=') { "JWT_SECRET=$(New-Secret 48)" }
            elseif ($_ -match '^DATABASE_URL=') { "DATABASE_URL=postgres://postgres:$dbPassword@localhost:5433/ecommerce?sslmode=disable" }
            else { $_ }
        }
        $lines += ''
        $lines += '# Password of the development database in Docker (docker-compose.dev.yml).'
        $lines += "DEV_DB_PASSWORD=$dbPassword"
        Set-Content -Path $envFile -Value $lines -Encoding ASCII
        Say "created with new random passwords"
    }
    if (-not (Select-String -Path $envFile -Pattern '^DEV_DB_PASSWORD=' -Quiet)) {
        Fail "backend\.env has no DEV_DB_PASSWORD line. Add one (DEV_DB_PASSWORD=<random letters and digits>) and run this again."
    }

    # ---- 4. Database ----
    Step "Database"
    if ((Invoke-Native { docker compose -f $compose up -d --wait db }) -ne 0) {
        Fail "The database could not be started (see the message above)."
    }
    # Two steps: a query that names the users table fails outright when the
    # table does not exist yet (a brand-new database).
    $hasData = 'f'
    if ((Invoke-Sql 'ecommerce' "SELECT to_regclass('public.users') IS NOT NULL") -eq 't') {
        $hasData = Invoke-Sql 'ecommerce' "SELECT EXISTS (SELECT 1 FROM users)"
    }
    if ($extracted) {
        if ($hasData -eq 't') {
            Write-Host ""
            Write-Host "  This PC already has a StockWise database WITH DATA." -ForegroundColor Yellow
            Write-Host "  Restoring the backup REPLACES all of it (orders, users, products)." -ForegroundColor Yellow
            $answer = Read-Host "  Type 'replace' to continue, anything else to stop"
            if ($answer -ne 'replace') { Fail "Stopped: nothing was changed." }
        }
        Say "restoring the backup"
        Invoke-Native { docker compose -f $compose stop api } -Quiet | Out-Null
        Invoke-Sql 'postgres' "DROP DATABASE IF EXISTS ecommerce WITH (FORCE)" | Out-Null
        Invoke-Sql 'postgres' "CREATE DATABASE ecommerce" | Out-Null
        # Roles are not part of a backup; the API's restricted role must exist first.
        Invoke-Sql 'postgres' "DO `$`$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stockwise_app') THEN CREATE ROLE stockwise_app NOLOGIN; END IF; END `$`$; GRANT stockwise_app TO postgres" | Out-Null
        $dbContainer = (& docker compose -f $compose ps -q db).Trim()
        if ((Invoke-Native { docker cp (Join-Path $extracted 'database.dump') "${dbContainer}:/tmp/restore.dump" } -Quiet) -ne 0) {
            Fail "Could not copy the backup into Docker."
        }
        if ((Invoke-Native { docker compose -f $compose exec -T db pg_restore -U postgres -d ecommerce --no-owner --no-acl --exit-on-error /tmp/restore.dump }) -ne 0) {
            Fail "Restoring the database failed (see the message above)."
        }
        Invoke-Native { docker compose -f $compose exec -T db rm -f /tmp/restore.dump } -Quiet | Out-Null
        # --no-owner / --no-acl above: a backup of the cloud database names the
        # cloud's own user (e.g. neondb_owner), which does not exist here. So
        # everything is restored as postgres, and the API's role gets what
        # migrations 000007 and 000008 give it.
        Invoke-Sql 'ecommerce' "GRANT USAGE ON SCHEMA public TO stockwise_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO stockwise_app; GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO stockwise_app; REVOKE ALL ON public.schema_migrations FROM stockwise_app; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO stockwise_app; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO stockwise_app" | Out-Null
        if (Select-String -Path $envFile -Pattern '^\s*CLOUD_DATABASE_URL\s*=\s*\S' -Quiet) {
            Write-Host "  Note: backend\.env has CLOUD_DATABASE_URL, so the API keeps using the shared" -ForegroundColor Yellow
            Write-Host "  cloud database. The backup went into the LOCAL database; delete that line" -ForegroundColor Yellow
            Write-Host "  to use it." -ForegroundColor Yellow
        }
        $counts = Invoke-Sql 'ecommerce' "SELECT (SELECT COUNT(*) FROM users) || ' users, ' || (SELECT COUNT(*) FROM products) || ' products, ' || (SELECT COUNT(*) FROM orders) || ' orders'"
        Say "restored: $counts"
    } elseif ($hasData -eq 't') {
        Say "already has data - kept as it is"
    } else {
        Say "empty - the tables are created in the next step"
    }

    # ---- 5. Uploaded images ----
    if ($extracted -and (Test-Path (Join-Path $extracted 'uploads'))) {
        Step "Uploaded images"
        $target = Join-Path $backend 'data\uploads'
        New-Item -ItemType Directory -Force -Path $target | Out-Null
        Copy-Item -Recurse -Force -Path (Join-Path $extracted 'uploads\*') -Destination $target
        Say "$((Get-ChildItem -Recurse -File (Join-Path $extracted 'uploads')).Count) file(s) copied"
    }

    # ---- 6. API and database version ----
    Step "API and database version"
    if ((Invoke-Native { docker compose -f $compose up -d api } -Quiet) -ne 0) { Fail "The API container could not be started." }
    Say "bringing the database up to the current version (the first time compiles the API, a few minutes)"
    if ((Invoke-Native { docker compose -f $compose exec -T api go run ./cmd/migrate up }) -ne 0) {
        Fail "Updating the database failed (see the message above)."
    }
    Invoke-Native { docker compose -f $compose restart api } -Quiet | Out-Null
} finally {
    if ($extracted -and (Test-Path $extracted)) { Remove-Item -Recurse -Force $extracted }
}

Write-Host ""
Write-Host "  Setup done." -ForegroundColor Green
if ($hasData -ne 't' -and -not $extracted) {
    Write-Host ""
    Write-Host "  It is an empty shop. To get an admin account: sign up on the shop, then run"
    Write-Host "  (in the backend folder, with your email):"
    Write-Host "    docker compose -f docker-compose.dev.yml exec db psql -U postgres -d ecommerce -c `"UPDATE users SET role = 'admin' WHERE store_id = 1 AND email = 'you@example.com';`""
    Write-Host "  and sign in again. The sign-up confirmation email is printed in the API log:"
    Write-Host "    docker compose -f docker-compose.dev.yml logs api"
}
if ($NoStart) { exit 0 }

# ---- 7. Start everything (and install the website's packages if needed) ----
Write-Host ""
& (Join-Path $root 'start-stockwise.ps1')
