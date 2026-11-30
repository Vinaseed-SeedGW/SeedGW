# Dong bo hai chieu SEEDGW\Test va SEEDGW\Production voi GitHub. Task Scheduler chay 30 phut mot lan
# (cai bang scripts\cai-lich-dong-bo.ps1). Logic nam o git-dong-bo.sh, tep nay chi tim Git Bash,
# ghi nhat ky va hien thong bao khi can xu ly tay.
# File nay chi dung ky tu ASCII: PowerShell 5.1 doc tep khong BOM theo bang ma ANSI.

$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$logDir = Join-Path $env:LOCALAPPDATA 'SeedGW'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir 'dong-bo.log'
# Ban ghi day du lan chay gan nhat, de tim loi khi Task Scheduler chay an.
try { Start-Transcript -Path (Join-Path $logDir 'lan-chay-cuoi.txt') -Force | Out-Null } catch {}

function Write-SyncLog([string]$text) {
  $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  try { Add-Content -Path $log -Encoding UTF8 -Value "$stamp  $text" -ErrorAction Stop } catch { Write-Output "Khong ghi duoc nhat ky: $($_.Exception.Message)" }
  Write-Output "$stamp  $text"
}

function Show-SyncToast([string]$text) {
  try {
    [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
    [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
    $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
    $safe = [Security.SecurityElement]::Escape($text)
    $xml.LoadXml("<toast><visual><binding template='ToastGeneric'><text>SeedGW - dong bo GitHub</text><text>$safe</text></binding></visual></toast>")
    $appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
    $toast = New-Object Windows.UI.Notifications.ToastNotification $xml
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
  } catch {
    Write-SyncLog "Khong hien duoc thong bao: $($_.Exception.Message)"
  }
}

function Find-GitBash {
  $git = Get-Command git.exe -ErrorAction SilentlyContinue
  if ($git) {
    $dir = Split-Path $git.Source
    while ($dir) {
      $candidate = Join-Path $dir 'bin\bash.exe'
      if (Test-Path $candidate) { return $candidate }
      $parent = Split-Path $dir
      if ($parent -eq $dir) { break }
      $dir = $parent
    }
  }
  foreach ($p in @("$env:ProgramFiles\Git\bin\bash.exe", "$env:LOCALAPPDATA\Programs\Git\bin\bash.exe")) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

$bash = Find-GitBash
if (-not $bash) {
  Write-SyncLog 'LOI: khong tim thay Git Bash'
  Show-SyncToast 'Khong tim thay Git Bash, chua dong bo duoc.'
  exit 1
}

$script = Join-Path $PSScriptRoot 'git-dong-bo.sh'
if (-not (Test-Path $script)) {
  Write-SyncLog "LOI: khong thay $script (thu muc Test dang o nhanh cu?)"
  Show-SyncToast 'Khong thay tep dong bo trong thu muc Test.'
  exit 1
}

$output = & $bash $script sync 2>&1 | Out-String
$code = $LASTEXITCODE
$output = $output.Trim()

if ($output) { Write-SyncLog $output } else { Write-SyncLog 'Khong co gi moi, hai ben da khop.' }

# Chay 30 phut mot lan: chi hien thong bao khi van de khac lan truoc, khong nhac lai moi lan.
$stateFile = Join-Path $logDir 'dong-bo-loi-cuoi.txt'
$lastProblem = ''
if (Test-Path $stateFile) { $lastProblem = (Get-Content -Path $stateFile -Raw -Encoding UTF8).Trim() }
if ($code -ne 0) {
  if ($output -ne $lastProblem) {
    Show-SyncToast "Can xu ly tay. Xem nhat ky: $log"
    Set-Content -Path $stateFile -Encoding UTF8 -Value $output
  }
} elseif ($lastProblem) {
  Remove-Item -Path $stateFile -Force
}

# Giu nhat ky gon: qua 2000 dong thi chi giu 1000 dong cuoi.
$lines = Get-Content -Path $log -Encoding UTF8
if ($lines.Count -gt 2000) { $lines | Select-Object -Last 1000 | Set-Content -Path $log -Encoding UTF8 }

exit $code
