# Trien khai (hoac cap nhat) SeedGW TEST tren Windows Server tu mot thu muc ma nguon.
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\trien-khai.ps1 -Source C:\inetpub\wwwroot\SeedGW-main
# Lan dau them -Seed de tao quyen, vai tro va tai khoan mau (mat khau la SEED_PASSWORD trong seedgw.env).
#
# Cach lam giong ban Docker (deploy/docker/Dockerfile):
#   1. Chep ma nguon vao C:\SeedGW\releases\<ngay gio>\repo (bo node_modules, .env).
#   2. pnpm install chi cho web, worker, db; next build ban standalone.
#   3. prisma migrate deploy (truoc khi doi ban web).
#   4. Dung web, worker -> tro C:\SeedGW\current sang ban moi -> bat lai -> cho /api/health ra "ok".
#      Khong len thi tu quay ve ban truoc.
#   5. Giu $Keep ban gan nhat de quay lai nhanh.

param(
    [Parameter(Mandatory = $true)][string]$Source,
    [switch]$Seed,
    [int]$Keep = 3,
    [string]$Version
)

. "$PSScriptRoot\common.ps1"
Assert-Admin

$Source = (Resolve-Path $Source).Path
if (-not (Test-Path "$Source\pnpm-lock.yaml")) { Stop-WithError "Khong thay pnpm-lock.yaml trong $Source, day chua phai thu muc goc ma nguon." }
if (-not (Test-Path $EnvFile)) { Stop-WithError "Chua co $EnvFile. Chay cai-dat-may.ps1 truoc." }
foreach ($svc in 'seedgw-postgres', 'seedgw-redis', 'seedgw-minio') {
    $s = Get-Service $svc -ErrorAction SilentlyContinue
    if (-not $s) { Stop-WithError "Chua co dich vu $svc. Chay cai-dat-may.ps1 truoc." }
    if ($s.Status -ne 'Running') { Start-Service $svc }
}
Update-SessionPath
$env:COREPACK_ENABLE_DOWNLOAD_PROMPT = '0'
$pnpm = "$NodeDir\pnpm.cmd"

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
if (-not $Version) {
    $sha = ''
    if ((Test-Path "$Source\.git") -and (Get-Command git.exe -ErrorAction SilentlyContinue)) {
        $sha = Get-NativeOutput git.exe @('-C', $Source, 'rev-parse', '--short', 'HEAD')
    }
    $Version = if ($sha) { "test-$stamp-$sha" } else { "test-$stamp" }
}
$release = Join-Path $P.Releases $stamp
$repo = Join-Path $release 'repo'

