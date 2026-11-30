# Doi dia chi nguoi dung mo SeedGW (AUTH_URL, S3_PUBLIC_ENDPOINT trong seedgw.env), cau hinh IIS theo dia chi do,
# roi bat lai web, worker. Chay lai an toan.
#
#   Ten mien, chi mo tren chinh may chu nay (file hosts + chung chi tu ky duoc may nay tin):
#     powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\doi-dia-chi.ps1 -Url https://seedgw.vinaseed.com.vn -ChiMayNay
#   IP, cac may trong mang noi bo (chung chi tu ky, may khac cai tep .cer hoac bam qua canh bao):
#     powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\doi-dia-chi.ps1 -Url https://10.10.8.44
#   Ten mien that ra Internet (DNS cong khai + chung chi Let's Encrypt, xem cap-https.ps1). Khong them -ChiMayNay,
#   vi tham so do gan lai chung chi tu ky thay cho chung chi Let's Encrypt:
#     powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\doi-dia-chi.ps1 -Url https://seedgw.vinaseed.com.vn
#
# Luon dung https: trinh duyet chi cho dung crypto.subtle, crypto.randomUUID tren HTTPS (hoac localhost); Next.js
# can crypto.subtle moi lan chuyen trang, chay http://<IP> thi vua dang nhap xong da ra trang "Da xay ra loi".
#
# Chung chi tu ky: Local Computer > Personal, ten "SeedGW TEST <dia chi>", han 2 nam; tep khoa cong khai .cer o
# C:\SeedGW\chung-chi. -ChiMayNay mac dinh them chung chi vao Trusted Root cua may nay (bo qua: -KhongTinChungChi).

param(
    [Parameter(Mandatory = $true)][string]$Url,
    [string]$SiteName = 'SeedGWTEST',
    # Ten mien chi dung tren may nay: them vao file hosts tro ve 127.0.0.1, chung chi tu ky cho ten mien.
    [switch]$ChiMayNay,
    # Them chung chi tu ky vao Trusted Root cua may nay (mac dinh co khi -ChiMayNay).
    [switch]$TinChungChiTrenMayNay,
    [switch]$KhongTinChungChi
)

. "$PSScriptRoot\common.ps1"
Assert-Admin
Import-Module WebAdministration

$uri = [Uri]$Url.TrimEnd('/')
if ($uri.Scheme -notin 'http', 'https' -or $uri.AbsolutePath -ne '/' -or -not $uri.IsDefaultPort) {
    Stop-WithError "Dia chi phai dang https://ten-mien-hoac-IP (cong mac dinh, khong co duong dan): $Url"
}
$hostName = $uri.Host
$isIp = $uri.HostNameType -eq 'IPv4'
$base = "$($uri.Scheme)://$hostName"
if ($uri.Scheme -eq 'http') {
    Write-Host '  CHU Y: dung http thi sau khi dang nhap trang bao loi (trinh duyet tat crypto.subtle). Nen dung https.' -ForegroundColor Yellow
}
if (-not $site) { $site = Get-Website -Name $SiteName -ErrorAction SilentlyContinue }
if (-not $site) { Stop-WithError "Khong thay site IIS ten $SiteName." }
$trust = ($ChiMayNay -and -not $KhongTinChungChi) -or $TinChungChiTrenMayNay

function Get-SeedSelfSignedCert([string]$Name, [bool]$IsIp) {
    $friendly = "SeedGW TEST $Name"
    $cert = Get-ChildItem Cert:\LocalMachine\My | Where-Object { $_.FriendlyName -eq $friendly -and $_.NotAfter -gt (Get-Date).AddDays(30) } |
        Sort-Object NotAfter -Descending | Select-Object -First 1
    if (-not $cert) {
        $san = if ($IsIp) { "IPAddress=$Name" } else { "DNS=$Name" }
        $cert = New-SelfSignedCertificate -Subject "CN=$Name" -FriendlyName $friendly `
            -TextExtension @("2.5.29.17={text}$san") -CertStoreLocation Cert:\LocalMachine\My `
            -KeyAlgorithm RSA -KeyLength 2048 -HashAlgorithm SHA256 -NotAfter (Get-Date).AddYears(2)
    }
    return $cert
}

