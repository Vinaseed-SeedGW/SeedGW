# Cai dat may chu TEST SeedGW tren Windows Server (chay MOT LAN, chay lai an toan: buoc nao xong roi thi bo qua).
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\cai-dat-may.ps1
#
# Cai va dung thanh dich vu Windows:
#   Node.js 22 LTS (+ pnpm qua corepack), Git
#   PostgreSQL 16          -> dich vu seedgw-postgres, chi nghe 127.0.0.1:5432
#   Redis (ban Windows)    -> dich vu seedgw-redis,    chi nghe 127.0.0.1:6379, co mat khau
#   MinIO (build tu nguon) -> dich vu seedgw-minio,    chi nghe 127.0.0.1:9000
# Tao C:\SeedGW\config\seedgw.env voi khoa ngau nhien moi (khong ghi de neu da co).
# Web va worker do trien-khai.ps1 cai; IIS do cau-hinh-iis.ps1 cau hinh.

param(
    [string]$Domain = 'seedgw.vinaseed.com.vn'
)

. "$PSScriptRoot\common.ps1"
Assert-Admin

# Phien ban da chot 26/11/2026. Doi phien ban thi doi luon ma SHA-256.
$Versions = @{
    NodeMsi     = 'node-v22.23.5-x64.msi'
    NodeUrl     = 'https://nodejs.org/dist/v22.23.5/node-v22.23.5-x64.msi'
    NodeSha     = '963a110509eca7e0d6cc009095ccb4117e26d59287876a056b79293ae3fef238'
    Pnpm        = 'pnpm@12.18.0'
    GitExe      = 'Git-2.56.1-64-bit.exe'
    GitUrl      = 'https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.1/Git-2.56.1-64-bit.exe'
    GitSha      = 'c330c72e10b408cc39994bfefdb63542b0d93d21699325c3e0bd874af8a5a559'
    PgZip       = 'postgresql-16.16-1-windows-x64-binaries.zip'
    PgUrl       = 'https://get.enterprisedb.com/postgresql/postgresql-16.16-1-windows-x64-binaries.zip'
    RedisZip    = 'Redis-8.10.3-Windows-x64-msys2-with-Service.zip'
    RedisUrl    = 'https://github.com/redis-windows/redis-windows/releases/download/8.10.3/Redis-8.10.3-Windows-x64-msys2-with-Service.zip'
    RedisSha    = 'fcfca988bee40378ceb8fbf6f44f0bb5d9ec131bd2599274513e710ca843d659'
    WinSWUrl    = 'https://github.com/winsw/winsw/releases/download/v2.12.0/WinSW-x64.exe'
    GoZip       = 'go1.27.4.windows-amd64.zip'
    GoUrl       = 'https://go.dev/dl/go1.27.4.windows-amd64.zip'
    GoSha       = '178ab98950ac69ab25069307dc6ade79f3816e414cce95b4da166a115cde1e7e'
    # MinIO ngung phat hanh ban chay san tu 10/2025; build tu ma nguon ban cuoi.
    MinioTag    = 'RELEASE.2025-10-15T17-29-55Z'
}

Write-Step 'Tao thu muc C:\SeedGW'
foreach ($dir in $P.Values) { New-Item -ItemType Directory -Force $dir | Out-Null }
# Thu muc du lieu PostgreSQL de initdb tu tao (initdb chay voi quyen da ha, khong doi duoc quyen thu muc Administrators tao).
foreach ($dir in 'redis', 'minio') { New-Item -ItemType Directory -Force (Join-Path $P.Data $dir) | Out-Null }

# ---------------------------------------------------------------- Node.js, pnpm
Write-Step 'Node.js 22'
$needNode = $true
if (Test-Path $NodeExe) { $needNode = -not ((& $NodeExe --version) -like 'v22.*') }
if ($needNode) {
    $msi = Get-Download $Versions.NodeUrl $Versions.NodeMsi $Versions.NodeSha
    Invoke-Installer msiexec.exe @('/i', $msi, '/qn', '/norestart')
}
Update-SessionPath
Write-Host "  node $(& $NodeExe --version)"
[Environment]::SetEnvironmentVariable('COREPACK_ENABLE_DOWNLOAD_PROMPT', '0', 'Machine')
$env:COREPACK_ENABLE_DOWNLOAD_PROMPT = '0'
Invoke-Native "$NodeDir\corepack.cmd" @('enable')
Invoke-Native "$NodeDir\corepack.cmd" @('install', '-g', $Versions.Pnpm)
Write-Host "  pnpm $(& "$NodeDir\pnpm.cmd" --version)"

