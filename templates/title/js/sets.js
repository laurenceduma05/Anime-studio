// Starter procedural 3D sets for a new Anim Studio title (two moods of one stage).
// Add your own makers to the table in buildSets(scene); each returns { g, fog, hemi, sun, exposure, userData }.
import * as THREE from 'three';
import { Kit, makeSky } from '/engine/js/util.js';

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
      K.box(0.18, 0.22, 0.04, '#ffd98a', x, h * 0.62, -5.98, { emissive: '#ffd98a', ei: 1.6, shadow: false });
    }
    // lamp post
    K.cyl(0.06, 0.08, 3.0, '#39456a', -2.3, 1.5, -1.6, { seg: 12 });
    K.sph(0.2, '#ffe2a0', -2.3, 3.05, -1.6, { mat: new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), shadow: false });
    g.add(K.glow(-2.3, 3.05, -1.55, 3.2, '#ffcf80', 0.6));
    g.add(K.light('#ffc27a', 18, -2.3, 2.9, -1.2, { dist: 8 }));
    g.add(K.light('#7fa8ff', 10, 2.2, 3.0, 4.5, { dist: 9 }));
    return { g, fog: { c: 0x0c1226, n: 9, f: 26 }, hemi: ['#4a5a92', '#141a30', 0.62], sun: { c: '#8aa0ff', i: 0.8, p: [3, 4.5, 4], t: [0, 1, 0], sh: 6 }, exposure: 1.16, userData: {} };
  }
  g.add(makeSky('#3f6fc8', '#ff9a5a', '#ffd88a'));
  K.plane(14, 14, '#c9a27a', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.92 });
  // low sun + glow
  g.add(K.glow(0, 2.7, -8, 10, '#ffd98a', 0.65));
  K.sph(0.8, '#fff0c0', 0, 2.7, -8.6, { mat: new THREE.MeshBasicMaterial({ color: '#fff0c0', fog: false }), shadow: false });
  // trees + low wall
  for (const [x, s] of [[-3.8, 1.5], [3.9, 1.7], [2.8, 1.1]]) K.tree(x, -4.2, s, '#3f8f5a', '#6b4a2a');
  K.box(2.6, 0.5, 0.35, '#b98a62', 0, 0.25, -2.2);
  g.add(K.light('#ffd9a0', 14, -2.5, 3.0, 2.5, { dist: 10 }));
  return { g, fog: { c: 0xffb680, n: 12, f: 34 }, hemi: ['#ffe6c8', '#6a5a7a', 0.85], sun: { c: '#ffd2a0', i: 2.2, p: [-3, 5, 4], t: [0, 1, 0], sh: 7 }, exposure: 1.05, userData: {} };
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
