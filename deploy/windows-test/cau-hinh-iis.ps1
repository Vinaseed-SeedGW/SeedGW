# Cau hinh IIS lam cong vao cho SeedGW TEST (thay vai tro Caddy cua ban Docker). Chay lai an toan.
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\cau-hinh-iis.ps1
# Nguoi dung ket noi THANG vao may nay, IIS giu HTTPS. Chung chi:
#   - Let's Encrypt: chay cap-https.ps1 (tu goi lai script nay de bat chuyen HTTP sang HTTPS).
#   - Chung chi da co trong may (Personal hoac Web Hosting): chay lai script, tu tim theo ten mien.
#   - Co tep .pfx:  ... -File .\deploy\windows-test\cau-hinh-iis.ps1 -PfxPath D:\vinaseed.pfx   (script hoi mat khau pfx)
#   - Chi dinh:     ... -CertThumbprint <thumbprint>
#
# Script lam:
#   1. Cai IIS URL Rewrite va Application Request Routing (ARR) neu chua co.
#   2. Sao luu cau hinh IIS (appcmd add backup) truoc khi doi.
#   3. Bat proxy ARR: giu nguyen Host (link anh co chu ky), khong gom phan hoi (SSE), cho 10 phut.
#   4. Mo tuong lua cong 80 (Let's Encrypt xac minh, chuyen sang https) va 443.
#   5. Doi thu muc site sang C:\SeedGW\iis (chi chua web.config), ghi web.config.
#   6. Neu co chung chi: binding https (SNI), bat chuyen HTTP sang HTTPS.

param(
    [string]$SiteName = 'SeedGWTEST',
    [string]$HostName = 'seedgw.vinaseed.com.vn',
    [string]$CertThumbprint,
    [string]$PfxPath
)

. "$PSScriptRoot\common.ps1"
Assert-Admin

$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
if (-not (Test-Path $appcmd)) { Stop-WithError 'Chua cai IIS.' }

Write-Step 'IIS URL Rewrite, ARR'
$modules = @(
    @{ Key = 'URL Rewrite'; File = 'rewrite_amd64_en-US.msi'; Url = 'https://download.microsoft.com/download/1/2/8/128E2E22-C1B9-44A4-BE2A-5859ED1D4592/rewrite_amd64_en-US.msi' },
    @{ Key = 'Application Request Routing'; File = 'requestRouter_amd64.msi'; Url = 'https://download.microsoft.com/download/E/9/8/E9849D6A-020E-47E4-9FD0-A023E99B54EB/requestRouter_amd64.msi' }
)
foreach ($m in $modules) {
    if (Test-Path "HKLM:\SOFTWARE\Microsoft\IIS Extensions\$($m.Key)") { Write-Host "  $($m.Key): da co"; continue }
    $msi = Get-Download $m.Url $m.File
    Assert-Signed $msi 'Microsoft'
    Invoke-Installer msiexec.exe @('/i', $msi, '/qn', '/norestart')
    Write-Host "  $($m.Key): da cai"
}

Import-Module WebAdministration
$site = Get-Website -Name $SiteName -ErrorAction SilentlyContinue
if (-not $site) { Stop-WithError "Khong thay site IIS ten $SiteName." }

Write-Step 'Sao luu cau hinh IIS'
$backupName = "truoc-seedgw-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Invoke-Native $appcmd @('add', 'backup', $backupName) | Out-Null
Write-Host "  $backupName (hoan tac: $appcmd restore backup $backupName)"

Write-Step 'Bat proxy ARR'
Invoke-Native $appcmd @('set', 'config', '-section:system.webServer/proxy', '/enabled:True', '/preserveHostHeader:True',
    '/reverseRewriteHostInResponseHeaders:False', '/includePortInXForwardedFor:False', '/responseBufferLimit:0',
    '/timeout:00:10:00', '/arrResponseHeader:False', '/commit:apphost') | Out-Null
$allowed = Get-NativeOutput $appcmd @('list', 'config', $SiteName, '-section:system.webServer/rewrite/allowedServerVariables')
foreach ($var in 'HTTP_X_FORWARDED_PROTO', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_REAL_IP', 'RESPONSE_Cache_Control') {
    if ($allowed -notmatch $var) {
        Invoke-Native $appcmd @('set', 'config', $SiteName, '-section:system.webServer/rewrite/allowedServerVariables',
            "/+[name='$var']", '/commit:apphost') | Out-Null
    }
}

Write-Step 'Tuong lua: mo cong 80, 443 cho IIS'
# Bo quy tac cu cua ban qua Cloudflare (neu co).
Get-NetFirewallRule -DisplayName 'SeedGW HTTP 80 (Cloudflare, noi bo)' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
foreach ($rule in @(@{ Name = 'SeedGW HTTP 80'; Port = 80 }, @{ Name = 'SeedGW HTTPS 443'; Port = 443 })) {
    Get-NetFirewallRule -DisplayName $rule.Name -ErrorAction SilentlyContinue | Remove-NetFirewallRule
    New-NetFirewallRule -DisplayName $rule.Name -Direction Inbound -Protocol TCP -LocalPort $rule.Port -Action Allow -Profile Any | Out-Null
}
Write-Host '  Cong 80, 443 nhan moi IP. Database, Redis, MinIO, web chi nghe 127.0.0.1 nen khong lo ra ngoai.'
$off = Get-NetFirewallProfile | Where-Object { -not $_.Enabled }
if ($off) { Write-Host "  CHU Y: tuong lua Windows dang TAT o ho so $($off.Name -join ', ')." -ForegroundColor Yellow }

