param([string]$Video = "")
# QA for Pitong Taon Ep1 final mp4: ffprobe, ebur128, decode scan, contact sheets, determinism, PNG check.
$ErrorActionPreference = 'Continue'
$ff = "C:\Users\laure\tools\ffmpeg\ffmpeg.exe"; $fp = "C:\Users\laure\tools\ffmpeg\ffprobe.exe"
$proj = Split-Path $PSScriptRoot -Parent
$qa = Join-Path $proj "work\qa\v1"
New-Item -ItemType Directory -Force -Path $qa | Out-Null
if (-not (Test-Path $Video)) { throw "missing video $Video" }
"=== FILE"; $fi = Get-Item $Video; "{0}  {1:N0} bytes  {2:N1} MB" -f $fi.Name, $fi.Length, ($fi.Length / 1MB)
"sha256 " + (Get-FileHash $Video -Algorithm SHA256).Hash
"=== FFPROBE"
& $fp -v error -show_entries "format=duration,size,bit_rate:stream=index,codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,bit_rate,sample_rate,channels" -of default=nw=1 $Video
$fc = & $fp -v error -count_frames -select_streams v:0 -show_entries "stream=nb_read_frames" -of "default=nw=1:nk=1" $Video
"video_frames_read $fc"
"=== EBU128"
cmd /c "`"$ff`" -hide_banner -nostats -i `"$Video`" -map 0:a:0 -af ebur128=peak=true -f null - 2> `"$qa\ebur.txt`""
$lg = Get-Content "$qa\ebur.txt" -Raw
$mi = [regex]::Matches($lg, "I:\s+(-?[\d.]+) LUFS"); $mt = [regex]::Matches($lg, "Peak:\s+(-?[\d.]+) dBFS"); $ml = [regex]::Matches($lg, "LRA:\s+([\d.]+) LU")
"integrated " + $mi[$mi.Count - 1].Groups[1].Value + " LUFS | LRA " + $ml[$ml.Count - 1].Groups[1].Value + " LU | true peak " + $mt[$mt.Count - 1].Groups[1].Value + " dBFS"
"=== DECODE SCAN"
cmd /c "`"$ff`" -v error -i `"$Video`" -f null - 2> `"$qa\decode_err.txt`""
$de = (Get-Content "$qa\decode_err.txt" -ErrorAction SilentlyContinue | Measure-Object -Line).Lines
"decode error lines: $de"
if ($de -gt 0) { Get-Content "$qa\decode_err.txt" | Select-Object -First 6 }
"=== CONTACT SHEETS"
$secDir = "$qa\sec"; if (Test-Path $secDir) { Remove-Item $secDir -Recurse -Force }; New-Item -ItemType Directory -Force -Path $secDir | Out-Null
& $ff -y -hide_banner -loglevel error -i $Video -vf "fps=1/8,scale=216:384" -q:v 3 "$secDir\s%03d.jpg"
$n = (Get-ChildItem $secDir -Filter "s*.jpg" | Measure-Object).Count
"every-8s frames: $n"
# tiles of 30 (6x5) per sheet
$files = @(Get-ChildItem $secDir -Filter "s*.jpg" | Sort-Object Name)
$per = 30; $sheet = 0
for ($i = 0; $i -lt $files.Count; $i += $per) {
  $sheet++
  $tmp = "$qa\_t"; if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }; New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  $k = 0
  for ($j = $i; $j -lt [math]::Min($i + $per, $files.Count); $j++) { Copy-Item $files[$j].FullName (Join-Path $tmp ("{0:D2}.jpg" -f $k)); $k++ }
  & $ff -y -hide_banner -loglevel error -start_number 0 -i "$tmp\%02d.jpg" -vf "tile=6x5:padding=3:color=0x0f1830" -frames:v 1 -q:v 3 "$qa\sheet_$('{0:D2}' -f $sheet).jpg"
}
Remove-Item "$qa\_t" -Recurse -Force -ErrorAction SilentlyContinue
"sheets: $sheet"
# cliffhanger strip
$cl = @(398.5, 400.5, 401.8, 402.8, 403.8, 405.0, 406.5, 408.0, 410.5, 413.6, 415.5, 417.5, 419.5, 421.0, 422.5, 424.0)
$cd = "$qa\cliff"; if (Test-Path $cd) { Remove-Item $cd -Recurse -Force }; New-Item -ItemType Directory -Force -Path $cd | Out-Null
$k = 0
foreach ($t in $cl) { & $ff -y -hide_banner -loglevel error -ss $t -i $Video -frames:v 1 -vf "scale=270:480" -q:v 3 (Join-Path $cd ("{0:D2}.jpg" -f $k)); $k++ }
& $ff -y -hide_banner -loglevel error -start_number 0 -i "$cd\%02d.jpg" -vf "tile=8x2:padding=3:color=0x0f1830" -frames:v 1 -q:v 3 "$qa\cliff_sheet.jpg"
"cliff sheet: $qa\cliff_sheet.jpg"
"=== DETERMINISM (same t twice via canvas path)"
$s = $PSScriptRoot
$d1 = "$qa\det1"; $d2 = "$qa\det2"
foreach ($d in @($d1, $d2)) { if (Test-Path $d) { Remove-Item $d -Recurse -Force } }
Push-Location $s
& "C:\Program Files\nodejs\node.exe" ep1_shot.js $d1 12.34 80.55 180.9 284.4 314.5 402.6 410.2 421.0 | Out-Null
& "C:\Program Files\nodejs\node.exe" ep1_shot.js $d2 12.34 80.55 180.9 284.4 314.5 402.6 410.2 421.0 | Out-Null
Pop-Location
$same = 0; $tot = 0
foreach ($f in (Get-ChildItem $d1 -Filter "t*.jpg" | Sort-Object Name)) {
  $g = Join-Path $d2 $f.Name; $tot++
  if ((Test-Path $g) -and ((Get-FileHash $f.FullName).Hash -eq (Get-FileHash $g).Hash)) { $same++ }
}
"determinism $same/$tot SAME"
"=== PNG CHECK"
$png = @(Get-ChildItem $ep -Recurse -Include *.png -ErrorAction SilentlyContinue)
"png files under ep1: " + $png.Count
