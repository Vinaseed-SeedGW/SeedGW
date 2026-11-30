# Ham dung chung cho cac script trong deploy/windows-test (may chu TEST SeedGW chay thang tren Windows Server).
# Nap bang: . "$PSScriptRoot\common.ps1"
# Chu khong dau vi PowerShell 5.1 doc tep khong BOM theo bang ma ANSI.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$SeedRoot = 'C:\SeedGW'
$P = @{
    Downloads = "$SeedRoot\downloads"
    Tools     = "$SeedRoot\tools"
    Data      = "$SeedRoot\data"
    Config    = "$SeedRoot\config"
    Logs      = "$SeedRoot\logs"
    Releases  = "$SeedRoot\releases"
    Current   = "$SeedRoot\current"
    Services  = "$SeedRoot\services"
    Backup    = "$SeedRoot\backup"
    IisSite   = "$SeedRoot\iis"
}
$EnvFile = "$SeedRoot\config\seedgw.env"
$MinioEnvFile = "$SeedRoot\config\minio.env"
$NodeDir = 'C:\Program Files\nodejs'
$NodeExe = "$NodeDir\node.exe"
$PgBin = "$SeedRoot\tools\pgsql\bin"
$WinSWExe = "$SeedRoot\tools\winsw\WinSW-x64.exe"
# Cac dich vu SeedGW chay bang tai khoan it quyen nay, khong chay bang SYSTEM.
$ServiceAccount = 'NT AUTHORITY\NetworkService'

function Write-Step([string]$Message) {
    Write-Host ''
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Stop-WithError([string]$Message) {
    Write-Host "LOI: $Message" -ForegroundColor Red
    exit 1
}

function Assert-Admin {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    if (-not ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Stop-WithError 'Hay mo PowerShell bang Run as administrator.'
    }
}

# Chay chuong trinh ngoai, dung lai neu ma thoat khac 0.
function Invoke-Native {
    param([Parameter(Mandatory)][string]$FilePath, [string[]]$ArgumentList = @(), [string]$WorkingDirectory)
    $old = Get-Location
    # Chuong trinh ngoai (git, go, pnpm) ghi tien do ra stderr; khong de PowerShell coi do la loi.
    $oldPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        if ($WorkingDirectory) { Set-Location $WorkingDirectory }
        & $FilePath @ArgumentList
        if ($LASTEXITCODE -ne 0) { throw "$FilePath $($ArgumentList -join ' ') thoat voi ma $LASTEXITCODE" }
    } finally {
        $ErrorActionPreference = $oldPref
        Set-Location $old
    }
}

