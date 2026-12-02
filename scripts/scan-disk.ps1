$paths = @(
  'C:\Users\vitya\AppData\Local\Temp',
  'C:\Windows\Temp',
  'C:\Windows\SoftwareDistribution\Download',
  'C:\Users\vitya\AppData\Local\npm-cache',
  'C:\Users\vitya\.nuget',
  'C:\Windows\Logs\CBS',
  'C:\ProgramData\Microsoft\Windows\WER',
  'C:\Users\vitya\AppData\Local\CrashDumps',
  'C:\$Recycle.Bin',
  'C:\hiberfil.sys',
  'C:\Windows\Memory.dmp',
  'C:\Users\vitya\AppData\Local\pip\cache',
  'C:\Users\vitya\.cache',
  'C:\Users\vitya\AppData\Local\Microsoft\Edge\User Data\Default\Cache',
  'C:\Users\vitya\AppData\Local\Google\Chrome\User Data\Default\Cache'
)
foreach ($p in $paths) {
  if (Test-Path $p) {
    $item = Get-Item $p -Force -ErrorAction SilentlyContinue
    if ($item.PSIsContainer) {
      $size = (Get-ChildItem $p -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
    } else {
      $size = $item.Length
    }
    '{0,12:N1} MB  {1}' -f ($size/1MB), $p
  }
}
