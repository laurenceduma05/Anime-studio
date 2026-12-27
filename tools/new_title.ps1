param(
  [Parameter(Mandatory = $true)][string]$Slug,
  [Parameter(Mandatory = $true)][string]$Series,
  [int]$Episode = 1,
  [string]$EpisodeTitle = "",
  [int]$NextEpisode = 0,
  [string]$NextTitle = "ANG SUSUNOD",
  [string]$TitleFill = "#ffd84a",
  [switch]$SetActive
)
# Scaffold a new animation title project under projects/<Slug> from templates/title.
# Example: tools\new_title.ps1 -Slug alon_at_buwan -Series "Alon at Buwan" -Episode 1 -NextTitle "Ang Huling Alon" -SetActive
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
if ($Slug -notmatch '^[a-z0-9_]+$') { throw "slug must be lowercase letters, digits, underscore: $Slug" }
$dest = Join-Path $repo "projects\$Slug"
if (Test-Path $dest) { throw "project already exists: $dest" }
$tpl = Join-Path $repo "templates\title"
if (-not (Test-Path $tpl)) { throw "missing template $tpl" }
if ($NextEpisode -le 0) { $NextEpisode = $Episode + 1 }
Copy-Item $tpl $dest -Recurse
$pjPath = Join-Path $dest "project.json"
$pj = Get-Content $pjPath -Raw | ConvertFrom-Json
$pj.slug = $Slug
$pj.series = $Series
$pj.episode = $Episode
$pj.episodeTitle = $EpisodeTitle
$pj.nextEpisode = $NextEpisode
$pj.nextTitle = $NextTitle
$pj.titleFill = $TitleFill
$pj.out = "outputs/${Slug}_Ep$Episode.mp4"
$json = $pj | ConvertTo-Json -Depth 12
[IO.File]::WriteAllText($pjPath, $json, (New-Object System.Text.UTF8Encoding($false)))
foreach ($d in @("audio\source", "audio\parts", "audio\work", "images\meta", "docs", "outputs", "work\previews", "work\logs", "work\qa")) {
  New-Item -ItemType Directory -Force -Path (Join-Path $dest $d) | Out-Null
}
if ($SetActive) { [IO.File]::WriteAllText((Join-Path $repo "projects\active.txt"), "$Slug`n", (New-Object System.Text.UTF8Encoding($false))) }
Write-Output "created project '$Slug' ($Series Ep$Episode) -> $dest"
Write-Output ("preview:  node `"" + (Join-Path $repo "tools\shot.js") + "`" --project $Slug `"" + (Join-Path $dest "work\previews") + "`" 1.0 5.0 10.5")
Write-Output ("render:   powershell -File `"" + (Join-Path $repo "tools\render.ps1") + "`" -Project $Slug -NoAudio -Frames 90")
Write-Output "next: edit project.json + js/sets.js + js/shots.js (see README.md)"