# Bo binding https cua dia chi khac (dang ky chung chi trong HTTP.sys cung duoc go theo binding).
function Remove-OtherBindings([string]$KeepHost, [bool]$KeepIsIp) {
    foreach ($b in @(Get-WebBinding -Name $SiteName)) {
        $parts = $b.bindingInformation.Split(':')   # ip:port:host
        $bIp = $parts[0]; $bPort = $parts[1]; $bHost = $parts[2]
        $isIpBinding = ($bIp -ne '*' -and -not $bHost)
        $isOurs = ($KeepIsIp -and $isIpBinding -and $bIp -eq $KeepHost) -or (-not $KeepIsIp -and $bHost -eq $KeepHost)
        # Chi go binding do script nay tao: binding theo IP (khong ten) va binding https theo ten khac.
        if ($isOurs) { continue }
        if ($isIpBinding -or ($b.protocol -eq 'https')) {
            Write-Host "  Go binding cu: $($b.protocol) $($b.bindingInformation)"
            if ($b.protocol -eq 'https') {
                if ($isIpBinding) { & netsh.exe http delete sslcert "ipport=$bIp`:$bPort" | Out-Null }
                else { & netsh.exe http delete sslcert "hostnameport=$bHost`:$bPort" | Out-Null }
            }
            Remove-WebBinding -Name $SiteName -Protocol $b.protocol -BindingInformation $b.bindingInformation
        }
    }
}

Write-Step "Dat AUTH_URL, S3_PUBLIC_ENDPOINT = $base"
$lines = Get-Content -Path $EnvFile -Encoding UTF8
$found = @{}
$lines = foreach ($line in $lines) {
    if ($line -match '^\s*(AUTH_URL|S3_PUBLIC_ENDPOINT)\s*=') { $found[$Matches[1]] = $true; "$($Matches[1])=$base" } else { $line }
}
foreach ($key in 'AUTH_URL', 'S3_PUBLIC_ENDPOINT') { if (-not $found[$key]) { $lines += "$key=$base" } }
Write-Utf8NoBom $EnvFile (($lines -join "`r`n") + "`r`n")

if ($ChiMayNay) {
    if ($isIp) { Stop-WithError '-ChiMayNay dung cho ten mien, khong dung cho IP.' }
    Write-Step "File hosts: $hostName -> 127.0.0.1 (chi may nay)"
    $hostsPath = "$env:windir\System32\drivers\etc\hosts"
    $hostsBackup = "$hostsPath.truoc-seedgw"
    if (-not (Test-Path $hostsBackup)) { Copy-Item $hostsPath $hostsBackup; Write-Host "  Sao luu: $hostsBackup" }
    $escaped = [regex]::Escape($hostName)
    $kept = @(Get-Content $hostsPath -Encoding ASCII | Where-Object { $_ -notmatch "^\s*[0-9a-fA-F:.]+\s+$escaped(\s|$)" })
    $kept += "127.0.0.1`t$hostName`t# SeedGW, them boi deploy/windows-test/doi-dia-chi.ps1"
    Write-FileWithRetry $hostsPath $kept
    Invoke-Native ipconfig.exe @('/flushdns') | Out-Null
}

Write-Step "IIS site $SiteName cho $hostName"
Remove-OtherBindings $hostName $isIp
if ($isIp) {
    if (-not (Get-WebBinding -Name $SiteName -Protocol http -IPAddress $hostName -Port 80 -HostHeader '')) {
        New-WebBinding -Name $SiteName -Protocol http -IPAddress $hostName -Port 80 -HostHeader ''
    }
} elseif (-not (Get-WebBinding -Name $SiteName -Protocol http -Port 80 -HostHeader $hostName)) {
    New-WebBinding -Name $SiteName -Protocol http -Port 80 -HostHeader $hostName
}

