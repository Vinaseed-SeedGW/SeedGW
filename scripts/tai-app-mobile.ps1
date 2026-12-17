# Script PowerShell build, cap nhat va in ma QR tai app SeedGW cho iPhone (Che do nha phat trien) va Android (APK).
# Chay tu thu muc goc kho ma:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo qr
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo build -NenTang all -Ban test
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo dang-ky-iphone
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo ota -Ban test -ThongDiep "Nang cap giao dien app"

param(
    [ValidateSet('build', 'qr', 'dang-ky-iphone', 'ota')]
    [string]$CheDo = 'qr',

    [ValidateSet('all', 'ios', 'android')]
    [string]$NenTang = 'all',

    [ValidateSet('test', 'production')]
    [string]$Ban = 'test',

    [string]$ThongDiep = 'Nang cap giao dien app dong nhat Web app',

    [switch]$MoTrinhDuyet
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$MobileDir = Join-Path $RepoRoot 'apps\mobile'
$QrScript = Join-Path $RepoRoot 'scripts\in-ma-qr.mjs'
$HtmlOut = Join-Path $env:TEMP "seedgw-app-qr-$Ban.html"

$Profile = if ($Ban -eq 'production') { 'production' } else { 'thu-nghiem' }
$Channel = if ($Ban -eq 'production') { 'production' } else { 'thu-nghiem' }
$Environment = if ($Ban -eq 'production') { 'production' } else { 'preview' }
$AppLabel = if ($Ban -eq 'production') { 'SeedGW (Production)' } else { 'SeedGW Thu (Test)' }

function Write-Title([string]$Text) {
    Write-Host ''
    Write-Host "==> $Text" -ForegroundColor Cyan
}

function Invoke-Eas([string[]]$EasArgs, [switch]$CaptureJson) {
    Push-Location $MobileDir
    $oldVariant = $env:APP_VARIANT
    $env:APP_VARIANT = $Ban
    try {
        if ($CaptureJson) {
            $raw = & npx.cmd eas-cli @EasArgs 2>$null
            if ($LASTEXITCODE -ne 0) { return $null }
            return ($raw | Out-String).Trim()
        } else {
            & npx.cmd eas-cli @EasArgs
            if ($LASTEXITCODE -ne 0) { throw "Lenh eas-cli $($EasArgs -join ' ') thoat voi ma $LASTEXITCODE" }
        }
    } finally {
        if ($null -eq $oldVariant) { Remove-Item Env:APP_VARIANT -ErrorAction SilentlyContinue }
        else { $env:APP_VARIANT = $oldVariant }
        Pop-Location
    }
}

function Get-LatestBuildInfo([string]$Platform) {
    $jsonText = Invoke-Eas @('build:list', '--platform', $Platform, '--build-profile', $Profile, '--status', 'finished', '--limit', '1', '--json', '--non-interactive') -CaptureJson
    if (-not $jsonText) { return $null }
    try {
        $parsed = $jsonText | ConvertFrom-Json
        if ($parsed -is [System.Array]) { return $parsed | Select-Object -First 1 }
        return $parsed
    } catch {
        return $null
    }
}

function Show-QrForLatestBuilds {
    Write-Title "Lay link tai va in ma QR moi nhat cho $AppLabel (ho so $Profile)"
    $platforms = if ($NenTang -eq 'all') { @('ios', 'android') } else { @($NenTang) }
    $qrArgs = @($QrScript, "--html=$HtmlOut")
    $found = 0

    foreach ($p in $platforms) {
        $build = Get-LatestBuildInfo $p
        if (-not $build) {
            Write-Host "  [!] Chua co ban build $p thanh cong nao cho ho so '$Profile'. Hay chay -CheDo build -NenTang $p -Ban $Ban truoc." -ForegroundColor Yellow
            continue
        }
        $buildId = $build.id
        # eas-cli moi tra thong tin du an o truong `app`, ban cu o `project`; thieu ca hai thi QR iPhone tro thang
        # file .ipa ma Safari khong cai duoc (17/12/2026).
        $projectInfo = if ($build.app) { $build.app } else { $build.project }
        $projectSlug = $projectInfo.slug
        $owner = $projectInfo.ownerAccount.name
        $apkUrl = $build.artifacts.buildUrl
        # iOS internal distribution cai qua trang install cua Expo (tu dong goi itms-services tren Safari).
        # Android APK co the tai thang file .apk hoac qua trang cai dat Expo.
        $installPageUrl = if ($owner -and $projectSlug -and $buildId) {
            "https://expo.dev/accounts/$owner/projects/$projectSlug/builds/$buildId"
        } else {
            $apkUrl
        }
        $targetUrl = if ($p -eq 'android' -and $apkUrl) { $apkUrl } else { $installPageUrl }
        if (-not $targetUrl) {
            Write-Host "  [!] Khong lay duoc link tai tu ban build $p ($buildId)." -ForegroundColor Yellow
            continue
        }
        $created = if ($build.createdAt) { $build.createdAt.ToString().Substring(0, 16) } else { '' }
        if ($p -eq 'ios') {
            $label = "iPhone - $AppLabel (Che do nha phat trien)"
            $note = "Quet bang Camera iPhone -> mo Safari -> bam Install. Bat Cai dat > Quyen rieng tu & Bao mat > Che do nha phat trien. Ban build $created"
        } else {
            $label = "Android APK - $AppLabel"
            $note = "Quet bang Camera hoac Zalo tren Android de tai tep .apk va cai dat. Ban build $created"
        }
        $qrArgs += "--item=$label::$targetUrl::$note"
        $found += 1
    }

    if ($found -eq 0) {
        Write-Host ''
        Write-Host 'Chua tim thay ban build nao tren EAS. Kiem tra da dang nhap EAS chua (npx.cmd eas-cli login).' -ForegroundColor Yellow
        return
    }

    & node @qrArgs
    if ($MoTrinhDuyet -and (Test-Path $HtmlOut)) {
        Start-Process $HtmlOut
    } else {
        Write-Host "Meo: Them -MoTrinhDuyet hoac mo tep sau tren trinh duyet de chieu ma QR to: $HtmlOut" -ForegroundColor Gray
    }
}

Write-Host "SeedGW Mobile Tool | Che do: $CheDo | Nen tang: $NenTang | Ban: $AppLabel" -ForegroundColor Green

switch ($CheDo) {
    'dang-ky-iphone' {
        Write-Title 'Dang ky iPhone vao danh sach thiet bi Che do nha phat trien (Ad-hoc UDID)'
        Write-Host 'Buoc 1: Quet ma QR hien ra ben duoi bang Camera cua iPhone -> tai Ho so cau hinh -> Cai dat > Da tai ve ho so > Cai dat.'
        Write-Host 'Buoc 2: Tren iPhone, vao Cai dat > Quyen rieng tu & Bao mat > Che do nha phat trien (Developer Mode) -> Bat len.'
        Write-Host 'Buoc 3: Chay lenh build iOS: pnpm app:build:ios'
        Write-Host ''
        Invoke-Eas @('device:create')
    }
    'build' {
        Write-Title "Build $AppLabel tren EAS ($NenTang, ho so $Profile)"
        if ($NenTang -eq 'ios' -or $NenTang -eq 'all') {
            Write-Host 'Luu y iPhone: Can dang nhap Apple Developer (va nhap ma 2 lop neu duoc hoi) de ky ban noi bo (Che do nha phat trien).' -ForegroundColor Yellow
        }
        Invoke-Eas @('build', '--platform', $NenTang, '--profile', $Profile)
        Show-QrForLatestBuilds
    }
    'qr' {
        Show-QrForLatestBuilds
    }
    'ota' {
        Write-Title "Gui ban cap nhat nhanh giao dien (OTA) cho $AppLabel (kenh $Channel)"
        Write-Host 'Luu y: May da cai san ban 0.2.0 mo app 2 lan se tu nhan giao dien moi, khong can cai lai file .ipa/.apk.' -ForegroundColor Gray
        Invoke-Eas @('update', '--channel', $Channel, '--environment', $Environment, '--message', $ThongDiep)
    }
}
