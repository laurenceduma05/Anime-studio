#!/usr/bin/env python3
"""Assemble legacy/ep1/story.html for PITONG TAON Ep1: timing.json + bg images (data URLs) + chars.js + scene.js."""
import base64, json, pathlib

BASE = pathlib.Path(__file__).resolve().parents[1]
EP = BASE / 'legacy' / 'ep1'
BG = BASE / 'images' / 'meta'
timing = json.loads((EP / 'timing.json').read_text(encoding='utf-8'))
bg_names = ['ep1_01_campus_gate_golden', 'ep1_02_campus_corridor_day', 'ep1_03_library_afternoon', 'ep1_04_milktea_shop_day',
            'ep1_05_milktea_shop_rainy_night', 'ep1_06_campus_bleachers_golden', 'ep1_07_overpass_dusk', 'ep1_08_eli_apartment_night',
            'ep1_09_mia_dorm_night', 'ep1_10_clinic_room_day', 'ep1_11_hospital_er_night', 'ep1_12_hospital_corridor_night',
            'ep1_13_university_corridor_night', 'ep1_14_rainy_street_cafe_night', 'ep1_15_seven_hearts_desk',
            'ep1_16_hospital_garden_dawn', 'ep1_17_mia_bed_tears', 'ep1_18_rain_window_title']
bg_data = {}
for n in bg_names:
    p = BG / (n + '.jpg')
    assert p.exists(), p
    bg_data[n] = 'data:image/jpeg;base64,' + base64.b64encode(p.read_bytes()).decode('ascii')
chars = (EP / 'js' / 'chars.js').read_text(encoding='utf-8')
scene = (EP / 'js' / 'scene.js').read_text(encoding='utf-8')
html = f"""<!doctype html>
<html><head><meta charset="utf-8"><title>Pitong Taon - Episode 1</title>
<style>html,body{{margin:0;padding:0;background:#000;overflow:hidden}}canvas{{display:block}}</style></head>
<body><canvas id="c" width="1080" height="1920"></canvas>
<script>window.EP = {json.dumps(timing, ensure_ascii=False)};</script>
<script>window.BG_DATA = {json.dumps(bg_data)};</script>
<script>
{chars}
</script>
<script>
{scene}
</script>
<script>
(async () => {{
  const loadImg = (src) => new Promise((res, rej) => {{ const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img load')); im.src = src; }});
  window.BG = {{}};
  for (const k of Object.keys(window.BG_DATA)) window.BG[k] = await loadImg(window.BG_DATA[k]);
  window.sceneReady = true;
}})();
</script>
</body></html>
"""
(EP / 'story.html').write_text(html, encoding='utf-8')
print('story.html', len(html), 'bytes,', len(bg_data), 'bgs')
