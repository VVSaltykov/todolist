$ErrorActionPreference = 'SilentlyContinue'
$total = 0

function Clear-Folder($p) {
  if (Test-Path $p) {
    $before = (Get-ChildItem $p -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
    Get-ChildItem $p -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    $after = (Get-ChildItem $p -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
    $freed = ($before - $after) / 1MB
    $script:total += $freed
    '{0,12:N1} MB freed  {1}' -f $freed, $p
  }
}

Clear-Folder 'C:\Users\vitya\AppData\Local\Temp'
Clear-Folder 'C:\Windows\Temp'
Clear-Folder 'C:\Windows\SoftwareDistribution\Download'
Clear-Folder 'C:\Users\vitya\AppData\Local\npm-cache'
Clear-Folder 'C:\Users\vitya\AppData\Local\pip\cache'
Clear-Folder 'C:\Users\vitya\.cache'
Clear-Folder 'C:\Users\vitya\AppData\Local\CrashDumps'
Clear-Folder 'C:\ProgramData\Microsoft\Windows\WER'
Clear-Folder 'C:\Windows\Logs\CBS'
Clear-Folder 'C:\Users\vitya\AppData\Local\Microsoft\Edge\User Data\Default\Cache'
Clear-Folder 'C:\Users\vitya\AppData\Local\Google\Chrome\User Data\Default\Cache'

# NuGet: official cache cleanup (requires ProgramFiles(x86) env on this machine)
if (-not ${env:ProgramFiles(x86)}) { ${env:ProgramFiles(x86)} = 'C:\Program Files (x86)' }
if (-not $env:ProgramData) { $env:ProgramData = 'C:\ProgramData' }
$before = (Get-ChildItem 'C:\Users\vitya\.nuget' -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
& 'C:\Program Files\dotnet\dotnet.exe' nuget locals all --clear | Out-Null
$after = (Get-ChildItem 'C:\Users\vitya\.nuget' -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
$freed = ($before - $after) / 1MB
$script:total += $freed
'{0,12:N1} MB freed  C:\Users\vitya\.nuget' -f $freed

# Recycle Bin
Clear-RecycleBin -Force -ErrorAction SilentlyContinue
'Recycle Bin cleared'

'=========================================='
'{0,12:N1} MB freed TOTAL' -f $total
Get-PSDrive C | Select-Object @{n='FreeGB';e={[math]::Round($_.Free/1GB,2)}} | Format-Table
