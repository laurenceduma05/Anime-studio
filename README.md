# Anim Studio

Generic Tagalog vertical-short animation studio: **2D ink cast in 3D sets** (three.js), captured as JPEG frames by a **Rust renderer** (`renderer/rust_renderer.exe`) piped to H.264/AAC mp4. No AI images, no PNG frame dumps, no WSL for rendering (Windows/PowerShell only; WSL only for whisper alignment + Python build/SFX).

`projects/pitong_taon` is the shipped reference title (Pitong Taon Ep1, 7:06). New titles are scaffolded from `templates/title`.

## Samples

Starter template (`templates/title`, 12s: title card → dawn walk → night two-shot → end card), rendered straight from this repo with `tools/shot.js` (1080x1920, downscaled for the README):

<table>
<tr>
<td><img src="docs/samples/template_01_title.jpg" width="200" alt="Template title card"></td>
<td><img src="docs/samples/template_02_dawn.jpg" width="200" alt="Template dawn walk"></td>
<td><img src="docs/samples/template_03_night.jpg" width="200" alt="Template night two-shot"></td>
<td><img src="docs/samples/template_04_endcard.jpg" width="200" alt="Template end card"></td>
</tr>
</table>

## Layout

```
engine/                 generic runtime (shared by every project)
  index.html            importmap (three) + canvas 1080x1920
  js/main.js            director: loads /project/project.json + timing.json, builds sets + actors, runs SHOTS, grades, captions
  js/project.js         PROJECT metadata (filled from project.json)
  js/timing.js          TD.data, SHOTS[], caption/word helpers (talk, speaking, P/W/We/Q)
  js/rig.js             ink actor rig: makeActor('eli'|'mia'|'bea'|'doc'|'ina'|'anak'|'anak_older'|'jinnie_bata'|'domeng'|'domeng_maayos'|'ising'|'jinnie'|'jinnie_guro'), poseStand/Walk/Sit/Cry/Laugh, mixPose, blinkAt, hair/cloth wind
  js/fx.js              2D overlay FX: titleText, hearts, sparkle, bubbles, rain, petals, ...
  js/camera.js          camera rig math: orbit(keys, lt) driver + traumaShake(t, trauma) smooth noise
  js/util.js            math + three.js kit (Kit, makeSky, glowSprite, canvasTex, ...)
  vendor/three.module.js
projects/
  active.txt            default project slug
  <slug>/               one title = one folder
    project.json        title strings, actors, sets, grades, QA sample times, audio mix
    timing.json         total/frames/fps + paras (word timings) + captions + anchors
    js/sets.js          buildSets(scene) -> { setName: { g, fog, hemi, sun, exposure, userData } }
    js/shots*.js        SHOTS.push({ t0, t1, set, name, run(lt, t, u, dur, A) })
    audio/ images/ docs/ outputs/ work/   per-title assets + results
    tools/              per-title build scripts (Pitong keeps its legacy v1 + align scripts here)
  pitong_taon/          ported reference project
templates/title/        blank starter (2 sets, title card + walk + two-shot + end card, 12s)
tools/
  new_title.ps1         scaffold projects/<slug> from templates/title
  shot.js               preview stills at chosen seconds (headless Edge)
  capture.js            streaming JPEG capture server for rust_renderer (serves /engine + /project)
  render.ps1            render a project to mp4 (reads timing.json/project.json)
  qa.ps1                ffprobe, ebur128, decode scan, contact sheets, shot strip, determinism, PNG check
  build_vo.ps1          concat audio/source/*.mp3 -> audio/work/vo_full.wav + vo16k.wav + audio_layout.json
  mix_audio.ps1         vo_full.wav + optional SFX -> mix_final.wav (limiter 0.84) + ebur128
  sheet.ps1             contact sheet from preview stills
  whisper.sh            whisper.cpp runner (WSL side) for word alignment
renderer/               Rust renderer (prebuilt bin/rust_renderer.exe; rebuild: cargo build --release -> target/release/)
docs/samples/           README sample stills (template_01..04.jpg)
```

