param([string]$Project = "", [double]$Intro = -1, [double]$Gap = -1, [double]$Outro = -1)
# Concat a project's ElevenLabs mp3 parts (audio/source, natural part order) into audio/work/vo_full.wav + vo16k.wav + audio_layout.json.
# Layout values default from project.json (audioIntro/audioGap/audioOutro) or 2.2 / 0.28 / 2.9.
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
if (-not $Project) { $Project = (Get-Content (Join-Path $repo "projects\active.txt") -Raw).Trim() }
$projDir = Join-Path $repo "projects\$Project"
$pjPath = Join-Path $projDir "project.json"
if (-not (Test-Path $pjPath)) { throw "no project '$Project' at $projDir" }
$pj = Get-Content $pjPath -Raw | ConvertFrom-Json
if ($Intro -lt 0) { $Intro = if ($null -ne $pj.audioIntro) { [double]$pj.audioIntro } else { 2.2 } }
if ($Gap -lt 0) { $Gap = if ($null -ne $pj.audioGap) { [double]$pj.audioGap } else { 0.28 } }
if ($Outro -lt 0) { $Outro = if ($null -ne $pj.audioOutro) { [double]$pj.audioOutro } else { 2.9 } }
$ad = Join-Path $projDir "audio\work"; $wd = $ad; New-Item -ItemType Directory -Force -Path $ad, $wd | Out-Null
$ff = "C:\Users\laure\tools\ffmpeg\ffmpeg.exe"; $fp = "C:\Users\laure\tools\ffmpeg\ffprobe.exe"
$src = Join-Path $projDir "audio\source"
$parts = @(Get-ChildItem $src -Filter *.mp3 | Sort-Object @{Expression = { if ($_.Name -match '(\d+)') { [int]$Matches[1] } else { 999 } }}, Name | ForEach-Object { $_.FullName })
if ($parts.Count -eq 0) { throw "no mp3 files in $src" }
$starts = @(); $durs = @(); $t = $Intro
for ($i = 0; $i -lt $parts.Count; $i++) {
  $dur = [double](& $fp -v error -show_entries "format=duration" -of "default=nw=1:nk=1" $parts[$i])
  $starts += $t; $durs += $dur; $t += $dur + $Gap
}
$voiceEnd = $starts[$starts.Count - 1] + $durs[$durs.Count - 1]
$total = [math]::Round($voiceEnd + $Outro, 3)
$frames = [int][math]::Round($total * 30)
$lines = @()
for ($i = 0; $i -lt $parts.Count; $i++) { $ms = [int][math]::Round($starts[$i] * 1000); $lines += "[$i`:a]aresample=48000,aformat=channel_layouts=stereo,adelay=$ms|$ms[a$i]" }
$mixIn = (0..($parts.Count - 1) | ForEach-Object { "[a$_]" }) -join ""
$fc = ($lines -join ";") + ";" + $mixIn + "amix=inputs=$($parts.Count):normalize=0:duration=longest:dropout_transition=0,apad=whole_dur=$total,atrim=0:$total,asetpts=PTS-STARTPTS[out]"
[IO.File]::WriteAllText((Join-Path $wd "vo_fc.txt"), $fc, [Text.Encoding]::ASCII)
$inputs = @(); foreach ($p in $parts) { $inputs += @("-i", $p) }
& $ff -y -hide_banner -loglevel error @inputs -filter_complex $fc -map "[out]" -ar 48000 -ac 2 -c:a pcm_s16le (Join-Path $ad "vo_full.wav")
if ($LASTEXITCODE -ne 0) { throw "ffmpeg vo_full failed" }
& $ff -y -hide_banner -loglevel error -i (Join-Path $ad "vo_full.wav") -vn -ac 1 -ar 16000 -c:a pcm_s16le (Join-Path $wd "vo16k.wav")
$info = [ordered]@{ intro = $Intro; gap = $Gap; outro = $Outro; parts = @(); voice_end = [math]::Round($voiceEnd, 3); total = $total; frames = $frames }
for ($i = 0; $i -lt $parts.Count; $i++) { $info.parts += [ordered]@{ n = $i + 1; file = (Split-Path $parts[$i] -Leaf); start = [math]::Round($starts[$i], 3); dur = [math]::Round($durs[$i], 3); end = [math]::Round($starts[$i] + $durs[$i], 3) } }
[IO.File]::WriteAllText((Join-Path $wd "audio_layout.json"), ($info | ConvertTo-Json -Depth 4), [Text.Encoding]::ASCII)
Write-Output ("project=" + $Project + " total=" + $total + "s frames=" + $frames + " voiceEnd=" + [math]::Round($voiceEnd, 2) + " parts=" + $parts.Count)
$info.parts | ForEach-Object { "part {0}: {1} - {2} ({3}s) {4}" -f $_.n, $_.start, $_.end, $_.dur, $_.file }