# Chay trinh cai dat (msiexec, setup.exe la chuong trinh giao dien nen & khong cho). 3010 = can khoi dong lai, van tinh la xong.
function Invoke-Installer {
    param([Parameter(Mandatory)][string]$FilePath, [string[]]$ArgumentList = @())
    $quoted = $ArgumentList | ForEach-Object { if ($_ -match '\s') { "`"$_`"" } else { $_ } }
    $proc = Start-Process -FilePath $FilePath -ArgumentList $quoted -Wait -PassThru
    if ($proc.ExitCode -notin 0, 3010) { throw "$FilePath $($ArgumentList -join ' ') thoat voi ma $($proc.ExitCode)" }
}

# Chay chuong trinh ngoai va lay ket qua dang chuoi (khong dung lai khi ma thoat khac 0).
function Get-NativeOutput {
    param([Parameter(Mandatory)][string]$FilePath, [string[]]$ArgumentList = @())
    $oldPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { return ((& $FilePath @ArgumentList 2>$null) | Out-String).Trim() } finally { $ErrorActionPreference = $oldPref }
}

# Tai tep ve C:\SeedGW\downloads (bo qua neu da co va dung ma bam), kiem tra SHA-256 neu co.
function Get-Download {
    param([Parameter(Mandatory)][string]$Url, [Parameter(Mandatory)][string]$FileName, [string]$Sha256)
    New-Item -ItemType Directory -Force $P.Downloads | Out-Null
    $target = Join-Path $P.Downloads $FileName
    if (Test-Path $target) {
        if (-not $Sha256 -or (Get-FileHash $target -Algorithm SHA256).Hash -eq $Sha256.ToUpper()) { return $target }
        Remove-Item $target -Force
    }
    Write-Host "  Tai $Url"
    $partial = "$target.partial"
    Invoke-WebRequest -Uri $Url -OutFile $partial -UseBasicParsing -Headers @{ 'User-Agent' = 'seedgw-deploy' }
    if ($Sha256) {
        $actual = (Get-FileHash $partial -Algorithm SHA256).Hash
        if ($actual -ne $Sha256.ToUpper()) {
            Remove-Item $partial -Force
            throw "Ma SHA-256 cua $FileName khong khop (duoc $actual, can $Sha256)."
        }
    }
    Move-Item $partial $target -Force
    return $target
}

# Kiem tra chu ky so cua tep cai dat (MSI, EXE) truoc khi chay.
function Assert-Signed([string]$Path, [string]$SignerPattern) {
    $sig = Get-AuthenticodeSignature $Path
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch $SignerPattern) {
        throw "Chu ky so cua $Path khong hop le ($($sig.Status), $($sig.SignerCertificate.Subject))."
    }
}

function Expand-Zip([string]$ZipPath, [string]$Destination) {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    New-Item -ItemType Directory -Force $Destination | Out-Null
    [IO.Compression.ZipFile]::ExtractToDirectory($ZipPath, $Destination)
}

function New-Secret([int]$Bytes = 32) {
    $buffer = New-Object byte[] $Bytes
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($buffer)
    $rng.Dispose()
    return -join ($buffer | ForEach-Object { $_.ToString('x2') })
}

# Doc tep KEY=VALUE (bo dong trong, dong #, dau nhay bao ngoai).
function Read-EnvFile([string]$Path) {
    $result = [ordered]@{}
    foreach ($line in Get-Content -Path $Path -Encoding UTF8) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
        $eq = $trimmed.IndexOf('=')
        if ($eq -lt 1) { continue }
        $key = $trimmed.Substring(0, $eq).Trim()
        $value = $trimmed.Substring($eq + 1).Trim()
        if ($value.Length -ge 2 -and (($value[0] -eq '"' -and $value[-1] -eq '"') -or ($value[0] -eq "'" -and $value[-1] -eq "'"))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $result[$key] = $value
    }
    return $result
}

function Import-EnvFile([string]$Path) {
    $values = Read-EnvFile $Path
    foreach ($key in $values.Keys) { Set-Item -Path "Env:$key" -Value $values[$key] }
    return $values
}

function Write-Utf8NoBom([string]$Path, [string]$Content) {
    [IO.File]::WriteAllText($Path, $Content, (New-Object Text.UTF8Encoding($false)))
}

function Grant-Access([string]$Path, [string]$Identity, [string]$Rights) {
    # Rights: R (doc), M (sua), F (toan quyen). (OI)(CI) de thu muc con ke thua.
    # Khong dung /T: Windows tu lan quyen ke thua xuong thu muc, tep con.
    Invoke-Native icacls.exe @($Path, '/grant', "${Identity}:(OI)(CI)$Rights", '/C', '/Q') | Out-Null
}

# Chi Administrators, SYSTEM sua duoc; tai khoan dich vu chi doc. Dung cho thu muc chua khoa bi mat.
function Protect-SecretFolder([string]$Path) {
    # Dat quyen tren thu muc (khong /T: co (OI)(CI) ap len tep se de tep khong con quyen nao), roi cho tep con ke thua lai.
    Invoke-Native icacls.exe @($Path, '/inheritance:r', '/grant:r', '*S-1-5-32-544:(OI)(CI)F', '*S-1-5-18:(OI)(CI)F',
        "${ServiceAccount}:(OI)(CI)R", '/C', '/Q') | Out-Null
    if (Get-ChildItem $Path -Force) {
        Invoke-Native icacls.exe @("$Path\*", '/reset', '/T', '/C', '/Q') | Out-Null
    }
}

# Tao hoac cap nhat dich vu Windows bang WinSW. Dich vu chay bang $ServiceAccount, tu khoi dong lai khi loi.
function Install-SeedService {
    param(
        [Parameter(Mandatory)][string]$Id,
        [Parameter(Mandatory)][string]$DisplayName,
        [Parameter(Mandatory)][string]$Executable,
        [string]$Arguments = '',
        [string]$WorkingDirectory = $SeedRoot,
        [hashtable]$Environment = @{},
        [string[]]$DependsOn = @()
    )
    $esc = { param($s) [Security.SecurityElement]::Escape($s) }
    $dir = Join-Path $P.Services $Id
    New-Item -ItemType Directory -Force $dir | Out-Null
    $exe = Join-Path $dir "$Id.exe"
    if (-not (Test-Path $exe)) { Copy-Item $WinSWExe $exe }

    $envXml = ($Environment.Keys | Sort-Object | ForEach-Object {
            "  <env name=`"$(& $esc $_)`" value=`"$(& $esc $Environment[$_])`" />"
        }) -join "`r`n"
    $dependXml = ($DependsOn | ForEach-Object { "  <depend>$(& $esc $_)</depend>" }) -join "`r`n"
    $xml = @"
<service>
  <id>$(& $esc $Id)</id>
  <name>$(& $esc $DisplayName)</name>
  <description>$(& $esc $DisplayName) (SeedGW TEST, cau hinh o deploy/windows-test)</description>
  <executable>$(& $esc $Executable)</executable>
  <arguments>$(& $esc $Arguments)</arguments>
  <workingdirectory>$(& $esc $WorkingDirectory)</workingdirectory>
$envXml
$dependXml
  <startmode>Automatic</startmode>
  <logpath>$(& $esc $P.Logs)</logpath>
  <log mode="roll-by-size">
    <sizeThreshold>10240</sizeThreshold>
    <keepFiles>8</keepFiles>
  </log>
  <onfailure action="restart" delay="10 sec" />
  <onfailure action="restart" delay="30 sec" />
  <resetfailure>1 hour</resetfailure>
  <stoptimeout>20 sec</stoptimeout>
</service>
"@
    $existing = Get-Service -Name $Id -ErrorAction SilentlyContinue
    $xmlPath = Join-Path $dir "$Id.xml"
    # Cau hinh khong doi thi khong dung dich vu (chay lai script khong lam gian doan).
    if ($existing -and (Test-Path $xmlPath) -and ((Get-Content $xmlPath -Raw -Encoding UTF8) -eq $xml)) { return }
    # Dung dich vu thi Windows dung luon dich vu phu thuoc (web, worker phu thuoc Redis): ghi lai de bat lai sau.
    $dependents = @()
    if ($existing -and $existing.Status -ne 'Stopped') {
        $dependents = @($existing.DependentServices | Where-Object Status -eq 'Running' | ForEach-Object Name)
        Stop-Service -Name $Id -Force
    }
    Write-Utf8NoBom $xmlPath $xml
    if (-not $existing) {
        Invoke-Native $exe @('install') | Out-Null
    }
    if ($dependents.Count -gt 0) { $script:SeedRestartAfter = @($script:SeedRestartAfter) + $dependents | Select-Object -Unique }
    # PowerShell 5.1 bo tham so rong khi goi chuong trinh ngoai, nen truyen hai dau nhay de sc.exe nhan mat khau rong.
    Invoke-Native sc.exe @('config', $Id, 'obj=', $ServiceAccount, 'password=', '""') | Out-Null
    if ($DependsOn.Count -gt 0) {
        Invoke-Native sc.exe @('config', $Id, 'depend=', ($DependsOn -join '/')) | Out-Null
    }
}

