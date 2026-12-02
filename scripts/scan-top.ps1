$ErrorActionPreference = 'SilentlyContinue'

'=== C:\ top level ==='
Get-ChildItem 'C:\' -Directory -Force | ForEach-Object {
  $size = (Get-ChildItem $_.FullName -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
  [PSCustomObject]@{ GB = [math]::Round($size/1GB, 2); Path = $_.FullName }
} | Sort-Object GB -Descending | Format-Table -AutoSize

'=== C:\Users\vitya top folders ==='
Get-ChildItem 'C:\Users\vitya' -Directory -Force | ForEach-Object {
  $size = (Get-ChildItem $_.FullName -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
  [PSCustomObject]@{ GB = [math]::Round($size/1GB, 2); Path = $_.FullName }
} | Sort-Object GB -Descending | Select-Object -First 15 | Format-Table -AutoSize

'=== AppData\Local top-15 ==='
Get-ChildItem 'C:\Users\vitya\AppData\Local' -Directory -Force | ForEach-Object {
  $size = (Get-ChildItem $_.FullName -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
  [PSCustomObject]@{ GB = [math]::Round($size/1GB, 2); Path = $_.FullName }
} | Sort-Object GB -Descending | Select-Object -First 15 | Format-Table -AutoSize

'=== Big files in C:\ root ==='
Get-ChildItem 'C:\' -File -Force | ForEach-Object {
  [PSCustomObject]@{ GB = [math]::Round($_.Length/1GB, 2); Path = $_.FullName }
} | Sort-Object GB -Descending | Format-Table -AutoSize