# ---------------------------------------------------------------- Git
Write-Step 'Git'
if (-not (Get-Command git.exe -ErrorAction SilentlyContinue)) {
    $gitSetup = Get-Download $Versions.GitUrl $Versions.GitExe $Versions.GitSha
    Invoke-Installer $gitSetup @('/VERYSILENT', '/NORESTART', '/NOCANCEL', '/SP-', '/SUPPRESSMSGBOXES')
    Update-SessionPath
}
Write-Host "  $(git --version)"

# ---------------------------------------------------------------- WinSW
Write-Step 'WinSW (chay chuong trinh thanh dich vu Windows)'
if (-not (Test-Path $WinSWExe)) {
    New-Item -ItemType Directory -Force (Split-Path $WinSWExe) | Out-Null
    Copy-Item (Get-Download $Versions.WinSWUrl 'WinSW-x64-2.12.0.exe') $WinSWExe
}

# ---------------------------------------------------------------- Tep bien moi truong
Write-Step "Tep bien moi truong $EnvFile"
if (Test-Path $EnvFile) {
    Write-Host '  Da co, giu nguyen (khong doi khoa).'
} else {
    $pg = New-Secret 24
    $redis = New-Secret 24
    $minio = New-Secret 24
    $content = @"
# SeedGW TEST tren Windows Server. Tao boi deploy/windows-test/cai-dat-may.ps1 ngay $(Get-Date -Format 'yyyy-MM-dd HH:mm').
# Chi Administrators doc va sua duoc; dich vu SeedGW (NetworkService) chi doc. KHONG chep tep nay sang may khac.

DATABASE_URL=postgresql://seedgw:$pg@127.0.0.1:5432/seedgw?connection_limit=20&pool_timeout=15
POSTGRES_USER=seedgw
POSTGRES_PASSWORD=$pg
POSTGRES_DB=seedgw
PG_SUPERUSER_PASSWORD=$(New-Secret 24)

REDIS_PASSWORD=$redis
REDIS_URL=redis://:$redis@127.0.0.1:6379

# Dang nhap web va app. Doi khoa nay thi moi nguoi phai dang nhap lai.
AUTH_SECRET=$(New-Secret 48)
AUTH_URL=https://$Domain
# Khoa ma hoa cau hinh ket noi FAST (A8).
INTEGRATION_SECRET_KEY=$(New-Secret 48)

MINIO_ROOT_USER=seedgw
MINIO_ROOT_PASSWORD=$minio
S3_ENDPOINT=http://127.0.0.1:9000
S3_PUBLIC_ENDPOINT=https://$Domain
S3_BUCKET=seedgw-photos
S3_REGION=us-east-1

# Mat khau cac tai khoan mau (ADMIN, QT001, KD001, CS001, QL001, LD001) khi chay trien-khai.ps1 -Seed.
SEED_PASSWORD=$(New-Secret 6)

# De trong thi tinh km theo GPS.
OSRM_URL=
# Khoa Vietmap lay dia chi tu toa do, chi nam tren may chu.
VIETMAP_API_KEY=
EXPO_ACCESS_TOKEN=
# A12: email bao loi. De trong SMTP_HOST thi chua gui.
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
APP_PUBLIC_URL=
MAP_TILE_URL=
MAP_TILE_API_KEY=
MAP_TILE_ATTRIBUTION=
"@
    Write-Utf8NoBom $EnvFile $content
    Write-Host '  Da tao voi khoa ngau nhien moi.'
}
Protect-SecretFolder $P.Config
$cfg = Read-EnvFile $EnvFile

# ---------------------------------------------------------------- Visual C++ Runtime (PostgreSQL can)
Write-Step 'Microsoft Visual C++ Redistributable x64'
if (-not (Test-Path "$env:windir\System32\vcruntime140_1.dll")) {
    $vc = Get-Download 'https://aka.ms/vs/17/release/vc_redist.x64.exe' 'vc_redist.x64.exe'
    Assert-Signed $vc 'Microsoft'
    Invoke-Installer $vc @('/install', '/quiet', '/norestart')
}

