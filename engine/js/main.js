// Anim Studio engine - generic director: three.js 3D sets + 2D ink actors + 2D overlay/captions.
// Project-specific files live in /project: project.json, timing.json, js/sets.js, js/shots*.js (and optional js/rig.js).
import * as THREE from 'three';
import { clamp, clamp01, seg, smooth } from './util.js';
import { TD, SHOTS, captions } from './timing.js';
import { PROJECT } from './project.js';
import { rainOverlay, petalsOverlay } from './fx.js';
import { orbit, traumaShake } from './camera.js';

const W = 1080, H = 1920;
const out = document.getElementById('out');
const ctx2d = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x000000, 10, 40);
const cam = new THREE.PerspectiveCamera(38, W / H, 0.05, 200);
cam.position.set(0, 1.3, 6);
const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5;
sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);
const rim = new THREE.DirectionalLight(0xffffff, 0); scene.add(rim); scene.add(rim.target);
const fill = new THREE.PointLight(0xffffff, 0, 12, 2); scene.add(fill);
// per-set data comes from project.json
let NIGHT_SETS = {}, GOLD_SETS = {}, GRADES = {};
const bA = document.createElement('canvas'); bA.width = 270; bA.height = 480; const bAc = bA.getContext('2d');

let sets = null, ACT = {}, FPS = 30, DURATION = 30, TOTAL_FRAMES = 900;

let activeSet = null;
function useSet(name) {
  const s = sets[name]; if (!s) throw new Error('no set ' + name);
  if (activeSet && activeSet !== s) activeSet.g.visible = false;
  activeSet = s; s.g.visible = true;
  const f = s.fog || { c: 0x000000, n: 20, f: 60 };
  scene.fog.color.setHex(f.c); scene.fog.near = f.n; scene.fog.far = f.f;
  const hm = s.hemi || ['#ffffff', '#888888', 1.0];
  hemi.color.set(hm[0]); hemi.groundColor.set(hm[1]); hemi.intensity = hm[2];
  const su = s.sun || { c: '#ffffff', i: 2.5, p: [3, 6, 4], t: [0, 1, 0], sh: 6 };
  sun.color.set(su.c); sun.intensity = su.i; sun.position.set(su.p[0], su.p[1], su.p[2]); sun.target.position.set(su.t[0], su.t[1], su.t[2]);
  const sh = su.sh || 6; sun.shadow.camera.left = -sh; sun.shadow.camera.right = sh; sun.shadow.camera.top = sh; sun.shadow.camera.bottom = -sh; sun.shadow.camera.updateProjectionMatrix();
  renderer.toneMappingExposure = s.exposure || 1.05;
  // light rig: stronger key, lower ambient fill, cool/warm rim from the opposite side
  const night = !!NIGHT_SETS[name], gold = !!GOLD_SETS[name];
  sun.intensity = su.i * (night ? 1.05 : 1.25);
  hemi.intensity = hm[2] * (night ? 0.92 : 0.8);
  rim.color.set(night ? '#7fa8ff' : gold ? '#ffb070' : '#fff0dc');
  rim.intensity = night ? 1.15 : gold ? 1.45 : 0.95;
  const rm = s.rim || { c: rim.color.getHexString(), i: rim.intensity, p: [-su.p[0], su.p[1] * 0.55, -su.p[2] * 0.8] };
  rim.color.set(rm.c || '#ffffff'); rim.intensity = rm.i === undefined ? rim.intensity : rm.i;
  rim.position.set(rm.p ? rm.p[0] : -su.p[0], rm.p ? rm.p[1] : su.p[1] * 0.55, rm.p ? rm.p[2] : -su.p[2] * 0.8);
  rim.target.position.set(su.t[0], su.t[1], su.t[2]);
  const fl = s.fill || { c: '#ffffff', i: 0, p: [0, 2, 2], dist: 12 };
  fill.color.set(fl.c || '#ffffff'); fill.intensity = fl.i || 0;
  fill.position.set((fl.p || [0, 2, 2])[0], (fl.p || [0, 2, 2])[1], (fl.p || [0, 2, 2])[2]);
  fill.distance = fl.dist || 12;
  return s;
}

