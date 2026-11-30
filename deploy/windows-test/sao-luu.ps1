# Sao luu SeedGW TEST: database (pg_dump dang custom) va kho anh MinIO. Giong deploy/staging/backup.sh.
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\sao-luu.ps1
# Dat lich moi dem 1:30 (Task Scheduler, chay bang SYSTEM):
#   ... -File .\deploy\windows-test\sao-luu.ps1 -DatLich
# Khoi phuc database: pg_restore --clean --if-exists -h 127.0.0.1 -U seedgw -d seedgw <tep .dump>
# Khoi phuc anh: dung dich vu seedgw-minio, robocopy <BackupDir>\anh-minio C:\SeedGW\data\minio /MIR, bat lai dich vu.

param(
    [string]$BackupDir = 'C:\SeedGW\backup',
    [int]$KeepDays = 14,
    [switch]$DatLich
)

. "$PSScriptRoot\common.ps1"
Assert-Admin

if ($DatLich) {
    # Chep script sang C:\SeedGW\tools de lich khong phu thuoc thu muc ma nguon.
    $dst = Join-Path $P.Tools 'scripts'
    New-Item -ItemType Directory -Force $dst | Out-Null
    Copy-Item "$PSScriptRoot\common.ps1", "$PSScriptRoot\sao-luu.ps1" $dst -Force
    $action = New-ScheduledTaskAction -Execute 'powershell.exe' `
        -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$dst\sao-luu.ps1`" -BackupDir `"$BackupDir`" -KeepDays $KeepDays"
    $trigger = New-ScheduledTaskTrigger -Daily -At '01:30'
    Register-ScheduledTask -TaskName 'SeedGW sao luu' -Action $action -Trigger $trigger -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
    Write-Host "Da dat lich 'SeedGW sao luu' luc 01:30 hang ngay, luu vao $BackupDir, giu $KeepDays ngay."
    exit 0
}

$cfg = Read-EnvFile $EnvFile
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$dbDir = Join-Path $BackupDir 'db'
$photoDir = Join-Path $BackupDir 'photos'
New-Item -ItemType Directory -Force $dbDir, $photoDir | Out-Null

$dump = Join-Path $dbDir "seedgw-$stamp.dump"
$env:PGPASSWORD = $cfg.POSTGRES_PASSWORD
try {
    Invoke-Native "$PgBin\pg_dump.exe" @('-h', '127.0.0.1', '-U', $cfg.POSTGRES_USER, '-d', $cfg.POSTGRES_DB, '-Fc', '-f', "$dump.partial")
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
Move-Item "$dump.partial" $dump -Force

# 30/11/2026: anh chep dong bo (robocopy /MIR) vao mot thu muc thay cho nen ca kho moi dem. Kho anh khi du nguoi
# khoang 40 GB, nen 14 ban moi dem se can khoang 560 GB. Anh qua 45 ngay bi xoa trong kho thi ban sao cung xoa theo,
# dung quy dinh luu anh 45 ngay (quyet dinh 22).
$photos = Join-Path $BackupDir 'anh-minio'
& robocopy.exe (Join-Path $P.Data 'minio') $photos /MIR /R:2 /W:5 /NP /NFL /NDL /NJH /NJS | Out-Null
# robocopy tra ma 0 den 7 la thanh cong, tu 8 tro len la loi.
if ($LASTEXITCODE -ge 8) { Stop-WithError "robocopy chep anh loi, ma $LASTEXITCODE" }

Get-ChildItem $BackupDir -Recurse -File -Filter '*.partial' | Remove-Item -Force
# Chi xoa ban cu trong db\ va photos\ (tep nen kieu cu); thu muc anh-minio la ban dong bo, khong xoa theo ngay.
Get-ChildItem $dbDir, $photoDir -Recurse -File | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } | Remove-Item -Force
# Log IIS khong tu xoa: giu 30 ngay.
Get-ChildItem 'C:\inetpub\logs\LogFiles' -Recurse -File -Filter '*.log' -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item -Force
Write-Host "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') Da sao luu: $dump, anh dong bo vao $photos"