$selfSigned = $uri.Scheme -eq 'https' -and ($isIp -or $ChiMayNay)
if ($selfSigned) {
    Write-Step "Chung chi tu ky cho $hostName"
    $cert = Get-SeedSelfSignedCert $hostName $isIp
    Write-Host "  $($cert.Subject), het han $($cert.NotAfter.ToString('yyyy-MM-dd')), $($cert.Thumbprint)"
    $certDir = Join-Path $SeedRoot 'chung-chi'
    New-Item -ItemType Directory -Force $certDir | Out-Null
    $cerFile = Join-Path $certDir "seedgw-test-$hostName.cer"
    Export-Certificate -Cert $cert -FilePath $cerFile -Type CERT | Out-Null
    Write-Host "  Tep khoa cong khai (cai vao may khac neu can): $cerFile"
    if ($trust) {
        if (-not (Get-ChildItem Cert:\LocalMachine\Root | Where-Object Thumbprint -eq $cert.Thumbprint)) {
            Import-Certificate -FilePath $cerFile -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
        }
        Write-Host '  Da them vao Trusted Root cua may nay: trinh duyet tren may chu khong canh bao.'
    }
    if ($isIp) {
        if (-not (Get-WebBinding -Name $SiteName -Protocol https -IPAddress $hostName -Port 443)) {
            New-WebBinding -Name $SiteName -Protocol https -IPAddress $hostName -Port 443 -HostHeader '' -SslFlags 0
        }
        (Get-WebBinding -Name $SiteName -Protocol https -IPAddress $hostName -Port 443).AddSslCertificate($cert.Thumbprint, 'My')
    } else {
        if (-not (Get-WebBinding -Name $SiteName -Protocol https -Port 443 -HostHeader $hostName)) {
            New-WebBinding -Name $SiteName -Protocol https -Port 443 -HostHeader $hostName -SslFlags 1
        }
        (Get-WebBinding -Name $SiteName -Protocol https -Port 443 -HostHeader $hostName).AddSslCertificate($cert.Thumbprint, 'My')
    }
}

# Ghi lai web.config, mo tuong lua; ten mien that thi cau-hinh-iis tu tim chung chi Let's Encrypt / .pfx da co.
Write-Step 'Cau hinh IIS (web.config, ARR, tuong lua)'
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$PSScriptRoot\cau-hinh-iis.ps1" -SiteName $SiteName -HostName $hostName | Out-Null
if ($LASTEXITCODE -ne 0) { Stop-WithError 'cau-hinh-iis.ps1 loi, chay rieng de xem chi tiet.' }

Write-Step 'Bat lai web, worker'
Restart-Service seedgw-web, seedgw-worker
$health = Wait-Http 'http://127.0.0.1:3000/api/health' 120 -Check { param($r) $r.Content -match '"status":"ok"' }
Write-Host "  web: $($health.Content)" -ForegroundColor Green

Write-Step "Kiem tra $base qua IIS"
# Chung chi tu ky chua duoc tin (may khac, IP) thi bo qua kiem tra chung chi (-k) cho lan goi thu.
$curlArgs = @('-s', '-o', 'NUL', '-w', '%{http_code}')
if ($selfSigned -and -not $trust) { $curlArgs += '-k' }
$code = Get-NativeOutput curl.exe ($curlArgs + "$base/api/health")
if ($code -eq '200') { Write-Host "  $base/api/health -> 200" -ForegroundColor Green }
else { Write-Host "  $base/api/health -> $code (xem C:\SeedGW\logs\seedgw-web.err.log)" -ForegroundColor Yellow }
$redirect = Get-NativeOutput curl.exe @('-s', '-o', 'NUL', '-w', '%{http_code} %{redirect_url}', "http://$hostName/login")
Write-Host "  http://$hostName/login -> $redirect"
Write-Host ''
Write-Host "Mo trinh duyet: $base" -ForegroundColor Cyan