// ---- per-frame fx state + context for shots ----
let FX = null;
const C = {
  cam(x, y, z, lx, ly, lz, fov = 38, roll = 0) {
    cam.position.set(x, y, z); cam.fov = fov; cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(lx, ly, lz); cam.updateProjectionMatrix();
  },
  key(lt, keys) {
    // keys: [[lt, x,y,z, lx,ly,lz, fov, roll?], ...]
    if (lt <= keys[0][0]) { const k = keys[0]; return C.cam(k[1], k[2], k[3], k[4], k[5], k[6], k[7] || 38, k[8] || 0); }
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (lt <= b[0]) { const u = smooth(seg(lt, a[0], b[0])); return C.cam(...[1, 2, 3, 4, 5, 6].map(j => a[j] + (b[j] - a[j]) * u), a[7] + ((b[7] || 38) - (a[7] || 38)) * u, (a[8] || 0) + ((b[8] || 0) - (a[8] || 0)) * u); }
    }
    const k = keys[keys.length - 1]; return C.cam(k[1], k[2], k[3], k[4], k[5], k[6], k[7] || 38, k[8] || 0);
  },
  orbit(lt, keys) { const k = orbit(keys, lt); return C.cam(k.x, k.y, k.z, k.tx, k.ty, k.tz, k.fov, k.roll); },
  shake(a) { FX.trauma = Math.max(FX.trauma, clamp01(a)); },
  zoom(z, x = 540, y = 960) { if (z > FX.zoom) { FX.zoom = z; FX.zoomAt = [x, y]; } },
  show(kind, x, y, z, opts = {}) { const a = ACT[kind]; if (!a) throw new Error('no actor ' + kind); a.place(x, y, z, opts); return a; },
  hide(kind) { ACT[kind].root.visible = false; },
  ov(fn) { FX.ov.push(fn); },
  rain(alpha, heavy = false) { FX.rain = Math.max(FX.rain, alpha); if (heavy) FX.heavy = true; },
  petals(alpha) { FX.petals = Math.max(FX.petals, alpha); },
  fade(a) { FX.fade = Math.max(FX.fade, clamp01(a)); },
  flash(a) { FX.flash = Math.max(FX.flash, clamp01(a)); },
  setUser() { return activeSet ? activeSet.userData : null; },
  proj(x, y, z) {
    cam.updateMatrixWorld(); const v = new THREE.Vector3(x, y, z).project(cam);
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, behind: v.z > 1 };
  },
};
const A = C;

function shotAt(t) {
  let best = null;
  for (const s of SHOTS) if (t >= s.t0 - 1e-6 && t < s.t1 - 1e-6) { best = s; break; }
  if (best) return best;
  // outside: clamp
  let last = SHOTS[0];
  for (const s of SHOTS) if (t >= s.t0) last = s;
  return last;
}