Write-Step 'Chung chi HTTPS'
if ($PfxPath) {
    $pfxPassword = Read-Host "Mat khau tep $PfxPath" -AsSecureString
    $imported = Import-PfxCertificate -FilePath $PfxPath -CertStoreLocation Cert:\LocalMachine\My -Password $pfxPassword
    $CertThumbprint = $imported.Thumbprint
}
$cert = $null
# win-acme (Let's Encrypt) luu chung chi o kho Web Hosting, chung chi nhap tay thuong o Personal (My).
$stores = 'WebHosting', 'My'
if ($CertThumbprint) {
    $thumb = $CertThumbprint -replace '\s', ''
    $cert = $stores | ForEach-Object { Get-Item "Cert:\LocalMachine\$_\$thumb" -ErrorAction SilentlyContinue } | Select-Object -First 1
    if (-not $cert) { Stop-WithError "Khong thay chung chi $CertThumbprint trong Local Computer > Web Hosting hoac Personal." }
} else {
    # Bo qua chung chi tu ky cho IP cua doi-dia-chi.ps1 (FriendlyName "SeedGW TEST <IP>"), khong dung cho ten mien.
    $cert = $stores | ForEach-Object { Get-ChildItem "Cert:\LocalMachine\$_" -ErrorAction SilentlyContinue } | Where-Object {
        $_.FriendlyName -notlike 'SeedGW TEST *' -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date) -and ($_.DnsNameList | Where-Object {
                $n = $_.Unicode
                $n -eq $HostName -or ($n.StartsWith('*.') -and $HostName.EndsWith($n.Substring(1)) -and
                    ($HostName.Split('.').Count -eq $n.Split('.').Count))
            })
    } | Sort-Object NotAfter -Descending | Select-Object -First 1
}
$https = $false
if ($cert) {
    Write-Host "  Dung chung chi $($cert.Subject), het han $($cert.NotAfter.ToString('yyyy-MM-dd')), $($cert.Thumbprint)"
    if (-not (Get-WebBinding -Name $SiteName -Protocol https -HostHeader $HostName -Port 443)) {
        New-WebBinding -Name $SiteName -Protocol https -Port 443 -HostHeader $HostName -SslFlags 1
    }
    $binding = Get-WebBinding -Name $SiteName -Protocol https -HostHeader $HostName -Port 443
    $storeName = Split-Path (Split-Path $cert.PSParentPath -NoQualifier) -Leaf
    $binding.AddSslCertificate($cert.Thumbprint, $storeName)
    $https = $true
} else {
    Write-Host "  Chua co chung chi cho $HostName`. Chay cap-https.ps1 de xin chung chi Let's Encrypt." -ForegroundColor Yellow
}
# Site da co binding https khac (vi du https://10.10.8.44 voi chung chi tu ky, doi-dia-chi.ps1): van chuyen http sang https.
if (-not $https -and (Get-WebBinding -Name $SiteName -Protocol https)) {
    Write-Host '  Site co binding https (theo IP): bat chuyen HTTP sang HTTPS.'
    $https = $true
}

Write-Step "Thu muc site -> $($P.IisSite)"
New-Item -ItemType Directory -Force $P.IisSite | Out-Null
$bucket = 'seedgw-photos'
if (Test-Path $EnvFile) { $b = (Read-EnvFile $EnvFile).S3_BUCKET; if ($b) { $bucket = $b } }
$config = (Get-Content -Path "$PSScriptRoot\web.config" -Raw -Encoding UTF8).
    Replace('__HTTPS_REDIRECT__', $(if ($https) { 'true' } else { 'false' })).
    Replace('__S3_BUCKET__', [regex]::Escape($bucket))
Write-Utf8NoBom (Join-Path $P.IisSite 'web.config') $config
& icacls.exe $P.IisSite /grant 'IIS_IUSRS:(OI)(CI)R' /Q | Out-Null
if ($site.PhysicalPath -ne $P.IisSite) {
    Write-Host "  Thu muc cu: $($site.PhysicalPath)"
    Set-ItemProperty "IIS:\Sites\$SiteName" -Name physicalPath -Value $P.IisSite
}

Write-Step 'Thu goi qua IIS'
try {
    $res = Invoke-WebRequest 'http://127.0.0.1/api/health' -UseBasicParsing -TimeoutSec 15 -Headers @{ Host = $HostName } -MaximumRedirection 0 -ErrorAction Stop
    Write-Host "  HTTP: $($res.StatusCode) $($res.Content)" -ForegroundColor Green
} catch {
    $code = $_.Exception.Response.StatusCode.value__
    if ($https -and $code -eq 301) { Write-Host '  HTTP: 301 chuyen sang HTTPS (dung).' -ForegroundColor Green }
    else { Write-Host "  HTTP chua thanh cong: $($_.Exception.Message)" -ForegroundColor Yellow }
}
Write-Host ''
Write-Host "Xong. Hoan tac: $appcmd restore backup $backupName"