# Cho mot dia chi HTTP tra loi dung dieu kien, toi da $TimeoutSec giay.
function Wait-Http {
    param([string]$Url, [int]$TimeoutSec = 120, [hashtable]$Headers = @{}, [scriptblock]$Check = { $true })
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    $last = ''
    while ((Get-Date) -lt $deadline) {
        try {
            $res = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 10 -Headers $Headers
            if (& $Check $res) { return $res }
            $last = "$($res.StatusCode) $($res.Content)"
        } catch {
            $last = $_.Exception.Message
        }
        Start-Sleep -Seconds 3
    }
    throw "Het $TimeoutSec giay ma $Url chua san sang. Lan cuoi: $last"
}

# Bat lai cac dich vu bi Windows dung kem khi Install-SeedService dung dich vu ma no phu thuoc.
function Start-DependentServices {
    foreach ($name in @($script:SeedRestartAfter) | Where-Object { $_ }) {
        $svc = Get-Service $name -ErrorAction SilentlyContinue
        if ($svc -and $svc.Status -ne 'Running') { Start-Service $name; Write-Host "  Bat lai $name" }
    }
    $script:SeedRestartAfter = @()
}

# Ghi tep he thong (vi du hosts) khi phan mem diet virus dang giu tep: thu lai vai lan.
function Write-FileWithRetry([string]$Path, [string[]]$Lines) {
    for ($i = 1; $i -le 15; $i++) {
        try { [IO.File]::WriteAllLines($Path, $Lines, [Text.Encoding]::ASCII); return }
        catch [IO.IOException] { Start-Sleep -Seconds 2 }
    }
    throw "Khong ghi duoc $Path (tep dang bi chuong trinh khac giu)."
}

function Update-SessionPath {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