function drawCaptions(t) {
  ctx2d.setTransform(1, 0, 0, 1, 0, 0);
  const caps = captions();
  for (const c of caps) {
    if (t >= c.t0 && t < c.t1) {
      const pop = 1 + 0.05 * (1 - (1 - Math.pow(1 - clamp01((t - c.t0) / 0.12), 3)));
      ctx2d.save();
      ctx2d.textAlign = 'center'; ctx2d.textBaseline = 'middle';
      // word-wrap up to 3 balanced lines and shrink the font until every line fits the safe width
      const MAXW = 940, words = c.text.split(' '); let fs = 74, lines;
      for (;;) {
        ctx2d.font = fs + 'px "Arial Black", "Arial Bold", Arial, sans-serif';
        lines = []; let cur = '';
        for (const w of words) {
          const t = cur ? cur + ' ' + w : w;
          if (cur && ctx2d.measureText(t).width > MAXW) { lines.push(cur); cur = w; } else cur = t;
        }
        if (cur) lines.push(cur);
        if ((lines.length <= 3 && lines.every(l => ctx2d.measureText(l).width <= MAXW)) || fs <= 42) break;
        fs -= 4;
      }
      const lh = fs * 1.14;
      ctx2d.translate(540, 1624); ctx2d.scale(pop, pop);
      ctx2d.lineJoin = 'round'; ctx2d.miterLimit = 2;
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < lines.length; i++) {
          const yy = (i - (lines.length - 1) / 2) * lh;
          if (pass === 0) { ctx2d.fillStyle = 'rgba(0,0,0,0.5)'; ctx2d.fillText(lines[i], 4, yy + 7); }
          else if (pass === 1) { ctx2d.strokeStyle = '#000000'; ctx2d.lineWidth = 20; ctx2d.strokeText(lines[i], 0, yy); ctx2d.lineWidth = 18; ctx2d.strokeText(lines[i], 0, yy); }
          else { ctx2d.fillStyle = '#ffffff'; ctx2d.fillText(lines[i], 0, yy); }
        }
      }
      ctx2d.restore();
      break;
    }
  }
}

function renderAt(t) {
  t = clamp(t, 0, DURATION);
  const shot = shotAt(t);
  const lt = t - shot.t0, dur = shot.t1 - shot.t0, u = clamp01(lt / Math.max(0.001, dur));
  useSet(shot.set);
  for (const k of Object.keys(ACT)) ACT[k].root.visible = false;
  FX = { rain: 0, heavy: false, petals: 0, fade: 0, flash: 0, ov: [], trauma: 0, zoom: 1, zoomAt: [540, 960] };
  // default camera (shots override)
  C.cam(0, 1.25, 6.5, 0, 1.0, 0, 38, 0);
  shot.run(lt, t, u, dur, A, shot);
  if (FX.trauma > 0) {
    const s = traumaShake(t, FX.trauma);
    cam.translateX(s.x); cam.translateY(s.y); cam.rotateX(s.pitch); cam.rotateY(s.yaw); cam.rotateZ(s.roll);
    cam.updateMatrixWorld();
  }
  for (const k of Object.keys(ACT)) if (ACT[k].root.visible) ACT[k].billboard(cam);
  renderer.render(scene, cam);
  // ---- post: grade filter -> soft bloom -> split-tone tint ----
  const gr = GRADES[shot.set] || {};
  ctx2d.setTransform(1, 0, 0, 1, 0, 0);
  ctx2d.filter = gr.f || 'saturate(1.08) contrast(1.04)';
  if (FX.zoom > 1.001) {
    // 2D punch-in zoom around a screen focus point
    ctx2d.fillStyle = '#04060c'; ctx2d.fillRect(0, 0, W, H);
    ctx2d.save(); ctx2d.translate(FX.zoomAt[0], FX.zoomAt[1]); ctx2d.scale(FX.zoom, FX.zoom); ctx2d.translate(-FX.zoomAt[0], -FX.zoomAt[1]);
    ctx2d.drawImage(renderer.domElement, 0, 0); ctx2d.restore();
  } else ctx2d.drawImage(renderer.domElement, 0, 0);
  ctx2d.filter = 'none';
  if (gr.bloom) {
    bAc.setTransform(1, 0, 0, 1, 0, 0); bAc.clearRect(0, 0, 270, 480);
    bAc.filter = 'brightness(1.18) contrast(1.9) blur(3px)';
    bAc.drawImage(renderer.domElement, 0, 0, 270, 480);
    bAc.filter = 'none';
    ctx2d.save(); ctx2d.globalCompositeOperation = 'screen'; ctx2d.globalAlpha = gr.bloom;
    ctx2d.filter = 'blur(10px)'; ctx2d.drawImage(bA, 0, 0, W, H); ctx2d.restore();
  }
  if (gr.tint) {
    const tg = ctx2d.createLinearGradient(0, 0, 0, H);
    tg.addColorStop(0, gr.tint[0]); tg.addColorStop(1, gr.tint[1]);
    ctx2d.save(); ctx2d.globalCompositeOperation = 'soft-light'; ctx2d.fillStyle = tg; ctx2d.fillRect(0, 0, W, H); ctx2d.restore();
  }
  if (FX.petals > 0.01) petalsOverlay(ctx2d, t, FX.petals);
  if (FX.rain > 0.01) rainOverlay(ctx2d, t, FX.rain, FX.heavy);
  for (const fn of FX.ov) { ctx2d.save(); fn(ctx2d, t, lt, u, dur); ctx2d.restore(); }
  drawCaptions(t);
  // soft vignette for cinema feel
  const vg = ctx2d.createRadialGradient(540, 900, 480, 540, 960, 1250);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,6,18,0.34)');
  ctx2d.fillStyle = vg; ctx2d.fillRect(0, 0, W, H);
  if (FX.fade > 0.002) { ctx2d.fillStyle = `rgba(2,3,10,${FX.fade.toFixed(3)})`; ctx2d.fillRect(0, 0, W, H); }
  if (FX.flash > 0.002) { ctx2d.fillStyle = `rgba(255,255,255,${FX.flash.toFixed(3)})`; ctx2d.fillRect(0, 0, W, H); }
}

