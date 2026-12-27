param([string]$Out, [int]$Cols = 7, [string]$Filter = "t*.jpg", [int]$W = 270, [int]$H = 480, [string]$Src = "")
# Build a contact sheet JPEG from preview stills in a folder (sorted by name).
$ErrorActionPreference = 'Stop'
$ff = "C:\Users\laure\tools\ffmpeg\ffmpeg.exe"
$dir = Split-Path $Out -Parent
if (-not $Src) { $Src = $dir; if (Test-Path (Join-Path $dir "prev")) { $Src = Join-Path $dir "prev" } }
$files = @(Get-ChildItem $Src -Filter $Filter | Sort-Object Name)
$seq = Join-Path $dir "_sheetseq"
if (Test-Path $seq) { Remove-Item $seq -Recurse -Force }
New-Item -ItemType Directory -Force -Path $seq | Out-Null
$i = 0
foreach ($f in $files) { Copy-Item $f.FullName (Join-Path $seq ("{0:D3}.jpg" -f $i)); $i++ }
$n = $files.Count
$rows = [math]::Ceiling($n / $Cols)
& $ff -y -hide_banner -loglevel error -start_number 0 -i (Join-Path $seq "%03d.jpg") -vf "scale=${W}:${H},tile=${Cols}x${rows}:padding=4:color=0x0f1830" -frames:v 1 -q:v 3 $Out
Remove-Item $seq -Recurse -Force
Write-Output ("sheet " + $n + " -> " + $Out + " " + (Get-Item $Out).Length)
