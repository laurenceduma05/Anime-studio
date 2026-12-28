param([string]$Project = "", [string]$Sfx = "", [string]$Bgm = "", [double]$VoGainDb = -999, [double]$BgmGainDb = -999, [double]$Total = 0)
# Mix vo_full.wav (+ optional SFX bed + optional BGM) -> audio/work/mix_final.wav, limiter 0.84, then measure ebur128.
# Defaults from project.json: audioMix.voGainDb, audioMix.sfx, audioMix.bgm, audioMix.bgmGainDb; total from timing.json.
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
if (-not $Project) { $Project = (Get-Content (Join-Path $repo "projects\active.txt") -Raw).Trim() }
$projDir = Join-Path $repo "projects\$Project"
$pjPath = Join-Path $projDir "project.json"
if (-not (Test-Path $pjPath)) { throw "no project '$Project' at $projDir" }
$pj = Get-Content $pjPath -Raw | ConvertFrom-Json
$timing = Get-Content (Join-Path $projDir "timing.json") -Raw | ConvertFrom-Json
if ($Total -le 0) { $Total = [double]$timing.total }
if ($VoGainDb -eq -999) { $VoGainDb = if ($null -ne $pj.audioMix -and $null -ne $pj.audioMix.voGainDb) { [double]$pj.audioMix.voGainDb } else { 0 } }
if (-not $Sfx -and $null -ne $pj.audioMix -and $pj.audioMix.sfx) { $Sfx = [string]$pj.audioMix.sfx }
if (-not $Bgm -and $null -ne $pj.audioMix -and $pj.audioMix.bgm) { $Bgm = [string]$pj.audioMix.bgm }
if ($BgmGainDb -eq -999) { $BgmGainDb = if ($null -ne $pj.audioMix -and $null -ne $pj.audioMix.bgmGainDb) { [double]$pj.audioMix.bgmGainDb } else { -22 } }
$aw = Join-Path $projDir "audio\work"
$vo = Join-Path $aw "vo_full.wav"
if (-not (Test-Path $vo)) { throw "missing $vo (run tools\build_vo.ps1 -Project $Project first)" }
$ff = "C:\Users\laure\tools\ffmpeg\ffmpeg.exe"
$lim = "alimiter=limit=0.84:attack=5:release=80:level=false,atrim=0:$Total,asetpts=PTS-STARTPTS[out]"
$inArgs = @("-i", $vo)
$fparts = @("[0:a]volume=${VoGainDb}dB[v]"); $labels = @("[v]"); $mode = "vo"
$next = 1
if ($Sfx) {
  $sfxPath = if ([IO.Path]::IsPathRooted($Sfx)) { $Sfx } else { Join-Path $projDir $Sfx }
  if (-not (Test-Path $sfxPath)) { throw "missing sfx $sfxPath" }
  $inArgs += @("-i", $sfxPath)
  $fparts += "[${next}:a]aresample=48000,aformat=channel_layouts=stereo[s]"; $labels += "[s]"; $next++
  $mode += "+sfx ($(Split-Path $sfxPath -Leaf))"
}
if ($Bgm) {
  $bgmPath = if ([IO.Path]::IsPathRooted($Bgm)) { $Bgm } else { Join-Path $projDir $Bgm }
  if (-not (Test-Path $bgmPath)) { throw "missing bgm $bgmPath" }
  $inArgs += @("-i", $bgmPath)
  $fo = [math]::Round($Total - 3.5, 2)
  $fparts += "[${next}:a]volume=${BgmGainDb}dB,aresample=48000,aformat=channel_layouts=stereo,atrim=0:$Total,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.2,afade=t=out:st=${fo}:d=3.5,apad=whole_dur=$Total[b]"; $labels += "[b]"; $next++
  $mode += "+bgm ($(Split-Path $bgmPath -Leaf), ${BgmGainDb}dB)"
}
$fc = ($fparts -join ";") + ";" + ($labels -join "") + "amix=inputs=$($labels.Count):normalize=0:duration=longest:dropout_transition=0,$lim"
& $ff -y -hide_banner -loglevel error @inArgs -filter_complex $fc -map "[out]" -ar 48000 -ac 2 -c:a pcm_s16le (Join-Path $aw "mix_final.wav")
if ($LASTEXITCODE -ne 0) { throw "mix failed" }
$logDir = Join-Path $projDir "work\logs"; New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$elog = Join-Path $logDir "mix_ebur.txt"
cmd /c "`"$ff`" -hide_banner -nostats -i `"$(Join-Path $aw 'mix_final.wav')`" -af ebur128=peak=true -f null - 2> `"$elog`""
$log = Get-Content $elog -Raw
$m = [regex]::Matches($log, "I:\s+(-?[\d.]+) LUFS")
$tp = [regex]::Matches($log, "Peak:\s+(-?[\d.]+) dBFS")
Write-Output ("project=" + $Project + " mix_final.wav  mode=" + $mode + "  gain=${VoGainDb}dB  total=$Total  I=" + $m[$m.Count - 1].Groups[1].Value + " LUFS  TP=" + $tp[$tp.Count - 1].Groups[1].Value + " dBFS  size=" + (Get-Item (Join-Path $aw "mix_final.wav")).Length)
