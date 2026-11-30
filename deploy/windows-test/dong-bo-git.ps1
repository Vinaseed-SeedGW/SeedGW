# Dong bo 2 chieu thu muc ma nguon voi GitHub (nhanh main), chay 30 phut mot lan qua Task Scheduler.
#   Dat lich (chay bang tai khoan dang dang nhap, can da dang nhap GitHub mot lan bang Git Credential Manager):
#     powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\dong-bo-git.ps1 -DatLich
#   Chay tay mot lan:
#     powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\dong-bo-git.ps1
#
# Quy tac:
#   - Keo commit moi tu GitHub ve (rebase, tu cat va tra lai thay doi chua commit), roi day commit cua may nay len.
#   - Khong tu commit thay doi dang lam do: chi dong bo cac commit da co. Claude commit va day ngay khi sua xong.
#   - Khong bao gio day de (--force), khong dung toi nhanh production.
#   - Dang o nhanh khac main, dang rebase hoac merge do, hay xung dot thi bo qua lan nay va ghi nhat ky.
# Nhat ky: C:\SeedGW\logs\dong-bo-git.log

param(
    [string]$RepoPath = 'C:\inetpub\wwwroot\SeedGW-main',
    [string]$Branch = 'main',
    [int]$Minutes = 30,
    [switch]$DatLich
)

$TaskName = 'SeedGW dong bo git'
$LogDir = 'C:\SeedGW\logs'
$LogFile = Join-Path $LogDir 'dong-bo-git.log'

if ($DatLich) {
    # Chep script ra ngoai thu muc ma nguon de lan keo code moi khong sua chinh tep dang chay.
    $dst = 'C:\SeedGW\tools\scripts'
    New-Item -ItemType Directory -Force $dst | Out-Null
    Copy-Item $PSCommandPath (Join-Path $dst 'dong-bo-git.ps1') -Force
    # Chay an bang wscript de khong hien cua so PowerShell moi 30 phut.
    $vbs = Join-Path $dst 'dong-bo-git.vbs'
    # Trong VBScript, dau ngoac kep ben trong chuoi phai viet doi.
    $q = [string][char]34
    $cmd = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File {0}{1}\dong-bo-git.ps1{0} -RepoPath {0}{2}{0} -Branch {3}' -f $q, $dst, $RepoPath, $Branch
    $vbsLine = 'CreateObject({0}WScript.Shell{0}).Run {0}{1}{0}, 0, True' -f $q, $cmd.Replace($q, $q + $q)
    Set-Content -Path $vbs -Encoding ASCII -Value $vbsLine
    $action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`""
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $Minutes)
    $settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 20) -StartWhenAvailable
    # Chay bang tai khoan dang dang nhap (Interactive) de dung duoc thong tin dang nhap GitHub da luu cua tai khoan nay.
    $principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Highest
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
    Write-Host "Da dat lich '$TaskName' moi $Minutes phut cho $RepoPath (nhanh $Branch), chay khi $env:USERNAME dang dang nhap."
    exit 0
}

New-Item -ItemType Directory -Force $LogDir | Out-Null
function Write-Log([string]$Message) {
    Add-Content -Path $LogFile -Encoding UTF8 -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $Message"
}
# Giu nhat ky gon: qua 2 MB thi chi giu 2.000 dong cuoi.
if ((Test-Path $LogFile) -and (Get-Item $LogFile).Length -gt 2MB) {
    $tail = Get-Content $LogFile -Tail 2000; Set-Content $LogFile $tail -Encoding UTF8
}

$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
$git = (Get-Command git.exe -ErrorAction SilentlyContinue).Source
if (-not $git) { $git = 'C:\Program Files\Git\cmd\git.exe' }

function Invoke-Git([string[]]$GitArgs) {
    $out = & $git -C $RepoPath @GitArgs 2>&1 | ForEach-Object { "$_" }
    return [pscustomobject]@{ Code = $LASTEXITCODE; Text = ($out -join ' | ') }
}

# Khong cho hai lan dong bo chay cung luc.
$mutex = New-Object Threading.Mutex($false, 'Global\SeedGWDongBoGit')
if (-not $mutex.WaitOne(0)) { Write-Log 'Bo qua: lan dong bo truoc chua xong.'; exit 0 }
try {
    if (-not (Test-Path (Join-Path $RepoPath '.git'))) { Write-Log "LOI: $RepoPath khong phai kho git."; exit 1 }
    $gitDir = Join-Path $RepoPath '.git'
    foreach ($busy in 'rebase-merge', 'rebase-apply', 'MERGE_HEAD', 'CHERRY_PICK_HEAD') {
        if (Test-Path (Join-Path $gitDir $busy)) { Write-Log "Bo qua: kho dang $busy do, can xu ly tay."; exit 0 }
    }
    $current = (Invoke-Git @('rev-parse', '--abbrev-ref', 'HEAD')).Text
    if ($current -ne $Branch) { Write-Log "Bo qua: dang o nhanh '$current', chi tu dong bo nhanh $Branch."; exit 0 }

    $fetch = Invoke-Git @('fetch', '--quiet', 'origin', $Branch)
    if ($fetch.Code -ne 0) { Write-Log "LOI fetch: $($fetch.Text)"; exit 1 }

    $counts = (Invoke-Git @('rev-list', '--left-right', '--count', "HEAD...origin/$Branch")).Text -split '\s+'
    $ahead = [int]$counts[0]; $behind = [int]$counts[1]
    $dirty = @(& $git -C $RepoPath status --porcelain 2>$null).Count

    if ($behind -gt 0) {
        $pull = Invoke-Git @('pull', '--rebase', '--autostash', '--quiet', 'origin', $Branch)
        if ($pull.Code -ne 0) {
            Invoke-Git @('rebase', '--abort') | Out-Null
            Write-Log "XUNG DOT khi keo $behind commit tu GitHub, da huy, giu nguyen thu muc. Can xu ly tay: $($pull.Text)"
            exit 1
        }
        Write-Log "Da keo $behind commit moi tu GitHub: $((Invoke-Git @('log', '--oneline', '-n', "$behind")).Text)"
        $ahead = [int]((Invoke-Git @('rev-list', '--count', "origin/$Branch..HEAD")).Text)
    }
    if ($ahead -gt 0) {
        $push = Invoke-Git @('push', '--quiet', 'origin', "HEAD:refs/heads/$Branch")
        if ($push.Code -ne 0) { Write-Log "LOI day $ahead commit len GitHub (chua dang nhap GitHub?): $($push.Text)"; exit 1 }
        Write-Log "Da day $ahead commit len GitHub."
    }
    if ($behind -eq 0 -and $ahead -eq 0) { Write-Log "Da khop GitHub ($((Invoke-Git @('rev-parse', '--short', 'HEAD')).Text)), $dirty tep dang sua chua commit." }
    elseif ($dirty -gt 0) { Write-Log "Con $dirty tep dang sua chua commit, khong tu day." }
} finally {
    $mutex.ReleaseMutex(); $mutex.Dispose()
}
