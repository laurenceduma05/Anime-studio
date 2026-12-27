$ErrorActionPreference = 'Stop'
$d = Split-Path $PSScriptRoot -Parent
$raw = Get-Content "$d\docs\ELEVENLABS_EP1_PASTE.txt" -Raw
$paras = ($raw -split "(`r?`n){2,}") | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' }
Write-Output ("paragraphs: " + $paras.Count)
$labels = @(
  "Image 1 campus gate golden - meeting Mia (hook)", "Image 2 campus corridor day - walking to class",
  "Image 3 library afternoon - falling in love", "Image 4 milk tea shop day - 7-year promise",
  "Image 15 seven hearts desk - 'Pitong taon? Kahit pitumpu.'", "Image 6 bleachers golden - months pass",
  "Image 7 overpass dusk - dizzy, 'vitamins ko lang'", "Image 8 Eli apartment night - rejects job abroad",
  "Image 9 Mia dorm night - chest pain, hidden pills", "Image 10 clinic room day - weak heart, surgery",
  "Image 11 hospital ER night - Eli sees her, she lies", "Image 12 hospital corridor night - waiting alone",
  "Image 16 hospital garden dawn - 'dito tayo ikakasal'", "Image 17 Mia bed tears - 'kailangan kitang pakawalan'",
  "Image 5 milk tea shop rainy night - breakup", "Image 14 rainy street cafe night - walks out in the rain",
  "Image 13 university corridor night - CLIFFHANGER collapse", "Image 18 rain window title - Episode 2 tease"
)
$pdir = Join-Path $d "audio\parts"
New-Item -ItemType Directory -Force -Path $pdir | Out-Null
Get-ChildItem $pdir -Filter "ep1_part_*.txt" -ErrorAction SilentlyContinue | Remove-Item -Force
$md = New-Object System.Collections.ArrayList
[void]$md.Add('# PITONG TAON - Episode 1 ElevenLabs script (NUMBERED PARTS)')
[void]$md.Add('')
[void]$md.Add('Voice: Askeladd - Deep, Natural, and Clear. Paste ONE part at a time into ElevenLabs (copy the whole text of the part, nothing else). Parts are in order; Part 9 ends on the cliffhanger + Episode 2 tease. Paste-ready plain files are also in the `audio\parts` folder (ep1_part_01.txt ... ep1_part_09.txt).')
[void]$md.Add('')
$n = 0
for ($i = 0; $i -lt $paras.Count; $i += 2) {
  $n++
  $chunk = @($paras[$i])
  $lab = @($labels[$i])
  if ($i + 1 -lt $paras.Count) { $chunk += $paras[$i + 1]; $lab += $labels[$i + 1] }
  $txt = ($chunk -join "`n`n") + "`n"
  $pf = Join-Path $pdir ("ep1_part_{0:D2}.txt" -f $n)
  Set-Content -Path $pf -Value $txt -Encoding UTF8
  [void]$md.Add("## PART $n  (" + ($lab -join " | ") + ")")
  [void]$md.Add('')
  [void]$md.Add($chunk -join "`n`n")
  [void]$md.Add('')
  Write-Output ("Part {0}: {1} chars, {2} paragraphs -> {3}" -f $n, $txt.Length, $chunk.Count, (Split-Path $pf -Leaf))
}
Set-Content -Path "$d\docs\ELEVENLABS_EP1_NUMBERED.md" -Value ($md -join "`n") -Encoding UTF8
Write-Output "wrote ELEVENLABS_EP1_NUMBERED.md"
