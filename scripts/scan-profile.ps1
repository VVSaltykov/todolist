$ErrorActionPreference = 'SilentlyContinue'

function Scan-ByTopFolder($root) {
  $sizes = @{}
  Get-ChildItem $root -Recurse -Force -File -ErrorAction SilentlyContinue | ForEach-Object {
    $rel = $_.FullName.Substring($root.Length).TrimStart('\')
    $top = ($rel -split '\\')[0]
    if ($sizes.ContainsKey($top)) { $sizes[$top] += $_.Length } else { $sizes[$top] = [long]$_.Length }
  }
  $sizes.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 20 | ForEach-Object {
    '{0,10:N2} GB  {1}\{2}' -f ($_.Value/1GB), $root, $_.Key
  }
}

'=== C:\Users\vitya (single pass) ==='
Scan-ByTopFolder 'C:\Users\vitya'