window.setFrame = function (f, fps) {
  fps = fps || FPS;
  renderAt(Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(f))) / fps);
  return true;
};

const mod = (p) => import(p.startsWith('/') ? p : '/project/' + p);

(async () => {
  const pr = await fetch('/project/project.json'); if (!pr.ok) throw new Error('project.json HTTP ' + pr.status);
  const data = await pr.json(); Object.assign(PROJECT, data);
  const tr = await fetch('/project/timing.json'); if (!tr.ok) throw new Error('timing.json HTTP ' + tr.status);
  TD.data = await tr.json();
  FPS = TD.data.fps || 30; DURATION = TD.data.total; TOTAL_FRAMES = TD.data.frames || Math.round(DURATION * FPS);
  window.TOTAL_FRAMES = TOTAL_FRAMES; window.FPS = FPS; window.DURATION = DURATION; window.PROJECT = PROJECT;
  document.title = `${PROJECT.series || 'Anim Studio'} - Episode ${PROJECT.episode || 1}`;
  NIGHT_SETS = {}; for (const k of PROJECT.nightSets || []) NIGHT_SETS[k] = 1;
  GOLD_SETS = {}; for (const k of PROJECT.goldSets || []) GOLD_SETS[k] = 1;
  GRADES = PROJECT.grades || {};
  const setsMod = await mod(PROJECT.sets || 'js/sets.js');
  const rigMod = await mod(PROJECT.rig || '/engine/js/rig.js');
  sets = setsMod.buildSets(scene);
  ACT = {};
  for (const [name, kind] of Object.entries(PROJECT.actors || { hero: 'eli' })) {
    const a = rigMod.makeActor(kind); ACT[name] = a; scene.add(a.root);
  }
  for (const f of (PROJECT.shots || ['js/shots.js'])) await mod(f);
  SHOTS.sort((a, b) => a.t0 - b.t0);
  // verify contiguity
  for (let i = 1; i < SHOTS.length; i++) { if (Math.abs(SHOTS[i].t0 - SHOTS[i - 1].t1) > 0.02) console.warn('shot gap/overlap', i, SHOTS[i - 1].t1, SHOTS[i].t0, SHOTS[i].name || ''); }
  window.SCENE_INFO = { shots: SHOTS.length, first: SHOTS[0].t0, last: SHOTS[SHOTS.length - 1].t1, format: `${TOTAL_FRAMES}@${FPS}` };
  window.sceneReady = true;
})().catch(e => { console.error('INIT FAIL', e && e.stack || e); throw e; });