# ---------------------------------------------------------------- PostgreSQL 16
Write-Step 'PostgreSQL 16'
$pgData = Join-Path $P.Data 'postgres'
if (-not (Test-Path "$PgBin\postgres.exe")) {
    $zip = Get-Download $Versions.PgUrl $Versions.PgZip
    $tmp = Join-Path $P.Tools 'pgsql-extract'
    if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
    Expand-Zip $zip $tmp
    Move-Item (Join-Path $tmp 'pgsql') (Join-Path $P.Tools 'pgsql')
    Remove-Item $tmp -Recurse -Force
}
Assert-Signed "$PgBin\postgres.exe" 'EnterpriseDB|PostgreSQL'
if (-not (Test-Path "$pgData\PG_VERSION")) {
    if (Test-Path $pgData) {
        if (Get-ChildItem $pgData -Force) { Stop-WithError "$pgData co du lieu nhung khong phai database PostgreSQL. Kiem tra roi xoa bang tay." }
        Remove-Item $pgData -Force
    }
    # initdb tu bo quyen Administrators khi chay, nen tep mat khau tam dat trong TEMP cua nguoi dang chay script.
    $pwFile = [IO.Path]::GetTempFileName()
    Write-Utf8NoBom $pwFile $cfg.PG_SUPERUSER_PASSWORD
    try {
        # Gio UTC giong ban Docker; sap xep chu theo ICU.
        Invoke-Native "$PgBin\initdb.exe" @('-D', $pgData, '-U', 'postgres', "--pwfile=$pwFile", '-A', 'scram-sha-256',
            '-E', 'UTF8', '--locale-provider=icu', '--icu-locale=und', '--locale=C')
    } finally {
        Remove-Item $pwFile -Force -ErrorAction SilentlyContinue
    }
    $conf = Join-Path $pgData 'postgresql.conf'
    Add-Content -Path $conf -Value "`r`ninclude_if_exists = 'seedgw.conf'" -Encoding ASCII
}
# May 16 GB RAM, 8 vCPU (nang 02/12/2026) dung chung web, worker, Redis, MinIO: bo nho dem database 2 GB.
# Web va worker moi tien trinh toi da 20 ket noi (connection_limit trong DATABASE_URL), con du so voi 100.
Write-Utf8NoBom (Join-Path $pgData 'seedgw.conf') @"
listen_addresses = '127.0.0.1'
port = 5432
max_connections = 100
shared_buffers = 2GB
effective_cache_size = 8GB
work_mem = 16MB
maintenance_work_mem = 512MB
timezone = 'UTC'
log_timezone = 'UTC'
logging_collector = on
log_rotation_age = 1d
log_rotation_size = 20MB
"@
Grant-Access $pgData $ServiceAccount 'F'
if (-not (Get-Service seedgw-postgres -ErrorAction SilentlyContinue)) {
    Invoke-Native "$PgBin\pg_ctl.exe" @('register', '-N', 'seedgw-postgres', '-U', $ServiceAccount, '-D', $pgData, '-S', 'auto', '-w')
}
Start-Service seedgw-postgres
$env:PGPASSWORD = $cfg.PG_SUPERUSER_PASSWORD
$psql = "$PgBin\psql.exe"
$base = @('-h', '127.0.0.1', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-tAc')
$hasRole = (Get-NativeOutput $psql ($base + "SELECT 1 FROM pg_roles WHERE rolname = 'seedgw'")) -eq '1'
if (-not $hasRole) {
    Invoke-Native $psql ($base + "CREATE ROLE seedgw LOGIN PASSWORD '$($cfg.POSTGRES_PASSWORD)'") | Out-Null
} else {
    Invoke-Native $psql ($base + "ALTER ROLE seedgw PASSWORD '$($cfg.POSTGRES_PASSWORD)'") | Out-Null
}
$hasDb = (Get-NativeOutput $psql ($base + "SELECT 1 FROM pg_database WHERE datname = 'seedgw'")) -eq '1'
if (-not $hasDb) { Invoke-Native $psql ($base + 'CREATE DATABASE seedgw OWNER seedgw') | Out-Null }
Remove-Item Env:PGPASSWORD
Write-Host "  $(& "$PgBin\postgres.exe" --version), database seedgw san sang"

# ---------------------------------------------------------------- Redis
Write-Step 'Redis'
$redisDir = Join-Path $P.Tools 'redis'
if (-not (Test-Path "$redisDir\redis-server.exe")) {
    $zip = Get-Download $Versions.RedisUrl $Versions.RedisZip $Versions.RedisSha
    $tmp = Join-Path $P.Tools 'redis-extract'
    if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
    Expand-Zip $zip $tmp
    $server = Get-ChildItem $tmp -Recurse -Filter 'redis-server.exe' | Select-Object -First 1
    if (-not $server) { throw 'Khong thay redis-server.exe trong tep zip.' }
    Move-Item $server.DirectoryName $redisDir
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
$redisConf = Join-Path $P.Config 'redis.conf'
# Ban Redis msys2 hieu sai duong dan dang C:/...; chay trong C:\SeedGW\config va dung duong dan tuong doi.
$redisData = '../data/redis'
Write-Utf8NoBom $redisConf @"
bind 127.0.0.1
protected-mode yes
port 6379
requirepass $($cfg.REDIS_PASSWORD)
dir $redisData
appendonly yes
appendfsync everysec
save 900 1
save 300 100
# BullMQ can giu khoa viec, khong duoc xoa khoa khi day bo nho.
maxmemory 512mb
maxmemory-policy noeviction
"@
Grant-Access (Join-Path $P.Data 'redis') $ServiceAccount 'M'
Grant-Access $P.Logs $ServiceAccount 'M'
Install-SeedService -Id 'seedgw-redis' -DisplayName 'SeedGW Redis' -Executable "$redisDir\redis-server.exe" `
    -Arguments 'redis.conf' -WorkingDirectory $P.Config
Start-Service seedgw-redis
Start-Sleep -Seconds 3
$env:REDISCLI_AUTH = $cfg.REDIS_PASSWORD
$pong = Get-NativeOutput "$redisDir\redis-cli.exe" @('-h', '127.0.0.1', '-p', '6379', 'PING')
Remove-Item Env:REDISCLI_AUTH
if ($pong -ne 'PONG') { Stop-WithError "Redis khong tra loi (xem $($P.Logs)\seedgw-redis.err.log)." }
Write-Host "  $(Get-NativeOutput "$redisDir\redis-server.exe" @('--version'))"

# ---------------------------------------------------------------- MinIO
Write-Step 'MinIO'
$minioExe = Join-Path $P.Tools 'minio\minio.exe'
if (-not (Test-Path $minioExe)) {
    $buildRoot = Join-Path $P.Tools 'go-build'
    New-Item -ItemType Directory -Force $buildRoot | Out-Null
    $goExe = Join-Path $buildRoot 'go\bin\go.exe'
    if (-not (Test-Path $goExe)) { Expand-Zip (Get-Download $Versions.GoUrl $Versions.GoZip $Versions.GoSha) $buildRoot }
    $src = Join-Path $buildRoot 'minio-src'
    if (-not (Test-Path "$src\go.mod")) {
        Invoke-Native git.exe @('clone', '--depth', '1', '--branch', $Versions.MinioTag, 'https://github.com/minio/minio.git', $src)
    }
    $env:GOPATH = Join-Path $buildRoot 'gopath'
    $env:GOCACHE = Join-Path $buildRoot 'gocache'
    $env:GOTOOLCHAIN = 'local'
    $env:CGO_ENABLED = '0'
    Write-Host '  Dang build MinIO (5 den 15 phut)...'
    # Thong tin phien ban gan vao minio.exe, giong Makefile cua MinIO.
    Push-Location $src
    try { $ldflags = Get-NativeOutput $goExe @('run', 'buildscripts/gen-ldflags.go') } finally { Pop-Location }
    if (-not $ldflags) { throw 'Khong tao duoc ldflags cho MinIO.' }
    New-Item -ItemType Directory -Force (Split-Path $minioExe) | Out-Null
    Invoke-Native $goExe @('build', '-trimpath', '-ldflags', $ldflags, '-o', $minioExe) -WorkingDirectory $src
    # Thu muc build nang vai GB, khong can nua.
    Remove-Item $buildRoot -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Utf8NoBom $MinioEnvFile @"
MINIO_ROOT_USER=$($cfg.MINIO_ROOT_USER)
MINIO_ROOT_PASSWORD=$($cfg.MINIO_ROOT_PASSWORD)
"@
Protect-SecretFolder $P.Config
Grant-Access (Join-Path $P.Data 'minio') $ServiceAccount 'M'
Install-SeedService -Id 'seedgw-minio' -DisplayName 'SeedGW MinIO' -Executable $minioExe `
    -Arguments "server `"$(Join-Path $P.Data 'minio')`" --address 127.0.0.1:9000 --console-address 127.0.0.1:9001" `
    -Environment @{ MINIO_CONFIG_ENV_FILE = $MinioEnvFile; MINIO_BROWSER_REDIRECT = 'off' } -WorkingDirectory (Split-Path $minioExe)
Start-Service seedgw-minio
Wait-Http 'http://127.0.0.1:9000/minio/health/live' 60 | Out-Null
Write-Host "  $(& $minioExe --version | Select-Object -First 1)"

Start-DependentServices

Write-Step 'Xong phan cai may'
Get-Service seedgw-* | Format-Table Name, Status, StartType -AutoSize
Write-Host 'Buoc tiep: deploy\windows-test\trien-khai.ps1 -Source <thu muc ma nguon> -Seed'