## New title in 4 steps

```powershell
cd C:\Users\laure\Videos\Anim_Studio
powershell -File tools\new_title.ps1 -Slug alon_at_buwan -Series "Alon at Buwan" -Episode 1 `
  -NextEpisode 2 -NextTitle "Ang Huling Alon" -SetActive

# preview stills (seconds) into projects\alon_at_buwan\work\previews
node tools\shot.js --project alon_at_buwan projects\alon_at_buwan\work\previews 1.2 4.5 7.5 10.5

# silent 3s test render, then full render (auto-picks audio\work\mix_final.wav if present)
powershell -File tools\render.ps1 -Project alon_at_buwan -NoAudio -Frames 90
powershell -File tools\render.ps1 -Project alon_at_buwan
```

Then edit, in your project folder:
- `project.json` — series/episode/next-title strings, `titleFill`, `actors`, `nightSets`, `goldSets`, `grades`, `out`, `audio`, `qaTimes`, `qaStrip`.
- `js/sets.js` — add set makers to `makers` in `buildSets(scene)`. Each returns `{ g, fog:{c,n,f}, hemi:[top,ground,int], sun:{c,i,p,t,sh}, rim:{c,i,p}, fill:{c,i,p,dist}, exposure, userData }`. `rim` adds a cool/warm backlight; `fill` adds a colored face-fill point light.
- `js/shots.js` — push shots with contiguous times summing to `timing.json.total`. Inside `run(lt, t, u, dur, A)`:
  - `A.key(lt, [[lt, x,y,z, lx,ly,lz, fov, roll?], ...])` or `A.cam(...)` to move camera
  - `A.orbit(lt, [[lt, tx,ty,tz, yaw,pitch,dist, fov, roll?], ...])` — orbit/boom rig around a target (yaw 0 = front, yaw > 0 = orbit right, pitch > 0 = crane above, dist = boom length); smooth easing between keys
  - `A.shake(trauma)` — trauma-based impact shake (trauma² falloff, smooth Perlin-style noise, camera-space x/y/yaw/pitch/roll; call per frame with your decaying value)
  - `A.zoom(z, x, y)` — 2D punch-in zoom around a screen focus point (e.g. `A.proj(...)` of the impact spot)
  - `A.show('eli', x, y, z)` returns actor (`setPose`, `face(expr, mouth, blink)`), `A.hide('eli')`
  - wind is on by default in `poseStand`/`poseWalk`/`poseSit` (hair, ribbon, skirt/cardigan hems sway); tune with `poseStand(t, seed, { wind: 0.55, windDir: 1 })` or `poseWalk(t, { wind: 1.1, windSeed: 0.3 })`, `wind: 0` turns it off
  - `A.ov(g => {...})` 2D overlay (use `titleText`, `floatHearts`, ...), `A.fade(a)`, `A.flash(a)`, `A.rain(a, heavy)`, `A.petals(a)`
  - strings: `PROJECT.series`, `PROJECT.episode`, `PROJECT.nextEpisode`, `PROJECT.nextTitle`, `PROJECT.titleFill`
- Imports inside project js must be absolute engine paths: `/engine/js/timing.js`, `/engine/js/rig.js`, `/engine/js/util.js`, `/engine/js/fx.js`, `/engine/js/project.js`.

## Voice-over + audio

1. Drop ElevenLabs parts as `audio/source/*.mp3` (numeric order).
2. `powershell -File tools\build_vo.ps1 -Project <slug>` → `audio/work/vo_full.wav`, `vo16k.wav`, `audio_layout.json` (intro 2.2s, gap 0.28s, outro 2.9s; override via `-Intro -Gap -Outro` or `project.json` `audioIntro/audioGap/audioOutro`).
3. Align words with whisper (WSL side, `tools\whisper.sh`) into `timing.json` (see `projects/pitong_taon/tools/align_ep1.py` as the reference aligner; captions are `timing.json.captions`).
4. Optional SFX bed and/or background music: set `project.json.audioMix.sfx` (`voGainDb` too) and `audioMix.bgm` + `audioMix.bgmGainDb` (BGM trimmed to total, 1.2s fade-in, 3.5s fade-out), then `powershell -File tools\mix_audio.ps1 -Project <slug>` → `audio/work/mix_final.wav` + ebur128 printout.

`timing.json` minimal shape:

```json
{ "total": 426.657, "frames": 12800, "fps": 30,
  "paras": [ { "i": 0, "start": 2.2, "end": 8.0, "words": [ {"w": "Isang", "t0": 2.2, "t1": 2.6} ], "quotes": [] } ],
  "captions": [ { "t0": 2.2, "t1": 5.4, "text": "..." } ], "anchors": [] }
```

Shots can ignore `paras` entirely and key off fixed seconds (see template).

## QA

```powershell
powershell -File tools\qa.ps1 -Project <slug>            # project.json.out
powershell -File tools\qa.ps1 -Project <slug> -Video path\to.mp4
```

Writes `work/qa/` (contact sheets every 6s, `shot_strip.jpg`, determinism pair, ebur/decode logs) and prints frame count, LUFS/true peak, decode errors, determinism N/N, PNG count. Sample times come from `project.json` (`qaTimes` for determinism, `qaStrip` for shot strip) or spread evenly.

## Renderer

`renderer/src/main.rs` is project-agnostic: `--frames --fps --out --capture-js --audio --duration --crf --vf --log --start --ffmpeg`. `tools/render.ps1` sets `ANIM_PROJECT=<slug>` (inherited by `capture.js`, which also accepts `--project`), reads frames/fps/total from the project's `timing.json`, picks audio from `project.json.audio`, and pipes JPEG frames (no PNGs). Rebuild with `cd renderer; cargo build --release` if you edit the Rust source.

Output standard: 1080x1920 vertical 30fps, H.264 High yuv420p + AAC-LC 48k stereo, CRF 18, `scale=in_range=full:out_range=tv,format=yuv420p`, ~-14 LUFS, TP <= -1 dBFS.

## Reference project: pitong_taon

- `js/sets.js` (17 procedural sets), `js/shots1-3.js` (intro + P1..P18 + end card), `timing.json` (aligned VO, 12800 frames / 426.667s), `audio/` (9 source mp3s; `audio/work/` mixes are generated, not committed), `images/meta` (blueprint refs only — never shown in video), `docs/`; the shipped `outputs/Pitong_Taon_Ep1.mp4` is not committed (see "What is not in git").
- `tools/` holds the story-specific pipeline: `align_ep1.py`, `gen_sfx_ep1.py`, `ep1_sil.py`, `assemble_ep1.py`, `make_prompts_ep1.ps1`, `split_eleven_ep1.ps1`, `whisper_ep1_align.sh`, `num1_whisper.sh`, and legacy v1 helpers `ep1_capture.js`, `ep1_shot.js`, `qa_ep1.ps1` (v1 lives in `legacy/ep1/`).
- Verified from this copy: generic `shot.js` previews, `qa.ps1 -Project pitong_taon` (12800 frames, -14.4 LUFS, TP -1.1 dBFS, 0 decode errors, determinism 8/8, 0 PNGs, sha256 B723A588...E288), and a template project 3-frame `rust_renderer` pipe render.

## Setup (fresh PC)

Source, assets, three.js and the prebuilt Rust renderer are in the repo. These external tools are **not** in git and are expected at the paths below (edit the path in the script if your PC differs):

| Tool | Used for | Expected path (hardcoded in) | Where to get |
|---|---|---|---|
| Windows + PowerShell 5.1 | runs all `.ps1` tools | built in | — |
| Node.js 20+ (tested v26.13) | preview/capture/QA servers | `C:\Program Files\nodejs\node.exe` (`tools\qa.ps1`) | https://nodejs.org |
| Microsoft Edge | headless WebGL canvas | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` (`tools\capture.js`, `tools\shot.js`) | preinstalled on Windows |
| puppeteer-core | drives Edge | `C:\Users\laure\tools\node_modules` (`capture.js`, `shot.js`) | `mkdir C:\Users\laure\tools; cd C:\Users\laure\tools; npm init -y; npm i puppeteer-core` |
| FFmpeg + ffprobe 9.1 | H.264/AAC encode, probes, QA, VO/SFX mix | `C:\Users\laure\tools\ffmpeg\ffmpeg.exe` (`render.ps1`, `qa.ps1`, `build_vo.ps1`, `mix_audio.ps1`, `sheet.ps1`) | https://www.gyan.dev/ffmpeg/builds/ (essentials) |
| Rust renderer | JPEG frames → ffmpeg pipe | `renderer\bin\rust_renderer.exe` (committed prebuilt; `render.ps1` falls back to `renderer\target\release\`) | already in repo. Only to rebuild: install Rust (https://rustup.rs) then `cd renderer; cargo build --release` |
| Sprite Fusion normals | Generate normal maps from PNG sprites/sheets/animations for future 2.5D lighting | `tools\spritefusion-sprite-normals\` (MIT, Rust CLI) | already in repo; build with `cd tools\spritefusion-sprite-normals; cargo build --release --locked` |
| three.js r170 | 3D sets | vendored `engine/vendor/three.module.js` (MIT) | already in repo, no install |
| Python 3 + whisper.cpp (WSL, optional) | word alignment only (`tools/whisper.sh`, `projects/pitong_taon/tools/align_ep1.py`) | WSL ears dir, override with `WHISPER_DIR` | whisper.cpp + ggml model; **not needed** for preview/QA/render |

Before first run on another PC, update the hardcoded tool paths (`C:\Users\laure\tools\...`) in `tools\capture.js`, `tools\shot.js`, `tools\render.ps1`, `tools\qa.ps1`, `tools\build_vo.ps1`, `tools\mix_audio.ps1`, `tools\sheet.ps1`. Project tools under `projects/pitong_taon/tools/` (alignment, SFX gen) are optional extras.

**Is the PC capable?** Rendering only needs Node + Edge + puppeteer-core + ffmpeg + `rust_renderer.exe`; no dedicated GPU or Rust compiler required. Tested on: AMD Ryzen 3 (4 cores / 8 threads), 7.3 GB RAM (1.3 GB free), Radeon integrated graphics (512 MB), 77 GB free disk, Node v26.13, ffmpeg 9.1 — 10 s / 300 frames at 1080x1920 rendered in **36 s (8.2 fps)**; full Pitong Ep1 (12,800 frames) ran at 12.3 fps (~17 min). Any 8 GB Windows PC with Edge works; 16 GB RAM recommended for long renders.

## What is not in git

Ignored via `.gitignore` because they are large or regenerable:
- `projects/*/outputs/` — rendered mp4s (e.g. Pitong Ep1, 205 MB; render with `tools\render.ps1` or use the original `C:\Users\laure\Videos\Pitong_Taon\outputs\`). The `outputs/` folder in each project is created automatically on render.
- `projects/*/audio/work/` — generated wavs (`vo_full.wav`, `mix_final.wav`, `sfx_ep1.wav`); rebuild with `tools\build_vo.ps1` / `tools\mix_audio.ps1`.
- `projects/*/work/` — previews, QA sheets, logs (regenerated by `shot.js` / `qa.ps1` / `render.ps1`).
- `renderer/target/` — Rust build output. The prebuilt Windows binary is committed at `renderer/bin/rust_renderer.exe` (493 KB).

Committed: engine + tools + template + per-project source (`project.json`, `timing.json`, `js/`, `audio/source` mp3s + parts, `images/meta` blueprints, `docs/`, project tools, legacy v1 html/js).
