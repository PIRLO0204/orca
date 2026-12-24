$ErrorActionPreference = 'Continue'
$dir = 'C:\probe'
$node = (Get-Command node).Source
New-Item -ItemType Directory $dir -Force | Out-Null
Copy-Item "$env:GITHUB_WORKSPACE\pipe-probe\out\owner.cjs", "$env:GITHUB_WORKSPACE\pipe-probe\attacker.cjs" $dir
$addon = Get-ChildItem "$env:GITHUB_WORKSPACE\node_modules\@vscode\windows-process-tree\" -Recurse -Filter windows_process_tree.node | Select-Object -First 5
$addon | ForEach-Object { Write-Host $_.FullName }
Copy-Item $addon[0].FullName $dir
icacls $dir /grant '*S-1-1-0:(OI)(CI)M' /T | Out-Null
$plain = 'Pr0be!-' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$pw = ConvertTo-SecureString $plain -AsPlainText -Force
$creds = @{}
foreach ($u in 'orcastd', 'mallory') {
  New-LocalUser $u -Password $pw | Out-Null
  Add-LocalGroupMember -SID 'S-1-5-32-545' -Member $u -ErrorAction SilentlyContinue
  $creds[$u] = New-Object System.Management.Automation.PSCredential("$env:COMPUTERNAME\$u", $pw)
}
function Start-As($who, $script, $arguments) {
  $argList = @("$dir\$script") + $arguments
  switch ($who) {
    'admin' { Start-Process $node -ArgumentList $argList -WorkingDirectory $dir -WindowStyle Hidden }
    'system' {
      $task = "probe-$([guid]::NewGuid().ToString('N'))"
      $action = New-ScheduledTaskAction -Execute $node -Argument ($argList -join ' ') -WorkingDirectory $dir
      Register-ScheduledTask $task -Action $action -User 'SYSTEM' -RunLevel Highest | Out-Null
      Start-ScheduledTask $task
    }
    'basic' { & runas.exe /trustlevel:0x20000 "`"$node`" $($argList -join ' ')" | Out-Null }
    default { Start-Process $node -ArgumentList $argList -WorkingDirectory $dir -Credential $creds[$who] -WindowStyle Hidden }
  }
}
foreach ($owner in 'admin', 'basic', 'system', 'orcastd') {
  foreach ($launcher in 'relay', 'quota') {
    foreach ($mode in 'plain', 'attack') {
      $name = "$owner-$launcher-$mode"
      Write-Host "=== $name"
      if ($mode -eq 'attack') { Start-As 'mallory' 'attacker.cjs' @($name) }
      Start-As $owner 'owner.cjs' @($name, $launcher, $mode)
      $log = "$dir\$name.log"
      for ($i = 0; $i -lt 300 -and -not ((Test-Path $log) -and (Select-String -Quiet 'DONE|TIMEOUT' $log)); $i++) { Start-Sleep -Milliseconds 300 }
      if ($mode -eq 'attack') { Get-Content "$dir\$name.attack.log" | ForEach-Object { "  attacker: $_" } }
      Get-Content $log | ForEach-Object { "  orca: $_" }
    }
  }
}
foreach ($u in 'orcastd', 'mallory') { Remove-LocalUser $u }
exit 0
