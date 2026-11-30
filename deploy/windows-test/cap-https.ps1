# Xin chung chi HTTPS mien phi Let's Encrypt cho seedgw.vinaseed.com.vn va gan vao IIS (win-acme, tu gia han).
# 30/11/2026: may nay la may chu Production (quyet dinh 35), ten mien mac dinh doi tu seedgwtest sang seedgw.
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\cap-https.ps1 -DongYDieuKhoanLetsEncrypt
# Tuy chon: -Email ban@vinaseed.com.vn (Let's Encrypt luu email cho tai khoan ACME).
#
# Dieu kien truoc khi chay (Let's Encrypt goi tu Internet vao http://<ten mien>/.well-known/acme-challenge/):
#   1. Cloudflare > DNS: ban ghi A <ten con> -> IP cong khai cua cong ty, Proxy status = DNS only (may xam).
#   2. Router/tuong lua cong ty: chuyen cong 80 va 443 tu IP cong khai do ve may nay.
# -DongYDieuKhoanLetsEncrypt nghia la nguoi chay dong y Let's Encrypt Subscriber Agreement:
#   https://letsencrypt.org/repository/
#
# win-acme tu tao lich gia han (Task Scheduler "win-acme renew"), chung chi 90 ngay, gia han truoc khoang 30 ngay.

param(
    [string]$SiteName = 'SeedGWTEST',
    [string]$HostName = 'seedgw.vinaseed.com.vn',
    [string]$Email,
    [switch]$DongYDieuKhoanLetsEncrypt
)

. "$PSScriptRoot\common.ps1"
Assert-Admin

if (-not $DongYDieuKhoanLetsEncrypt) {
    Stop-WithError 'Can them -DongYDieuKhoanLetsEncrypt (dong y Let''s Encrypt Subscriber Agreement, https://letsencrypt.org/repository/).'
}

$WinAcme = @{
    Zip = 'win-acme.v2.4.1.2444.x64.pluggable.zip'
    Url = 'https://github.com/win-acme/win-acme/releases/download/v2.4.1/win-acme.v2.4.1.2444.x64.pluggable.zip'
    Sha = '2faa095ea5264191a219b6935d56e59e2ef6153ab651d919e009ecfe72371630'
}

Write-Step "Kiem tra DNS cong khai cua $HostName"
$public = Resolve-DnsName $HostName -Server 8.8.8.8 -DnsOnly -ErrorAction SilentlyContinue | Where-Object Type -eq 'A'
if (-not $public) { Stop-WithError "$HostName chua co ban ghi A tren DNS cong khai. Tao ban ghi tren Cloudflare (DNS only) truoc." }
$ips = $public.IPAddress
Write-Host "  $HostName -> $($ips -join ', ')"
$cloudflareRanges = '^(104\.(1[6-9]|2[0-7])\.|172\.(6[4-9]|7[01])\.|162\.15[89]\.|188\.114\.(9[6-9]|10[0-9]|11[01])\.)'
if ($ips | Where-Object { $_ -match $cloudflareRanges }) {
    Stop-WithError 'Ban ghi dang bat proxy Cloudflare (may cam). Doi sang DNS only (may xam) de nguoi dung ket noi thang vao may nay.'
}

Write-Step 'win-acme'
$dir = Join-Path $P.Tools 'win-acme'
$wacs = Join-Path $dir 'wacs.exe'
if (-not (Test-Path $wacs)) {
    $zip = Get-Download $WinAcme.Url $WinAcme.Zip $WinAcme.Sha
    Expand-Zip $zip $dir
}
Write-Host "  $wacs"

Import-Module WebAdministration
$site = Get-Website -Name $SiteName -ErrorAction SilentlyContinue
if (-not $site) { Stop-WithError "Khong thay site IIS ten $SiteName." }

Write-Step "Xin chung chi Let's Encrypt cho $HostName"
# Xac minh http-01 bang 'selfhosting': win-acme tu nhan /.well-known/acme-challenge/ tren cong 80 qua HTTP.sys,
# dung truoc IIS. Khong dung kieu dat tep vao thu muc site vi IIS khoa muc 'handlers' (loi 500.19).
$wacsArgs = @('--source', 'iis', '--siteid', "$($site.id)", '--host', $HostName,
    '--validationmode', 'http-01', '--validation', 'selfhosting',
    '--installation', 'iis', '--accepttos', '--closeonfinish')
if ($Email) { $wacsArgs += @('--emailaddress', $Email) }
Invoke-Native $wacs $wacsArgs -WorkingDirectory $dir

Write-Step 'Bat chuyen HTTP sang HTTPS'
& "$PSScriptRoot\cau-hinh-iis.ps1" -SiteName $SiteName -HostName $HostName
Write-Host ''
Write-Host "Neu dia chi ung dung chua la https://$HostName thi doi (KHONG them -ChiMayNay: tham so do gan lai chung chi tu ky):"
Write-Host "  .\deploy\windows-test\doi-dia-chi.ps1 -Url https://$HostName"
Write-Host "Kiem tra tu dien thoai di 4G: https://$HostName/api/health"
