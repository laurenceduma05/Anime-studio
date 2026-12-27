param([string]$Project = "", [string]$Video = "")
# Generic QA for any Anim Studio project: ffprobe, ebur128, decode scan, contact sheets, shot strip, determinism, PNG check.
# Sample times come from project.json (qaTimes, qaStrip) or are spread evenly across the episode.
$ErrorActionPreference = 'Continue'
$repo = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $env:SystemDrive\
if (-not $Project) { $Project = (Get-Content (Join-Path $repo "projects\active.txt") -Raw).Trim() }
$projDir = Join-Path $repo "projects\$Project"
$pjPath = Join-Path $projDir "project.json"
if (-not (Test-Path $pjPath)) { throw "no project '$Project' at $projDir" }
$pj = Get-Content $pjPath -Raw | ConvertFrom-Json
$timing = Get-Content (Join-Path $projDir "timing.json") -Raw | ConvertFrom-Json
$total = [double]$timing.total
if (-not $Video) { $Video = Join-Path $projDir $pj.out }
$ff = "C:\Users\laure\tools\ffmpeg\ffmpeg.exe"; $fp = "C:\Users\laure\tools\ffmpeg\ffprobe.exe"
$node = "C:\Program Files\nodejs\node.exe"
$qa = Join-Path $projDir "work\qa"
New-Item -ItemType Directory -Force -Path $qa | Out-Null
if (-not (Test-Path $Video)) { throw "missing video $Video" }
"=== PROJECT $Project"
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
if ($mi.Count -gt 0) { "integrated " + $mi[$mi.Count - 1].Groups[1].Value + " LUFS | LRA " + $ml[$ml.Count - 1].Groups[1].Value + " LU | true peak " + $mt[$mt.Count - 1].Groups[1].Value + " dBFS" } else { "no audio stream / ebur128 empty" }
"=== DECODE SCAN"
cmd /c "`"$ff`" -v error -i `"$Video`" -f null - 2> `"$qa\decode_err.txt`""
$de = (Get-Content "$qa\decode_err.txt" -ErrorAction SilentlyContinue | Measure-Object -Line).Lines
"decode error lines: $de"
if ($de -gt 0) { Get-Content "$qa\decode_err.txt" | Select-Object -First 6 }
"=== CONTACT SHEETS (every 6s)"
$secDir = "$qa\sec"; if (Test-Path $secDir) { Remove-Item $secDir -Recurse -Force }; New-Item -ItemType Directory -Force -Path $secDir | Out-Null
& $ff -y -hide_banner -loglevel error -i $Video -vf "fps=1/6,scale=216:384" -q:v 3 "$secDir\s%03d.jpg"
$files = @(Get-ChildItem $secDir -Filter "s*.jpg" | Sort-Object Name)
"frames: $($files.Count)"
$per = 36; $sheet = 0
for ($i = 0; $i -lt $files.Count; $i += $per) {
  $sheet++
  $tmp = "$qa\_t"; if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }; New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  $k = 0
  for ($j = $i; $j -lt [math]::Min($i + $per, $files.Count); $j++) { Copy-Item $files[$j].FullName (Join-Path $tmp ("{0:D2}.jpg" -f $k)); $k++ }
  & $ff -y -hide_banner -loglevel error -start_number 0 -i "$tmp\%02d.jpg" -vf "tile=6x6:padding=3:color=0x0f1830" -frames:v 1 -q:v 3 "$qa\sheet_$('{0:D2}' -f $sheet).jpg"
}
Remove-Item "$qa\_t" -Recurse -Force -ErrorAction SilentlyContinue
"sheets: $sheet"
"=== SHOT STRIP (cuts + highlights)"
$cl = @($pj.qaStrip)
if ($cl.Count -eq 0) { $cl = @(0..43 | ForEach-Object { [math]::Round($total * 0.02 + $_ * ($total * 0.96) / 43, 2) }) }
$cd = "$qa\strip"; if (Test-Path $cd) { Remove-Item $cd -Recurse -Force }; New-Item -ItemType Directory -Force -Path $cd | Out-Null
$k = 0
foreach ($t in $cl) { & $ff -y -hide_banner -loglevel error -ss $t -i $Video -frames:v 1 -vf "scale=216:384" -q:v 3 (Join-Path $cd ("{0:D2}.jpg" -f $k)); $k++ }
& $ff -y -hide_banner -loglevel error -start_number 0 -i "$cd\%02d.jpg" -vf "tile=8x6:padding=3:color=0x0f1830" -frames:v 1 -q:v 3 "$qa\shot_strip.jpg"
"strip: $qa\shot_strip.jpg"
"=== DETERMINISM (same t twice via headless canvas, three.js)"
$times = @($pj.qaTimes)
if ($times.Count -eq 0) { $times = @(0..7 | ForEach-Object { [math]::Round(0.5 + $_ * ($total - 1.0) / 7, 2) }) }
$shotJs = Join-Path $repo "tools\shot.js"
$d1 = "$qa\det1"; $d2 = "$qa\det2"
foreach ($d in @($d1, $d2)) { if (Test-Path $d) { Remove-Item $d -Recurse -Force } }
& $node $shotJs --project $Project $d1 @times | Out-Null
& $node $shotJs --project $Project $d2 @times | Out-Null
$same = 0; $tot = 0
foreach ($f in (Get-ChildItem $d1 -Filter "t*.jpg" | Sort-Object Name)) {
  $g = Join-Path $d2 $f.Name; $tot++
  if ((Test-Path $g) -and ((Get-FileHash $f.FullName).Hash -eq (Get-FileHash $g).Hash)) { $same++ }
}
"determinism $same/$tot SAME"
"=== PNG CHECK (engine + project js)"
$png = @(Get-ChildItem (Join-Path $repo "engine"), (Join-Path $projDir "js") -Recurse -Include *.png -ErrorAction SilentlyContinue)
"png files under engine + project js: " + $png.Count
