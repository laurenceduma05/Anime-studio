// Starter procedural 3D sets for a new Anim Studio title (two moods of one stage).
// Add your own makers to the table in buildSets(scene); each returns { g, fog, hemi, sun, exposure, userData }.
import * as THREE from 'three';
import { Kit, makeSky } from '/engine/js/util.js';

const BULB = new THREE.MeshBasicMaterial({ color: '#ffe6a8', fog: false });

function stringLights(g, K, x0, x1, yEnds, sag, z, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = x0 + (x1 - x0) * u;
    pts.push(new THREE.Vector3(x, yEnds - sag * 4 * u * (1 - u), z));
  }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#141a30' })));
  for (let i = 1; i < n; i++) {
    const p = pts[i];
    K.sph(0.055, '#ffe6a8', p.x, p.y - 0.08, p.z, { mat: BULB, shadow: false, seg: 8, seg2: 6 });
    if (i % 2 === 0) g.add(K.glow(p.x, p.y - 0.08, p.z + 0.05, 0.85, '#ffcf80', 0.5));
  }
}

function buildStage(night) {
  const g = new THREE.Group(), K = new Kit(g);
  if (night) {
    g.add(makeSky('#070c1e', '#15224c', '#0c1226'));
    K.plane(14, 14, '#232c4a', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.55, metal: 0.05 });
    // moon + glow
    g.add(K.glow(0, 3.6, -7.5, 9, '#cfe0ff', 0.55));
    K.sph(0.55, '#eef4ff', 0, 3.6, -8, { mat: new THREE.MeshBasicMaterial({ color: '#eef4ff', fog: false }), shadow: false });
    // skyline blocks with lit windows
    for (let i = 0; i < 9; i++) {
      const w = 0.9 + 0.5 * (i % 3), h = 1.2 + 1.5 * ((i * 37) % 5) / 4, x = -7 + i * 1.75;
      K.box(w, h, 0.8, '#182242', x, h / 2, -6.4);
      if (Math.abs(x) > 1.5) K.box(0.18, 0.22, 0.04, '#ffd98a', x, h * 0.62, -5.98, { emissive: '#ffd98a', ei: 1.6, shadow: false });
    }
    // lamp post + bench + string lights give the orbit shots depth
    K.cyl(0.06, 0.08, 3.0, '#39456a', -2.3, 1.5, -1.6, { seg: 12 });
    K.sph(0.2, '#ffe2a0', -2.3, 3.05, -1.6, { mat: new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), shadow: false });
    g.add(K.glow(-2.3, 3.05, -1.55, 3.2, '#ffcf80', 0.6));
    g.add(K.light('#ffc27a', 18, -2.3, 2.9, -1.2, { dist: 8 }));
    g.add(K.light('#7fa8ff', 10, 2.2, 3.0, 4.5, { dist: 9 }));
    K.box(1.9, 0.1, 0.5, '#6b4f3a', 2.3, 0.52, -1.2, { rough: 0.85 });
    K.box(0.12, 0.5, 0.45, '#3d3a4a', 1.55, 0.25, -1.2); K.box(0.12, 0.5, 0.45, '#3d3a4a', 3.05, 0.25, -1.2);
    stringLights(g, K, -4.4, 4.4, 3.65, 0.65, -2.1, 19);
    for (const [x, y, z, s] of [[-3.3, 0.35, 2.5, 1.2], [3.4, 0.3, 2.3, 1.1]]) K.sph(s, '#16233f', x, y, z, { rough: 1, flat: true, seg: 7, seg2: 5, sy: 0.8, shadow: false });
    return { g, fog: { c: 0x0c1226, n: 9, f: 26 }, hemi: ['#6478b5', '#101526', 0.72], sun: { c: '#9cb2ff', i: 1.02, p: [3, 5.2, 4], t: [0, 1, 0], sh: 6 }, rim: { c: '#76b8ff', i: 1.55, p: [-3.8, 4.8, 2.5] }, fill: { c: '#ffb96a', i: 7.5, p: [-2.4, 2.8, -0.8], dist: 9 }, exposure: 1.20, userData: {} };
  }
  g.add(makeSky('#3f6fc8', '#ff9a5a', '#ffd88a'));
  K.plane(14, 14, '#c9a27a', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.92 });
  // low sun + glow
  g.add(K.glow(0, 2.7, -8, 10, '#ffd98a', 0.65));
  K.sph(0.8, '#fff0c0', 0, 2.7, -8.6, { mat: new THREE.MeshBasicMaterial({ color: '#fff0c0', fog: false }), shadow: false });
  // trees + low wall + cafe table
  for (const [x, s] of [[-3.8, 1.5], [3.9, 1.7], [2.8, 1.1]]) K.tree(x, -4.2, s, '#3f8f5a', '#6b4a2a');
  K.box(2.6, 0.5, 0.35, '#b98a62', 0, 0.25, -2.2);
  K.cyl(0.52, 0.52, 0.06, '#f1e0c4', 2.35, 0.74, -1.1, { seg: 22 });
  K.cyl(0.05, 0.05, 0.74, '#5a4636', 2.35, 0.37, -1.1, { seg: 10 });
  K.cyl(0.3, 0.38, 0.06, '#5a4636', 2.35, 0.03, -1.1, { seg: 16 });
  K.cyl(0.09, 0.07, 0.16, '#ffffff', 2.2, 0.85, -1.05, { seg: 12 });
  K.plant(-2.7, 0, -1.75, 1.1); K.plant(3.3, 0, -1.9, 1.0);
  for (const [x, y, z, s] of [[-3.7, 0.26, 2.5, 1.0], [3.4, 0.3, 2.2, 1.05]]) K.sph(s, '#2f7a4c', x, y, z, { rough: 1, flat: true, seg: 7, seg2: 5, sy: 0.8, shadow: false });
  g.add(K.light('#ffd9a0', 14, -2.5, 3.0, 2.5, { dist: 10 }));
  return { g, fog: { c: 0xffb680, n: 12, f: 34 }, hemi: ['#fff0d2', '#62506d', 0.95], sun: { c: '#ffd09a', i: 2.55, p: [-3.4, 5.6, 4.2], t: [0, 1, 0], sh: 7 }, rim: { c: '#ffb56a', i: 1.65, p: [3.2, 4.2, -2.8] }, fill: { c: '#8db7ff', i: 4.8, p: [2.4, 2.8, 2.0], dist: 10 }, exposure: 1.10, userData: {} };
}

let SETS = null;
export function buildSets(scene) {
  if (SETS) return SETS;
  SETS = {};
  const makers = { stage_dawn: () => buildStage(false), stage_night: () => buildStage(true) };
  for (const k of Object.keys(makers)) {
    const s = makers[k]();
    s.g.visible = false; s.name = k;
    scene.add(s.g); SETS[k] = s;
  }
  return SETS;
}
