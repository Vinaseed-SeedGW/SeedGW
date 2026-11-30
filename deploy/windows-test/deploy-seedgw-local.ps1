# Deploy SeedGW tren may nay, mo bang https://seedgw.vinaseed.com.vn qua IIS (chi tren chinh may chu nay).
# Mot lenh, chay lai an toan (buoc nao da xong thi bo qua). Mo PowerShell bang "Run as administrator":
#
#   cd C:\inetpub\wwwroot\SeedGW-main
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\deploy-seedgw-local.ps1
#
# Tuy chon:
#   -BuildLai   build va trien khai lai tu ma nguon (khi co code moi). Lan dau tu build.
#   -Seed       tao quyen, vai tro, tai khoan mau (may moi, database trong).
#
# Cac buoc:
#   1. cai-dat-may.ps1      Node.js, Git, PostgreSQL, Redis, MinIO (bo qua phan da cai).
#   2. trien-khai.ps1       build web, worker, migration, bat dich vu (khi chua co ban nao hoac -BuildLai).
#   3. doi-dia-chi.ps1      file hosts, chung chi tu ky duoc may nay tin, binding IIS https cho ten mien,
#                           AUTH_URL = https://seedgw.vinaseed.com.vn, bat lai web, kiem tra.
# Mo tren may khac trong mang: can them ten mien vao hosts (hoac DNS noi bo) va cai tep .cer, xem README.

param(
    [string]$TenMien = 'seedgw.vinaseed.com.vn',
    [string]$SiteName = 'SeedGWTEST',
    [string]$Source = (Resolve-Path "$PSScriptRoot\..\..").Path,
    [switch]$BuildLai,
    [switch]$Seed
)

. "$PSScriptRoot\common.ps1"
Assert-Admin

function Invoke-Step([string]$Title, [string]$Script, [string[]]$Arguments = @()) {
    Write-Host ''
    Write-Host "############ $Title" -ForegroundColor Magenta
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot $Script) @Arguments
    if ($LASTEXITCODE -ne 0) { Stop-WithError "$Script loi (ma $LASTEXITCODE). Xem thong bao phia tren va C:\SeedGW\logs." }
}

$started = Get-Date
Invoke-Step '1/3 Cai dat may' 'cai-dat-may.ps1' @('-Domain', $TenMien)

$hasRelease = (Test-Path $P.Current) -and (Get-Service seedgw-web -ErrorAction SilentlyContinue)
if ($BuildLai -or -not $hasRelease) {
    $deployArgs = @('-Source', $Source)
    if ($Seed) { $deployArgs += '-Seed' }
    Invoke-Step '2/3 Build va trien khai' 'trien-khai.ps1' $deployArgs
} else {
    Write-Host ''
    Write-Host '############ 2/3 Build va trien khai: da co ban dang chay, bo qua (them -BuildLai de build lai).' -ForegroundColor Magenta
}

Invoke-Step "3/3 Dia chi https://$TenMien qua IIS" 'doi-dia-chi.ps1' @('-Url', "https://$TenMien", '-ChiMayNay', '-SiteName', $SiteName)

Write-Host ''
Write-Host "Xong sau $([int]((Get-Date) - $started).TotalMinutes) phut." -ForegroundColor Green
Write-Host "Mo trinh duyet tren may nay: https://$TenMien"
Write-Host "Tai khoan mau: ADMIN, QT001, KD001, CS001, QL001, LD001; mat khau = SEED_PASSWORD trong $EnvFile"
Get-Service seedgw-* | Format-Table Name, Status, StartType -AutoSize