Write-Step "Ban $Version -> $release"
# Ban moi ke thua quyen cua thu muc releases: NetworkService sua duoc (Next ghi bo dem vao .next\cache).
& icacls.exe $P.Releases /grant "${ServiceAccount}:(OI)(CI)M" /Q | Out-Null
New-Item -ItemType Directory -Force $repo | Out-Null
& robocopy.exe $Source $repo /E /NFL /NDL /NJH /NJS /NP /R:1 /W:1 `
    /XD node_modules .next .turbo .git .design docs dist /XF .env '*.env' '.env.*' | Out-Null
if ($LASTEXITCODE -ge 8) { Stop-WithError "Chep ma nguon loi (robocopy $LASTEXITCODE)." }
Copy-Item "$Source\.env.example" "$repo\.env.example" -ErrorAction SilentlyContinue

Write-Step 'pnpm install (web, worker, db)'
# Dung copy thay vi hardlink tu store cua Administrator de tai khoan dich vu NetworkService luon doc duoc node_modules.
Invoke-Native $pnpm @('install', '--frozen-lockfile', '--config.package-import-method=copy', '--filter', '@seedgw/web...', '--filter', '@seedgw/worker...', '--filter', '@seedgw/db...') -WorkingDirectory $repo

Write-Step 'next build'
# Gia tri tam chi cho buoc build, giong Dockerfile. Bien that nap tu seedgw.env khi chay.
$env:AUTH_SECRET = 'build-only'
$env:DATABASE_URL = 'postgresql://build:build@localhost:5432/build'
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:APP_VERSION = $Version
try {
    Invoke-Native $pnpm @('--filter', '@seedgw/web', 'exec', 'next', 'build') -WorkingDirectory $repo
} finally {
    Remove-Item Env:AUTH_SECRET, Env:DATABASE_URL -ErrorAction SilentlyContinue
}
$standalone = Join-Path $repo 'apps\web\.next\standalone'
if (-not (Test-Path "$standalone\apps\web\server.js")) { Stop-WithError "Build xong nhung khong thay $standalone\apps\web\server.js" }
# Next tren Windows tao mot so symlink tro toi THU MUC duoi dang symlink TEP (postcss, sharp, styled-jsx...),
# Windows tu choi doc (EPERM). Tao lai thanh symlink thu muc, giu duong dan tuong doi.
$fixed = 0
Get-ChildItem $standalone -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.LinkType -ne 'SymbolicLink' -or $_.PSIsContainer) { return }
    $target = @($_.Target)[0]
    $parent = Split-Path $_.FullName -Parent
    $resolved = [IO.Path]::GetFullPath((Join-Path $parent $target))
    if (Test-Path -LiteralPath $resolved -PathType Container) {
        [IO.File]::Delete($_.FullName)
        cmd.exe /c mklink /D "$($_.FullName)" "$target" | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Khong tao lai duoc symlink $($_.FullName)" }
        $fixed++
    }
}
Write-Host "  Sua $fixed symlink thu muc trong ban standalone"
& robocopy.exe "$repo\apps\web\.next\static" "$standalone\apps\web\.next\static" /E /NFL /NDL /NJH /NJS /NP | Out-Null
& robocopy.exe "$repo\apps\web\public" "$standalone\apps\web\public" /E /NFL /NDL /NJH /NJS /NP | Out-Null
Write-Utf8NoBom (Join-Path $release 'release.env') "APP_VERSION=$Version`r`n"

Write-Step 'Migration database'
Import-EnvFile $EnvFile | Out-Null
Invoke-Native $pnpm @('--filter', '@seedgw/db', 'exec', 'prisma', 'migrate', 'deploy') -WorkingDirectory $repo

if ($Seed) {
    Write-Step 'Tao du lieu mau (quyen, vai tro, tai khoan mau)'
    # seed.ts tu choi chay khi NODE_ENV=production.
    $env:NODE_ENV = 'development'
    try {
        Invoke-Native $pnpm @('--filter', '@seedgw/db', 'exec', 'tsx', 'prisma/seed.ts') -WorkingDirectory $repo
    } finally {
        Remove-Item Env:NODE_ENV -ErrorAction SilentlyContinue
    }
}

Write-Step 'Doi sang ban moi'
$previous = $null
if (Test-Path $P.Current) { $previous = (Get-Item $P.Current).Target | Select-Object -First 1 }
foreach ($svc in 'seedgw-web', 'seedgw-worker') {
    if (Get-Service $svc -ErrorAction SilentlyContinue) { Stop-Service $svc -Force }
}

function Set-CurrentRelease([string]$Target) {
    # rmdir chi xoa diem noi (junction), khong dong vao noi dung ban cu.
    if (Test-Path $P.Current) { cmd.exe /c rmdir "$($P.Current)" | Out-Null }
    New-Item -ItemType Junction -Path $P.Current -Target $Target | Out-Null
}
Set-CurrentRelease $release

$envArgs = "--env-file=`"$EnvFile`" --env-file=`"$($P.Current)\release.env`""
Install-SeedService -Id 'seedgw-web' -DisplayName 'SeedGW Web' -Executable $NodeExe `
    -Arguments "$envArgs apps\web\server.js" `
    -WorkingDirectory "$($P.Current)\repo\apps\web\.next\standalone" `
    -Environment @{ NODE_ENV = 'production'; PORT = '3000'; HOSTNAME = '127.0.0.1'; NEXT_TELEMETRY_DISABLED = '1' } `
    -DependsOn @('seedgw-postgres', 'seedgw-redis', 'seedgw-minio')
Install-SeedService -Id 'seedgw-worker' -DisplayName 'SeedGW Worker' -Executable $NodeExe `
    -Arguments "$envArgs --import tsx src/index.ts" `
    -WorkingDirectory "$($P.Current)\repo\apps\worker" `
    -Environment @{ NODE_ENV = 'production' } `
    -DependsOn @('seedgw-postgres', 'seedgw-redis')

function Start-App {
    Start-Service seedgw-web, seedgw-worker
    Wait-Http 'http://127.0.0.1:3000/api/health' 180 -Check { param($r) $r.Content -match '"status":"ok"' }
}

try {
    $health = Start-App
    Start-Sleep -Seconds 5
    if ((Get-Service seedgw-worker).Status -ne 'Running') { throw 'Worker dung ngay sau khi bat, xem C:\SeedGW\logs\seedgw-worker.err.log' }
    Write-Host "  /api/health: $($health.Content)" -ForegroundColor Green
} catch {
    Write-Host "Ban moi khong len: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Log: C:\SeedGW\logs\seedgw-web.err.log, seedgw-worker.err.log'
    if ($previous -and (Test-Path $previous)) {
        Write-Host "Quay ve ban truoc: $previous" -ForegroundColor Yellow
        Stop-Service seedgw-web, seedgw-worker -Force -ErrorAction SilentlyContinue
        Set-CurrentRelease $previous
        try { Start-App | Out-Null; Write-Host '  Ban truoc da chay lai.' } catch { Write-Host "  Ban truoc cung khong len: $($_.Exception.Message)" -ForegroundColor Red }
    }
    exit 1
}

Write-Step "Giu $Keep ban gan nhat"
Get-ChildItem $P.Releases -Directory | Sort-Object Name -Descending | Select-Object -Skip $Keep | ForEach-Object {
    if ($_.FullName -ne $release) {
        Write-Host "  Xoa $($_.Name)"
        # rmdir /s khong di theo junction cua pnpm, chi xoa trong thu muc ban cu.
        cmd.exe /c rmdir /s /q "$($_.FullName)"
    }
}

Write-Step "Xong: $Version"
Get-Service seedgw-* | Format-Table Name, Status, StartType -AutoSize
