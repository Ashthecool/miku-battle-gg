# Renders the store covers to output/ at 630x500 and 1260x1000 (2x, sharper) with headless Chrome:
#   cover-vs.html -> cover-vs-*.png  (current: the cyan-vs-red face-off; its sprites load from the R2 bucket, so be online)
#   cover.html    -> cover-*.png and cover-nobeer-*.png  (the earlier crowd shot)
$here = $PSScriptRoot
$out = Join-Path $here '..\..\output' | Resolve-Path
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$jobs = @(
  @{ file = 'cover-vs.html'; name = 'cover-vs'; query = '' },
  @{ file = 'cover.html'; name = 'cover'; query = '' },
  @{ file = 'cover.html'; name = 'cover-nobeer'; query = '?nobeer' }
)
foreach ($j in $jobs) {
  $url = 'file:///' + ((Join-Path $here $j.file) -replace '\\', '/') + $j.query
  foreach ($s in 1, 2) {
    $w = 630 * $s; $h = 500 * $s
    & $chrome --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files `
      --force-device-scale-factor=$s --window-size=630,500 --virtual-time-budget=15000 `
      --screenshot="$out\$($j.name)-${w}x$h.png" $url 2>$null | Out-Null
  }
}
Get-ChildItem "$out\cover-*.png"
