# Cai lich dong bo GitHub cho may nay, mac dinh 30 phut mot lan. Chay mot lan tren moi may,
# trong thu muc SEEDGW\Test, khong can quyen quan tri:
#   powershell -ExecutionPolicy Bypass -File scripts\cai-lich-dong-bo.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\cai-lich-dong-bo.ps1 -Phut 15
# Go lich: Unregister-ScheduledTask -TaskName 'SeedGW - Dong bo GitHub' -Confirm:$false
# File nay chi dung ky tu ASCII: PowerShell 5.1 doc tep khong BOM theo bang ma ANSI.

param([int]$Phut = 30)

$taskName = 'SeedGW - Dong bo GitHub'
$script = Join-Path $PSScriptRoot 'dong-bo-github.ps1'

# Chay qua conhost --headless: an han, khong mo cua so, khong qua Windows Terminal. Lan thu dau
# bang powershell -WindowStyle Hidden bi ngat giua chung (ma 0xC000013A).
$action = New-ScheduledTaskAction -Execute 'conhost.exe' `
  -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$script`""
# Lap lai vo thoi han tu phut sau. Khong danh thuc may: chay day nhu vay se lam laptop khong ngu duoc.
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes $Phut)
# Lo lan chay vi may tat hoac ngu thi chay ngay khi may thuc. Lan truoc chua xong thi bo qua lan nay.
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
# Chay duoi tai khoan dang dang nhap de dung chung dang nhap GitHub (Git Credential Manager).
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings `
  -Principal $principal -Description "Dong bo hai chieu SEEDGW Test va Production voi GitHub, $Phut phut mot lan" -Force | Out-Null

$info = Get-ScheduledTaskInfo -TaskName $taskName
Write-Output "Da cai lich '$taskName', $Phut phut mot lan. Lan chay toi: $($info.NextRunTime)"
Write-Output "Nhat ky: $env:LOCALAPPDATA\SeedGW\dong-bo.log"
