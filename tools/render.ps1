param(
  [string]$Project = "",
  [string]$Out = "",
  [int]$Frames = 0,
  [int]$Start = 0,
  [string]$Audio = "",
  [int]$Crf = 18,
  [switch]$NoAudio,
  [string]$Vf = "scale=in_range=full:out_range=tv,format=yuv420p"
)
# Render one project to mp4 with the Rust renderer (Windows only; zero PNG frames).
# Defaults come from the project: timing.json (frames/fps/total), project.json (out/audio).
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
if (-not $Project) { $Project = (Get-Content (Join-Path $repo "projects\active.txt") -Raw).Trim() }
$projDir = Join-Path $repo "projects\$Project"
$pjPath = Join-Path $projDir "project.json"
if (-not (Test-Path $pjPath)) { throw "no project '$Project' at $projDir" }
$pj = Get-Content $pjPath -Raw | ConvertFrom-Json
$timing = Get-Content (Join-Path $projDir "timing.json") -Raw | ConvertFrom-Json
$fps = if ($timing.fps) { [int]$timing.fps } else { 30 }
$total = [double]$timing.total
$allFrames = if ($timing.frames) { [int]$timing.frames } else { [int][math]::Round($total * $fps) }
if ($Frames -le 0) { $Frames = $allFrames }
if (-not $Out) { $Out = Join-Path $projDir $pj.out }
$outDir = Split-Path $Out -Parent
if ($outDir -and -not (Test-Path $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }
$logDir = Join-Path $projDir "work\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir ("render_" + $Project + ".log")
if (-not $NoAudio -and -not $Audio) {
  $cand = if ($pj.audio) { Join-Path $projDir $pj.audio } else { Join-Path $projDir "audio\work\mix_final.wav" }
  if (Test-Path $cand) { $Audio = $cand } else { $NoAudio = $true }
}
if (-not $NoAudio -and -not (Test-Path $Audio)) { throw "missing audio $Audio" }
$exe = Join-Path $repo "renderer\bin\rust_renderer.exe"
if (-not (Test-Path $exe)) { $exe = Join-Path $repo "renderer\target\release\rust_renderer.exe" }
if (-not (Test-Path $exe)) { throw "missing rust_renderer.exe - build it: cd renderer; cargo build --release" }
$cap = Join-Path $repo "tools\capture.js"
$ffmpeg = "C:\Users\laure\tools\ffmpeg\ffmpeg.exe"
$env:ANIM_PROJECT = $Project
$a = @("--frames", "$Frames", "--fps", "$fps", "--out", $Out, "--capture-js", $cap, "--crf", "$Crf", "--vf", $Vf, "--log", $log, "--start", "$Start", "--ffmpeg", $ffmpeg)
if (-not $NoAudio) { $a += @("--audio", $Audio, "--duration", "$total") }
Write-Host ("render project=" + $Project + " frames=" + $Frames + " fps=" + $fps + " start=" + $Start + " audio=" + $(if ($NoAudio) { "(none)" } else { Split-Path $Audio -Leaf }) + " out=" + $Out)
& $exe @a
if ($LASTEXITCODE -ne 0) { throw "rust_renderer failed ($LASTEXITCODE); log: $log" }
