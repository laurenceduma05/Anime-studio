// Pitong Taon Ep1 v2 - procedural 3D sets (built from scratch; Meta images are only design reference)
import * as THREE from 'three';
import { TAU, Kit, M, MB, makeSky, glowSprite, canvasTex, hash, clamp } from '/engine/js/util.js';
function gl(g, color, size, opacity, x, y, z) { const s = glowSprite(color, size, opacity); s.position.set(x, y, z); g.add(s); return s; }

// ---------------- reusable canvas textures ----------------
function grad(g, w, h, stops) { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
function bokeh(g, w, h, n, colors, seed, rmax) {
  for (let i = 0; i < n; i++) {
    const x = hash(i, seed) * w, y = hash(i, seed + 3) * h, r = (0.02 + 0.06 * hash(i, seed + 7)) * w * (rmax || 1.6);
    const c = colors[Math.floor(hash(i, seed + 11) * colors.length)];
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c + 'ee'); gr.addColorStop(0.6, c + '66'); gr.addColorStop(1, c + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}
const TEX = {};
function tex(name, w, h, draw) {
  if (!TEX[name]) TEX[name] = canvasTex(w, h, draw);
  return TEX[name];
}
function nightCity(refl) {
  return (g, w, h) => {
    grad(g, w, h, ['#0a1230', '#14224a', '#243560']);
    // distant buildings
    for (let i = 0; i < 22; i++) {
      const bw = w * (0.04 + 0.06 * hash(i, 5)), bh = h * (0.12 + 0.34 * hash(i, 9));
      const x = (i / 22) * w + hash(i, 2) * 10; g.fillStyle = 'rgba(10,16,40,0.85)'; g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = '#ffd98a'; for (let k = 0; k < 6; k++) { if (hash(i * 7 + k, 4) > 0.45) g.fillRect(x + 3 + (k % 3) * (bw / 3.4), h - bh + 8 + Math.floor(k / 3) * 14, 4, 5); }
    }
    bokeh(g, w, h, 34, ['#ffca6a', '#ffe2a0', '#ff9a6a', '#7fb8ff', '#ffd98a'], 21, 2.0);
    if (refl) { bokeh(g, w, h, 12, ['#ffca6a', '#7fb8ff', '#ff9a6a'], 33, 2.4); }
  };
}
function hillsTxt(g, w, h) {
  grad(g, w, h, ['#3f86e0', '#8cc6f8', '#d9eeff']);
  // clouds
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, r] of [[0.25, 0.22, 0.12], [0.32, 0.2, 0.09], [0.7, 0.16, 0.1], [0.78, 0.19, 0.08], [0.5, 0.34, 0.06]]) { g.beginPath(); g.ellipse(cx * w, cy * h, r * w, r * w * 0.55, 0, 0, TAU); g.fill(); }
  // hills
  const hl = [['#7fb87a', 0.62, 0.2], ['#5a9a6a', 0.72, 0.16], ['#3f7f5a', 0.84, 0.14]];
  for (const [c, base, amp] of hl) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * base - Math.sin(x * 0.012 + base * 9) * h * amp * 0.5 - Math.sin(x * 0.03) * h * amp * 0.22); g.lineTo(w, h); g.fill(); }
}
function sunsetTxt(g, w, h) {
  grad(g, w, h, ['#5a6ab8', '#ff9a5a', '#ffd88a']);
  const gr = g.createRadialGradient(w * 0.5, h * 0.66, 0, w * 0.5, h * 0.66, w * 0.4); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(0.3, 'rgba(255,200,120,0.8)'); gr.addColorStop(1, 'rgba(255,180,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#6a4a6a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.8 - Math.sin(x * 0.02) * h * 0.05); g.lineTo(w, h); g.fill();
  g.fillStyle = '#3f3550'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.9 - Math.sin(x * 0.03 + 2) * h * 0.04); g.lineTo(w, h); g.fill();
}
function interiorWarmTxt(g, w, h) {
  grad(g, w, h, ['#4a2a20', '#7a4428', '#c9783a']);
  // shelves & lamps bokeh
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(40,22,16,0.6)'; g.fillRect(0, h * (0.18 + i * 0.16), w, 6); }
  bokeh(g, w, h, 22, ['#ffe0a0', '#ffc27a', '#ffd9a0'], 51, 1.4);
  g.fillStyle = 'rgba(30,16,12,0.55)';
  g.fillRect(w * 0.12, h * 0.55, w * 0.12, h * 0.45); g.fillRect(w * 0.7, h * 0.6, w * 0.1, h * 0.4);
  g.beginPath(); g.arc(w * 0.3, h * 0.62, w * 0.05, 0, TAU); g.fill(); g.fillRect(w * 0.24, h * 0.66, w * 0.12, h * 0.34);
}
function bookshelfTxt(seed) {
  return (g, w, h) => {
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, w, h);
    const rows = 5, cols = 14;
    for (let r = 0; r < rows; r++) {
      const y0 = (r / rows) * h + 6, rh = h / rows - 12;
      g.fillStyle = '#24140c'; g.fillRect(0, y0 + rh - 4, w, 8);
      let x = 6;
      for (let c = 0; c < cols; c++) {
        const bw = (w - 12) / cols * (0.7 + 0.5 * hash(r * 31 + c, seed));
        const bh = rh * (0.62 + 0.3 * hash(r * 17 + c, seed + 2));
        const cols2 = ['#b8553f', '#d99a3a', '#3f6fa8', '#3f8f7a', '#8a5aa8', '#d9c08a', '#c96a5a', '#5a7a4a', '#e0d6c0'];
        g.fillStyle = cols2[Math.floor(hash(r * 13 + c, seed + 5) * cols2.length)];
        g.fillRect(x, y0 + rh - bh - 4, bw, bh);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + bw - 2, y0 + rh - bh - 4, 2, bh);
        x += bw + 1;
        if (x > w - 8) break;
      }
    }
  };
}
function muralTxt(g, w, h) {
  g.fillStyle = '#e8d2a8'; g.fillRect(0, 0, w, h);
  const cols = ['#e86a5a', '#f2a03a', '#3a8ac8', '#2aa89a', '#f2c84a', '#d95a8a'];
  for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(hash(i, 3) * w, h * 0.55 + hash(i, 8) * h * 0.3, 30 + hash(i, 5) * 55, 0, TAU); g.fill(); }
  g.fillStyle = '#2a9a8a'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.3, h * 0.45, w * 0.55, h * 0.8); g.quadraticCurveTo(w * 0.8, h * 0.6, w, h); g.fill();
}
function flagPH(g, w, h) {
  g.fillStyle = '#0038a8'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#ce1126'; g.fillRect(0, h / 2, w, h / 2);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.42, h / 2); g.lineTo(0, h); g.closePath(); g.fill();
  g.fillStyle = '#fcd116'; g.beginPath(); g.arc(w * 0.13, h / 2, h * 0.08, 0, TAU); g.fill();
}
function blindsTxt(g, w, h) {
  grad(g, w, h, ['#eaf6ff', '#cfe8ff']);
  g.fillStyle = 'rgba(160,180,200,0.75)';
  for (let y = 0; y < h; y += 14) g.fillRect(0, y, w, 5);
  g.fillStyle = '#b8c4d0'; g.fillRect(w * 0.49, 0, 4, h);
}
function doorGlowTxt(g, w, h) {
  grad(g, w, h, ['#dff2ff', '#bfe0ff', '#9ac8f5']);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(w * 0.08, h * 0.1, w * 0.84, h * 0.05);
  for (const x of [0.25, 0.5, 0.75]) { g.fillStyle = 'rgba(60,90,130,0.35)'; g.fillRect(w * x - 2, 0, 4, h); }
  g.fillStyle = 'rgba(40,70,110,0.35)'; g.fillRect(w * 0.18, h * 0.55, w * 0.08, h * 0.45); g.fillRect(w * 0.74, h * 0.55, w * 0.08, h * 0.45);
}
function redCross(g, w, h) {
  g.fillStyle = '#15203a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff4a4a'; g.fillRect(w * 0.38, h * 0.16, w * 0.24, h * 0.68); g.fillRect(w * 0.16, h * 0.38, w * 0.68, h * 0.24);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(w * 0.38, h * 0.16, w * 0.08, h * 0.68);
}
function corkTxt(g, w, h) {
  g.fillStyle = '#c9a15a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b08740'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
  const cols = ['#fff6e0', '#ffd9a0', '#bfe4ff', '#ffc6c6', '#e6e6f2'];
  for (let i = 0; i < 9; i++) {
    const x = w * (0.06 + 0.1 * (i % 5) + 0.02 * (i % 2)), y = h * (0.14 + 0.42 * Math.floor(i / 5) + 0.04 * (i % 3));
    g.save(); g.translate(x, y); g.rotate((hash(i, 4) - 0.5) * 0.25); g.fillStyle = cols[i % cols.length]; g.fillRect(0, 0, w * 0.15, h * 0.24);
    g.fillStyle = 'rgba(80,70,60,0.5)'; for (let k = 0; k < 3; k++) g.fillRect(6, 14 + k * 12, w * 0.11, 3); g.restore();
  }
  // pinned seven-heart card
  g.save(); g.translate(w * 0.7, h * 0.56); g.rotate(-0.08); g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w * 0.24, h * 0.17);
  g.fillStyle = '#e33a4a'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(8 + i * (w * 0.24 - 16) / 6, h * 0.085 + (i % 2 ? 6 : -6), 5, 0, TAU); g.fill(); }
  g.restore();
}
function heartPosterTxt(g, w, h) {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9d6d0'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#e85a6a'; g.beginPath(); g.moveTo(w / 2, h * 0.72);
  g.bezierCurveTo(w * 0.05, h * 0.42, w * 0.25, h * 0.12, w / 2, h * 0.34); g.bezierCurveTo(w * 0.75, h * 0.12, w * 0.95, h * 0.42, w / 2, h * 0.72); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.2, h * 0.5); g.lineTo(w * 0.38, h * 0.5); g.lineTo(w * 0.46, h * 0.38); g.lineTo(w * 0.54, h * 0.6); g.lineTo(w * 0.62, h * 0.5); g.lineTo(w * 0.8, h * 0.5); g.stroke();
}
function clockTxt(g, w, h) {
  g.fillStyle = '#f8f4ea'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, TAU); g.fill();
  g.strokeStyle = '#3a4252'; g.lineWidth = 6; g.stroke();
  g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.37, h / 2 + Math.sin(a) * w * 0.37); g.lineTo(w / 2 + Math.cos(a) * w * 0.42, h / 2 + Math.sin(a) * w * 0.42); g.stroke(); }
  g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + w * 0.2, h / 2 - h * 0.12); g.stroke();
  g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - w * 0.06, h / 2 - h * 0.3); g.stroke();
}
function testChartTxt(g, w, h) {
  g.fillStyle = '#fbfbf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#e84a52'; g.fillRect(0, 0, w, h * 0.14);
  g.fillStyle = '#8a94a8'; for (let i = 0; i < 6; i++) g.fillRect(w * 0.1, h * (0.25 + i * 0.11), w * 0.8 * (i % 2 ? 0.7 : 0.9), 5);
}
function heartCardTxt(n) {
  return (g, w, h) => {
    g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e6d8b8'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
    const ys = [0.42, 0.56, 0.44, 0.58, 0.46, 0.6, 0.5];
    for (let i = 0; i < n; i++) {
      const hx = w * (0.13 + i * 0.122), hy = h * ys[i];
      g.save(); g.translate(hx, hy); g.rotate((i % 2 ? 1 : -1) * 0.12);
      g.fillStyle = '#e33a4a'; g.beginPath(); g.moveTo(0, 26);
      g.bezierCurveTo(-38, -6, -22, -36, 0, -14); g.bezierCurveTo(22, -36, 38, -6, 0, 26); g.fill();
      g.strokeStyle = '#121016'; g.lineWidth = 6; g.stroke(); g.restore();
    }
  };
}

// ---------------- set builders ----------------
function S_gate() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#5a78c2', '#ffb46a', '#ffe2ae'));
  K.plane(60, 60, '#d9b088', 0, 0, 0, { rx: -Math.PI / 2, rough: 1 });
  K.plane(3.4, 16, '#e8d2ae', 0, 0.012, 3, { rx: -Math.PI / 2, rough: 0.95 });
  // gate arch
  const stone = '#f1e0bf', stoneD = '#d9c39a';
  for (const sx of [-2.05, 2.05]) {
    K.box(0.62, 3.3, 0.62, stone, sx, 1.65, -1.7);
    K.box(0.82, 0.2, 0.82, stoneD, sx, 3.38, -1.7);
    K.box(0.78, 0.26, 0.78, stoneD, sx, 0.13, -1.7);
    K.box(0.7, 0.14, 0.7, stone, sx, 2.2, -1.7);
  }
  K.torus(2.05, 0.27, stone, 0, 3.42, -1.7, { arc: Math.PI, rseg: 24, tseg: 10 });
  K.box(0.44, 0.5, 0.36, stoneD, 0, 5.62, -1.7);
  // side walls + iron gate panels (open)
  for (const sx of [-1, 1]) {
    K.box(3.6, 0.95, 0.32, stoneD, sx * 3.75, 0.48, -1.7);
    K.box(3.7, 0.1, 0.4, stone, sx * 3.75, 1.0, -1.7);
    const gp = K.plane(1.3, 2.6, '#2a2f3a', sx * 2.75, 1.3, -1.2, { ry: sx * 1.15, mat: M('#2a2f3a', { side: THREE.DoubleSide, rough: 0.5, metal: 0.4, opacity: 0.0 }), shadow: false });
    gp.material = new THREE.MeshStandardMaterial({ color: '#2a2f3a', roughness: 0.5, metalness: 0.4, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, map: tex('bars', 128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); for (let i = 0; i < 6; i++) c.fillRect(8 + i * 21, 0, 7, h); c.fillRect(0, h * 0.35, w, 8); c.beginPath(); c.arc(w / 2, h * 0.35, 22, 0, TAU); c.lineWidth = 8; c.strokeStyle = '#fff'; c.stroke(); }) });
    gp.castShadow = false;
  }
  // campus buildings behind
  K.box(9, 4, 2.4, '#ecd8ba', 0.6, 2.0, -9.5);
  K.box(9.6, 0.5, 3.0, '#c2704a', 0.6, 4.2, -9.5);
  K.box(1.6, 7, 1.6, '#ecd8ba', -1.6, 3.5, -9.0);
  K.cyl(0.02, 1.3, 1.4, '#b55f3e', -1.6, 7.7, -9.0, { seg: 4, ry: Math.PI / 4 });
  for (let i = 0; i < 5; i++) K.box(0.7, 1.0, 0.1, '#8a6a4a', -2.2 + i * 1.5, 2.3, -8.28);
  // trees
  K.tree(-4.2, -3.6, 1.7, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.tree(4.4, -4.0, 1.45, '#4a9148', '#6b4a2a', '#63aa55');
  K.tree(-5.2, 1.2, 1.25, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.tree(5.0, 1.8, 1.2, '#4a9148', '#6b4a2a', '#63aa55');
  K.tree(2.8, -6.2, 1.1, '#5aa65a', '#6b4a2a', '#7fbf6a');
  // flower bushes & lamps
  for (const [bx, bz, c] of [[-2.9, 0.9, '#4f9a4f'], [2.9, 0.9, '#4f9a4f'], [-2.5, 1.3, '#e26a7a'], [2.5, 1.3, '#f2b03a'], [-3.4, -0.4, '#e26a7a'], [3.4, -0.4, '#e26a7a']]) K.sph(0.38, c, bx, 0.3, bz, { rough: 1, flat: true, seg: 7, seg2: 5, sy: 0.75 });
  for (const sx of [-2.5, 2.5]) {
    K.cyl(0.06, 0.08, 3.0, '#2f3440', sx, 1.5, 2.4);
    K.sph(0.2, '#fff2c8', sx, 3.05, 2.4, { emissive: '#ffe0a0', ei: 1.6, rough: 0.4 });
    gl(g, '#ffd9a0', 2.4, 0.5, sx, 3.05, 2.4);
  }
  // sun haze
  gl(g, '#ffd9a0', 16, 0.55, -2.5, 5.8, -13);
  gl(g, '#ffb060', 9, 0.4, 3.5, 4.0, -12);
  return { g, sky: null, fog: { c: 0xffd9a8, n: 13, f: 44 }, hemi: ['#c2d6ff', '#e2b88a', 1.05], sun: { c: '#ffd9a4', i: 3.4, p: [-4, 6.5, 5], t: [0, 1, -1], sh: 7 }, exposure: 1.02 };
}

function S_campus_corridor() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#4a8ae0', '#8cc4f6', '#dff0ff'));
  K.plane(50, 50, '#d8c8a8', 0, 0, 0, { rx: -Math.PI / 2, rough: 1 });
  K.plane(3.4, 26, '#efe4d0', 0, 0.012, -3, { rx: -Math.PI / 2, rough: 0.92 });
  // left wall (mint) + wainscot + windows
  K.box(0.3, 4.0, 26, '#bfe2d2', -2.3, 2.0, -5);
  K.box(0.34, 1.0, 26, '#93c7b2', -2.28, 0.5, -5);
  for (let z = 4; z > -14; z -= 3.4) {
    K.plane(1.5, 1.7, '#dff2ff', -2.13, 2.15, z, { ry: Math.PI / 2, mat: new THREE.MeshBasicMaterial({ color: '#e8f6ff', map: tex('blinds', 256, 256, blindsTxt), toneMapped: false }) });
    K.box(0.06, 1.85, 0.1, '#7a5a3a', -2.12, 2.15, z - 0.8); K.box(0.06, 1.85, 0.1, '#7a5a3a', -2.12, 2.15, z + 0.8);
  }
  // bulletin board
  K.plane(1.3, 0.95, '#d9a05a', -2.12, 1.7, 1.6, { ry: Math.PI / 2, mat: M('#d9a05a', { side: THREE.DoubleSide }), shadow: false });
  K.box(0.05, 1.08, 1.44, '#8a5a34', -2.14, 1.7, 1.6);
  for (const [dz, dy, c] of [[-0.35, 0.15, '#fff6e0'], [0.1, 0.2, '#ffd9a0'], [0.3, -0.15, '#bfe4ff'], [-0.2, -0.2, '#ffc6c6']]) K.plane(0.3, 0.36, c, -2.1, 1.7 + dy, 1.6 + dz, { ry: Math.PI / 2, shadow: false });
  // right colonnade: pillars + arches + ceiling
  for (let i = 0; i < 7; i++) {
    const z = 4 - i * 2.6;
    K.box(0.42, 0.16, 0.42, '#f4ead8', 2.35, 0.08, z);
    K.cyl(0.17, 0.19, 3.5, '#f4ead8', 2.35, 1.9, z, { seg: 14 });
    K.box(0.46, 0.16, 0.46, '#f4ead8', 2.35, 3.62, z);
    if (i < 6) K.torus(1.3, 0.11, '#f4ead8', 2.35, 3.55, z - 1.3, { arc: Math.PI, ry: Math.PI / 2, rseg: 18, tseg: 8 });
    // hanging vines
    if (i % 2 === 0) { K.sph(0.26, '#4f9a52', 2.32, 3.32, z + 0.3, { flat: true, rough: 1, seg: 7, seg2: 5 }); K.sph(0.2, '#63b060', 2.4, 3.05, z + 0.45, { flat: true, rough: 1, seg: 6, seg2: 5 }); }
  }
  K.box(7.2, 0.28, 26, '#efe4cf', 0.9, 3.95, -5);
  // right low parapet + outside garden
  K.box(0.3, 0.5, 26, '#e6d8c0', 2.35, 0.25, -5);
  K.tree(5.2, -3.5, 1.6, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.tree(6.0, 0.8, 1.35, '#4a9148', '#6b4a2a', '#63aa55');
  K.tree(4.6, -8.5, 1.3, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.plant(-1.85, 0.0, -4.2, 1.1, '#c96f4a', '#3f9a52');
  K.plant(-1.85, 0.0, -9.4, 1.0, '#c96f4a', '#3f9a52');
  // sun shafts glow
  for (const z of [1.5, -4, -9]) gl(g, '#fff0c8', 5, 0.28, 1.6, 2.2, z);
  return { g, fog: { c: 0xf2ead8, n: 14, f: 46 }, hemi: ['#cfe4ff', '#e6d4b4', 1.15], sun: { c: '#fff0d2', i: 3.0, p: [5, 6.5, 4], t: [0, 1, -3], sh: 7 }, exposure: 1.06 };
}

function S_library() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#4a5a9a', '#ffab66', '#ffd9a0'));
  K.plane(30, 30, '#6f4a2e', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.85 });
  K.plane(6, 12, '#7a5233', 0, 0.012, 0, { rx: -Math.PI / 2, rough: 0.85 });
  // walls
  K.box(12, 4.8, 0.3, '#5a3f2e', 0, 2.4, -4.2);
  K.box(0.3, 4.8, 12, '#4f3626', -4.6, 2.4, 0);
  // big arched window with sunset view
  const viewMat = new THREE.MeshBasicMaterial({ map: tex('sunsetView', 512, 512, sunsetTxt), toneMapped: false });
  K.plane(2.3, 2.9, '#fff', -0.5, 2.35, -4.02, { mat: viewMat, shadow: false });
  const half = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24, 0, Math.PI), viewMat); half.position.set(-0.5, 3.8, -4.02); g.add(half);
  // window frame
  K.box(2.7, 0.14, 0.16, '#3a2a1e', -0.5, 0.85, -4.0); K.box(0.12, 2.9, 0.14, '#3a2a1e', -1.72, 2.35, -4.0); K.box(0.12, 2.9, 0.14, '#3a2a1e', 0.72, 2.35, -4.0);
  K.box(0.07, 2.9, 0.12, '#3a2a1e', -0.5, 2.35, -3.98); K.box(2.3, 0.07, 0.12, '#3a2a1e', -0.5, 2.3, -3.98);
  // bookshelves (textured planes)
  const bsMat = new THREE.MeshBasicMaterial({ map: tex('bs1', 512, 512, bookshelfTxt(3)), toneMapped: false });
  const bsMat2 = new THREE.MeshBasicMaterial({ map: tex('bs2', 512, 512, bookshelfTxt(9)), toneMapped: false });
  K.box(0.5, 3.9, 8, '#3a2418', -4.35, 1.95, -1);
  K.plane(7.4, 3.7, '#fff', -4.08, 1.95, -1, { ry: Math.PI / 2, mat: bsMat, shadow: false });
  K.box(5.2, 3.9, 0.5, '#3a2418', 2.95, 1.95, -4.1);
  K.plane(5.4, 3.7, '#fff', 2.95, 1.95, -3.83, { mat: bsMat2, shadow: false });
  // table + chairs (actors sit at z=-0.30, table between them and camera)
  K.box(2.4, 0.09, 1.1, '#8a5a36', 0, 0.78, 0.42);
  for (const [tx, tz] of [[-1.05, -0.03], [1.05, -0.03], [-1.05, 0.87], [1.05, 0.87]]) K.box(0.09, 0.76, 0.09, '#6a4226', tx, 0.38, tz);
  const chair = (x, z, ry) => { const c = new THREE.Group(); const k2 = new Kit(c); k2.box(0.5, 0.06, 0.5, '#6a4226', 0, 0.45, 0); k2.box(0.5, 0.55, 0.06, '#7a4f2e', 0, 0.75, -0.24); for (const [a, b] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) k2.box(0.05, 0.45, 0.05, '#5a3820', a, 0.225, b); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); return c; };
  chair(-0.5, -0.36, 0); chair(0.5, -0.36, 0);
  // table props: open book, mug, lamp, small plant, stacked books
  K.box(0.46, 0.03, 0.32, '#f6f1e2', -0.12, 0.845, 0.52, { ry: 0.15 }); K.box(0.46, 0.03, 0.32, '#fbf6e8', 0.16, 0.845, 0.5, { ry: 0.05 });
  K.box(0.34, 0.06, 0.46, '#2e6fb8', 0.86, 0.86, 0.72, { ry: 0.2 }); K.box(0.3, 0.05, 0.42, '#d4553f', 0.86, 0.915, 0.72, { ry: 0.1 });
  K.cyl(0.16, 0.11, 0.05, '#3a8a6a', -0.95, 0.85, 0.28); K.sph(0.15, '#4f9a52', -0.95, 0.98, 0.28, { flat: true, rough: 1, seg: 7, seg2: 5 }); K.sph(0.11, '#63b060', -0.89, 1.08, 0.3, { flat: true, rough: 1, seg: 6, seg2: 5 });
  // pendant lamps
  for (const lx of [-1.9, 1.6]) {
    K.cyl(0.015, 0.015, 1.1, '#221a14', lx, 4.2, -1.6); K.cyl(0.09, 0.26, 0.24, '#c9843a', lx, 3.6, -1.6, { open: true });
    K.sph(0.1, '#fff0c8', lx, 3.5, -1.6, { emissive: '#ffd58a', ei: 2.2 });
    gl(g, '#ffcf8a', 3.2, 0.55, lx, 3.45, -1.6);
  }
  gl(g, '#ffb060', 7, 0.5, -0.5, 2.6, -3.8);
  g.add(K.light('#ffb870', 25, -0.5, 2.4, -2.6, { dist: 9 }));
  return { g, fog: { c: 0x5a3c2a, n: 10, f: 30 }, hemi: ['#ffd9b0', '#4a3324', 0.8], sun: { c: '#ffc27a', i: 3.4, p: [-3.5, 5, -1.5], t: [0.6, 0.8, 0.8], sh: 6 }, exposure: 1.06 };
}

function S_teashop(night) {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky(night ? '#0c1430' : '#4aa0e8', night ? '#18264e' : '#a8d8ff', night ? '#263660' : '#eaf6ff'));
  K.plane(36, 36, night ? '#5a3c30' : '#a06a42', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.8 });
  K.plane(8, 10, night ? '#64443a' : '#b07a4e', 0, 0.012, -1, { rx: -Math.PI / 2, rough: 0.75 });
  // back wall + window view
  K.box(10, 4.2, 0.3, night ? '#4a3340' : '#e8c9a0', 0, 2.1, -3.4);
  const viewMat = night ? new THREE.MeshBasicMaterial({ map: tex('rainWin', 512, 512, (c, w, h) => { nightCity(true)(c, w, h); c.strokeStyle = 'rgba(180,210,255,0.35)'; c.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = hash(i, 3) * w, y = hash(i, 9) * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 26 + 20 * hash(i, 5)); c.stroke(); } }), toneMapped: false }) : new THREE.MeshBasicMaterial({ map: tex('hills', 512, 512, hillsTxt), toneMapped: false });
  K.plane(3.2, 2.3, '#fff', 0, 2.05, -3.22, { mat: viewMat, shadow: false });
  const vf = night ? '#2a1f26' : '#6a4528';
  K.box(3.5, 0.14, 0.16, vf, 0, 0.86, -3.2); K.box(3.5, 0.14, 0.16, vf, 0, 3.24, -3.2);
  for (const fx of [-1.65, -0.55, 0.55, 1.65]) K.box(0.1, 2.4, 0.14, vf, fx, 2.05, -3.2);
  // shelves left & right walls
  K.box(0.35, 3.8, 6, night ? '#3a2a30' : '#7a5434', -3.1, 1.9, -0.8);
  K.plane(5.4, 3.4, '#fff', -2.9, 2.0, -0.8, { ry: Math.PI / 2, mat: new THREE.MeshBasicMaterial({ map: tex('bs3', 512, 512, bookshelfTxt(17)), toneMapped: false }), shadow: false });
  K.box(0.35, 3.8, 6, night ? '#3a2a30' : '#7a5434', 3.3, 1.9, -0.8);
  K.plane(5.4, 3.4, '#fff', 3.1, 2.0, -0.8, { ry: -Math.PI / 2, mat: new THREE.MeshBasicMaterial({ map: tex('bs4', 512, 512, bookshelfTxt(29)), toneMapped: false }), shadow: false });
  // counter strip under window
  K.box(3.6, 0.9, 0.5, night ? '#3f2c36' : '#8a5c38', 0, 0.45, -3.0);
  K.box(3.8, 0.07, 0.62, night ? '#5a424e' : '#c99a66', 0, 0.93, -3.0);
  // plants
  K.plant(-2.1, 0.0, -2.3, 1.35, night ? '#7a4a4a' : '#c96f4a', '#3f8f52');
  K.plant(2.3, 0.0, -2.5, 1.1, night ? '#7a4a4a' : '#c96f4a', '#3f8f52');
  // table + chairs (center-left, near camera)
  K.cyl(0.62, 0.62, 0.07, night ? '#6a4a40' : '#a06a40', -0.1, 0.76, 0.75, { seg: 26 });
  K.cyl(0.09, 0.16, 0.72, night ? '#3a2a26' : '#5a3a24', -0.1, 0.38, 0.75, { seg: 10 });
  K.cyl(0.34, 0.34, 0.05, night ? '#3a2a26' : '#5a3a24', -0.1, 0.03, 0.75, { seg: 18 });
  // seven-heart paper on the table
  K.plane(0.56, 0.35, '#fff', -0.02, 0.799, 0.58, { rx: -Math.PI / 2, rz: 0.3, mat: new THREE.MeshStandardMaterial({ map: tex('card7t', 512, 320, heartCardTxt(7)), roughness: 0.9 }), shadow: false });
  // cups on table
  for (const [cx, cz] of [[-0.34, 0.52], [0.2, 0.58]]) {
    K.cyl(0.075, 0.06, 0.15, night ? '#e8dcd0' : '#f4ead8', cx, 0.87, cz, { seg: 14 });
    K.cyl(0.07, 0.07, 0.012, '#c98a4a', cx, 0.945, cz, { seg: 14 });
    K.cyl(0.12, 0.12, 0.02, night ? '#c9b8b0' : '#e6d6c0', cx, 0.80, cz, { seg: 16 });
  }
  // chairs (behind the seated actors: actors at z~0.52)
  for (const [chx, chz, ry] of [[-0.66, 0.36, 0.12], [0.46, 0.36, -0.12]]) {
    const c = new THREE.Group(), k2 = new Kit(c);
    k2.cyl(0.24, 0.24, 0.05, night ? '#4a3630' : '#7a5232', 0, 0.45, 0, { seg: 14 });
    k2.box(0.42, 0.5, 0.05, night ? '#4a3630' : '#7a5232', 0, 0.74, -0.2);
    for (const [a, b] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) k2.box(0.04, 0.45, 0.04, night ? '#2f2220' : '#5a3a20', a, 0.225, b);
    c.position.set(chx, 0, chz); c.rotation.y = ry; g.add(c);
  }
  // pendant lamps
  for (const [lx, lz] of [[-1.7, -1.2], [1.5, -1.0], [0.1, 1.6]]) {
    K.cyl(0.012, 0.012, 1.2, '#221a14', lx, 4.1, lz);
    K.cyl(0.08, 0.24, 0.22, night ? '#8a5a3a' : '#c9843a', lx, 3.42, lz, { open: true });
    K.sph(0.1, '#fff0c8', lx, 3.32, lz, { emissive: '#ffd58a', ei: night ? 2.6 : 1.4 });
    gl(g, night ? '#ffc87a' : '#ffe0b0', night ? 3.4 : 2.2, night ? 0.62 : 0.4, lx, 3.3, lz);
  }
  if (night) {
    g.add(K.light('#ffc27a', 26, -0.9, 2.9, 0.6, { dist: 8 }));
    g.add(K.light('#ffc27a', 18, 1.5, 2.8, -1.0, { dist: 7 }));
    g.add(K.light('#6a8aff', 14, 0.0, 2.0, -2.8, { dist: 6 }));
  }
  return night
    ? { g, fog: { c: 0x141c36, n: 8, f: 28 }, hemi: ['#5a6aa0', '#2a2233', 0.5], sun: { c: '#8ea6e8', i: 0.85, p: [3, 5, 4], t: [0, 1, -1], sh: 6 }, exposure: 1.12 }
    : { g, fog: { c: 0xfff0d8, n: 12, f: 38 }, hemi: ['#d6e8ff', '#e8d0b0', 1.15], sun: { c: '#fff2d8', i: 3.0, p: [4, 6.5, 4], t: [0, 1, -2], sh: 7 }, exposure: 1.05 };
}

function S_desk() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#2a1e1a', '#4a2f22', '#1c1412'));
  // backdrop wall with window bokeh
  K.box(12, 6, 0.3, '#3a2a22', 0, 2, -3.2);
  K.plane(3.4, 2.4, '#fff', -1.4, 2.2, -3.02, { mat: new THREE.MeshBasicMaterial({ map: tex('nightWinDesk', 512, 384, nightCity(true)), toneMapped: false }), shadow: false });
  // tabletop
  K.box(5.2, 0.14, 3.0, '#a8643a', 0, 0.83, 0.0, { rough: 0.62 });
  // paper card (dynamic texture)
  const cardMat = new THREE.MeshStandardMaterial({ map: canvasTex(512, 320, heartCardTxt(0)), roughness: 0.9 });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.78), cardMat);
  card.rotation.x = -Math.PI / 2; card.rotation.z = 0.16; card.position.set(0.08, 0.905, 0.1); card.receiveShadow = true; g.add(card);
  const cards = []; for (let n = 0; n <= 7; n++) cards.push(canvasTex(512, 320, heartCardTxt(n)));
  // pencil
  const pencil = new THREE.Group(); const pk = new Kit(pencil);
  pk.cyl(0.013, 0.013, 0.46, '#f0b429', 0, 0, 0, { rz: Math.PI / 2, seg: 6 });
  pk.cyl(0.0, 0.013, 0.07, '#f3d9b0', 0.265, 0, 0, { rz: -Math.PI / 2, seg: 6 });
  pk.cyl(0.013, 0.013, 0.06, '#e86a7a', -0.26, 0, 0, { rz: Math.PI / 2, seg: 6 });
  pencil.position.set(0.62, 0.95, 0.62); pencil.rotation.y = 0.55; g.add(pencil);
  // cups (right) + books (left back) + plant + lamp
  const cup = (x, z, c) => {
    K.cyl(0.16, 0.16, 0.025, '#e6d2b8', x, 0.915, z, { seg: 22 });
    K.cyl(0.13, 0.105, 0.24, c, x, 1.045, z, { seg: 20, rough: 0.5 });
    K.cyl(0.115, 0.115, 0.02, '#c98a4a', x, 1.15, z, { seg: 18, rough: 0.4 });
    K.torus(0.06, 0.016, c, x + 0.145, 1.05, z, { arc: Math.PI, ry: 0, rz: -Math.PI / 2, rough: 0.5 });
    gl(g, '#ffe2b0', 0.8, 0.25, x, 1.32, z);
  };
  cup(0.85, -0.42, '#f0c98a');
  cup(1.28, -0.12, '#e8b89a');
  K.box(0.95, 0.1, 0.66, '#3f78b8', -1.15, 0.95, -0.95, { ry: 0.14 }); K.box(0.88, 0.09, 0.6, '#c96a4a', -1.13, 1.045, -0.93, { ry: 0.22 });
  K.cyl(0.13, 0.1, 0.05, '#e8dcc8', -1.1, 1.115, -0.92); K.sph(0.12, '#f4f0e2', -1.1, 1.22, -0.92, { flat: true, rough: 1, seg: 8, seg2: 5, sy: 0.5 }); K.sph(0.04, '#f2c84a', -1.1, 1.27, -0.92, { seg: 6, seg2: 5 });
  // glowing 3D hearts pool (sprites) - animated by shot
  const heartTex = canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2 + 6); c.fillStyle = '#ff4a5e'; c.strokeStyle = '#8a1626'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(0, 42); c.bezierCurveTo(-62, -2, -36, -52, 0, -22); c.bezierCurveTo(36, -52, 62, -2, 0, 42); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(-22, -22, 10, 7, -0.5, 0, TAU); c.fill();
  });
  const hearts = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    s.scale.set(0.001, 0.001, 1); s.position.set(0, 1, 0); s.visible = false; g.add(s); hearts.push(s);
  }
  // warm lamp glow from top-left
  gl(g, '#ffc27a', 6, 0.5, -2.2, 2.6, -1.4);
  g.add(K.light('#ffc98a', 28, -1.2, 2.6, 1.0, { dist: 9 }));
  g.add(K.light('#ffb070', 14, 1.6, 1.6, 0.4, { dist: 6 }));
  const setHearts = (n) => { if (cardMat.map !== cards[n]) { cardMat.map = cards[n]; cardMat.needsUpdate = true; } };
  return { g, fog: { c: 0x2a1c16, n: 6, f: 18 }, hemi: ['#ffd9b0', '#3a241c', 0.7], sun: { c: '#ffd0a0', i: 2.4, p: [2.5, 5, 3], t: [0, 0.9, 0], sh: 5 }, exposure: 1.05, userData: { setHearts, hearts, pencil } };
}

function S_bleachers() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#5a7bc8', '#ffb066', '#ffe2b0'));
  K.plane(50, 50, '#c9885a', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.95 });
  // court lines
  K.plane(7.5, 0.07, '#f4ecd8', 0, 0.012, 1.2, { rx: -Math.PI / 2, shadow: false });
  K.plane(0.07, 6, '#f4ecd8', -3.4, 0.012, -1.5, { rx: -Math.PI / 2, shadow: false });
  // bleachers (4 steps)
  for (let k = 0; k < 4; k++) {
    const h = 0.45 * (k + 1);
    K.box(7.6, h, 0.72, k % 2 ? '#b0703e' : '#b87844', 0, h / 2, -1.35 - 0.72 * k);
    K.box(7.6, 0.05, 0.76, '#c98a56', 0, h, -1.35 - 0.72 * k);
  }
  // mural wall + hoop + flag pole + trees
  K.box(7.6, 2.4, 0.24, '#e8d2a8', 1.2, 1.2, -4.6);
  K.plane(7.4, 2.2, '#fff', 1.2, 1.2, -4.46, { mat: new THREE.MeshBasicMaterial({ map: tex('mural', 512, 192, muralTxt), toneMapped: false }), shadow: false });
  // hoop
  K.cyl(0.06, 0.07, 3.1, '#3a4a5a', -3.3, 1.55, -2.7); K.box(1.1, 0.75, 0.06, '#f4f0e6', -3.3, 3.1, -2.55); K.torus(0.24, 0.025, '#e8623a', -3.3, 2.72, -2.3, { rx: Math.PI / 2, rseg: 16 });
  // flag pole
  K.cyl(0.045, 0.06, 5.6, '#c8ccd8', 3.4, 2.8, -3.2);
  const flag = K.plane(1.15, 0.68, '#fff', 4.0, 5.1, -3.2, { mat: new THREE.MeshBasicMaterial({ map: tex('flag', 192, 128, flagPH), side: THREE.DoubleSide, toneMapped: false }), shadow: false });
  flag.userData.wave = true;
  K.tree(-4.6, -3.6, 1.8, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.tree(5.2, -4.2, 1.5, '#4a9148', '#6b4a2a', '#63aa55');
  K.tree(-5.6, 0.4, 1.3, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.sph(0.42, '#4f9a4f', -2.9, 0.32, -1.6, { rough: 1, flat: true, seg: 7, seg2: 5, sy: 0.7 });
  gl(g, '#ffd9a0', 15, 0.55, -3.5, 4.6, -13);
  g.userData.flag = flag;
  return { g, fog: { c: 0xffd9a8, n: 13, f: 44 }, hemi: ['#cfe0ff', '#e6bf90', 1.05], sun: { c: '#ffd6a0', i: 3.3, p: [-3.5, 6, 5], t: [0, 1, -1], sh: 7 }, exposure: 1.03 };
}

function S_overpass() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#3a3a80', '#ff8a5a', '#ffd27a'));
  // deck + railings
  K.box(18, 0.32, 4.6, '#7f8394', 0, -0.16, 0.2);
  K.box(18, 0.02, 4.6, '#8f93a4', 0, 0.005, 0.2, { shadow: false });
  K.box(18, 0.32, 0.5, '#6a6e80', 0, 0.28, -1.95);
  for (let x = -8; x <= 8; x += 1.0) K.cyl(0.035, 0.035, 1.05, '#3f4354', x, 0.72, -1.95, { seg: 8 });
  K.box(18, 0.08, 0.1, '#3f4354', 0, 1.26, -1.95);
  // lamp posts
  for (const lx of [-3.2, 1.6, 5.4]) {
    K.cyl(0.07, 0.1, 4.6, '#2a2d3a', lx, 2.3, -1.7);
    K.box(1.0, 0.07, 0.07, '#2a2d3a', lx + 0.42, 4.55, -1.7);
    K.box(0.34, 0.12, 0.22, '#ffe6b0', lx + 0.86, 4.46, -1.7, { emissive: '#ffd58a', ei: 2.2 });
    gl(g, '#ffd08a', 2.8, 0.65, lx + 0.86, 4.42, -1.7);
  }
  // skyline
  const bc = ['#2a2f55', '#3a3460', '#453a68', '#34305a'];
  for (let i = 0; i < 18; i++) {
    const bx = -14 + i * 1.7 + hash(i, 3) * 0.8, bh = 2.2 + hash(i, 7) * 6.5, bw = 0.9 + hash(i, 5) * 1.0;
    K.box(bw, bh, 1.2, bc[i % 4], bx, bh / 2 - 1.5, -13 - hash(i, 9) * 5, { shadow: false, rough: 1 });
    for (let k = 0; k < 6; k++) if (hash(i * 9 + k, 4) > 0.45) K.box(0.09, 0.12, 0.05, '#ffd98a', bx - bw * 0.3 + (k % 3) * bw * 0.3, 0.2 + Math.floor(k / 3) * 0.4 + hash(i, 11) * (bh - 1), -12.35 - hash(i, 9) * 5, { emissive: '#ffcf6a', ei: 1.6, shadow: false });
  }
  // road below with car lights
  K.box(40, 0.2, 2.6, '#23263a', 0, -5.5, -8, { shadow: false });
  for (let i = 0; i < 14; i++) gl(g, i % 2 ? '#ff6a5a' : '#fff0c0', 0.8, 0.75, -9 + i * 1.4, -5.1, -7.8 + (i % 2) * 0.7);
  // near buildings left/right
  K.box(2.2, 7, 3, '#3a3350', -5.2, 1.0, -3.6, { shadow: false });
  K.box(2.6, 5, 3, '#42385a', 5.8, 0.2, -3.8, { shadow: false });
  for (let k = 0; k < 5; k++) { K.box(0.4, 0.5, 0.05, '#ffd98a', -5.0 + (k % 2) * 0.7, 0.6 + Math.floor(k / 2) * 1.2, -2.07, { emissive: '#ffcf6a', ei: 1.3, shadow: false }); }
  // sunset glow
  gl(g, '#ffb070', 14, 0.6, -4, 1.6, -16);
  return { g, fog: { c: 0xc06a6a, n: 12, f: 42 }, hemi: ['#8a90d8', '#3a3048', 0.95], sun: { c: '#ffb07a', i: 2.6, p: [-5, 3.6, 2.5], t: [0, 1, 0], sh: 6 }, exposure: 1.08 };
}

function S_eli_apt() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#0a1024', '#141c3a', '#0c1226'));
  K.plane(30, 30, '#4a3830', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.85 });
  K.plane(4.5, 4, '#5a4238', 0, 0.012, 0.4, { rx: -Math.PI / 2, rough: 0.9 });
  // walls
  K.box(9, 3.8, 0.3, '#2e3a5c', 0, 1.9, -2.7);
  K.box(0.3, 3.8, 8, '#27314e', -3.6, 1.9, -0.4);
  K.box(0.3, 3.8, 8, '#27314e', 3.6, 1.9, -0.4);
  // window (night city)
  K.plane(1.9, 1.9, '#fff', 1.5, 2.1, -2.52, { mat: new THREE.MeshBasicMaterial({ map: tex('aptWin', 512, 512, nightCity(true)), toneMapped: false }), shadow: false });
  K.box(2.1, 0.1, 0.16, '#1a2236', 1.5, 1.12, -2.5); K.box(2.1, 0.1, 0.16, '#1a2236', 1.5, 3.08, -2.5); K.box(0.1, 2.0, 0.14, '#1a2236', 0.52, 2.1, -2.5); K.box(0.1, 2.0, 0.14, '#1a2236', 2.48, 2.1, -2.5); K.box(0.07, 2.0, 0.12, '#1a2236', 1.5, 2.1, -2.47);
  // pinboard
  K.box(2.2, 1.35, 0.08, '#6a5034', -0.85, 2.15, -2.52);
  K.plane(2.1, 1.25, '#fff', -0.85, 2.15, -2.46, { mat: new THREE.MeshBasicMaterial({ map: tex('cork', 512, 320, corkTxt), toneMapped: false }), shadow: false });
  // desk (in front of Eli, camera side)
  K.box(1.9, 0.08, 0.85, '#7a5238', -0.3, 0.76, -0.35);
  for (const [tx, tz] of [[-1.15, -0.68], [0.55, -0.68], [-1.15, -0.04], [0.55, -0.04]]) K.box(0.08, 0.74, 0.08, '#5a3a26', tx, 0.37, tz);
  // sketchbook + pencil + lamp + mug on desk
  K.plane(0.52, 0.36, '#f6f0e0', -0.38, 0.806, -0.3, { rx: -Math.PI / 2, rz: 0.12, shadow: false });
  K.plane(0.2, 0.28, '#fff', 0.12, 0.807, -0.42, { rx: -Math.PI / 2, rz: -0.1, shadow: false });
  K.cyl(0.075, 0.06, 0.15, '#e8d8c8', 0.34, 0.87, -0.16, { seg: 14 });
  // desk lamp
  K.cyl(0.09, 0.11, 0.03, '#2a2f40', -0.98, 0.815, -0.55); K.cyl(0.02, 0.02, 0.5, '#2a2f40', -0.98, 1.06, -0.55, { rz: 0.25 });
  K.cyl(0.05, 0.15, 0.17, '#e8b24a', -0.86, 1.33, -0.52, { rz: 0.5, open: true }); K.sph(0.06, '#fff3d0', -0.83, 1.29, -0.51, { emissive: '#ffe0a0', ei: 3 });
  gl(g, '#ffcf8a', 2.8, 0.75, -0.84, 1.3, -0.4);
  g.add(K.light('#ffc98a', 26, -0.84, 1.35, -0.3, { dist: 7 }));
  // chair behind Eli (for the sit)
  K.box(0.52, 0.06, 0.5, '#5a3e2c', -0.3, 0.45, -1.28); K.box(0.52, 0.6, 0.06, '#5a3e2c', -0.3, 0.78, -1.52);
  // bed corner left + rug + shelf + string lights
  K.box(1.9, 0.3, 1.2, '#3a2c26', -2.6, 0.16, -1.6); K.box(1.8, 0.18, 1.1, '#5a6aa8', -2.6, 0.42, -1.6); K.box(0.6, 0.14, 0.4, '#d9d6e8', -3.2, 0.58, -1.8);
  K.cyl(1.0, 1.0, 0.02, '#4a3f6a', -0.3, 0.014, -0.2, { seg: 26 });
  K.box(1.2, 0.5, 0.12, '#27314e', 2.9, 2.6, -2.52);
  for (let i = 0; i < 4; i++) K.box(0.16, 0.3, 0.16, ['#b8553f', '#3f6fa8', '#d99a3a', '#3f8f7a'][i], 2.45 + i * 0.3, 2.72, -2.44);
  for (let i = 0; i < 9; i++) gl(g, '#ffd08a', 0.5, 0.8, -3.2 + i * 0.8, 3.15 - 0.12 * Math.sin(i * 1.1), -2.35);
  return { g, fog: { c: 0x0e1428, n: 7, f: 24 }, hemi: ['#5a6aa8', '#241e33', 0.55], sun: { c: '#8ea6e8', i: 0.75, p: [3, 4.5, 3], t: [0, 1, -1], sh: 6 }, exposure: 1.12 };
}

function S_dorm() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#0a1024', '#141c3a', '#0c1226'));
  K.plane(30, 30, '#443430', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.85 });
  K.box(9, 3.8, 0.3, '#39335a', 0, 1.9, -3.0);
  K.box(0.3, 3.8, 8, '#2f2a4c', -3.8, 1.9, -0.6);
  // window with night city
  K.plane(1.7, 1.7, '#fff', -1.7, 2.3, -2.82, { mat: new THREE.MeshBasicMaterial({ map: tex('dormWin', 512, 512, nightCity(true)), toneMapped: false }), shadow: false });
  K.box(1.9, 0.1, 0.14, '#1a1a30', -1.7, 1.42, -2.8); K.box(1.9, 0.1, 0.14, '#1a1a30', -1.7, 3.18, -2.8); K.box(0.1, 1.85, 0.12, '#1a1a30', -2.62, 2.3, -2.8); K.box(0.1, 1.85, 0.12, '#1a1a30', -0.78, 2.3, -2.8);
  K.box(0.36, 2.6, 0.08, '#6a5aa8', -2.75, 2.25, -2.7); K.box(0.36, 2.6, 0.08, '#6a5aa8', -0.65, 2.25, -2.7);
  // bed (left-center) with mattress top y=0.61
  K.box(2.15, 0.34, 1.45, '#4f3a34', -0.75, 0.19, -1.65);
  K.box(2.05, 0.2, 1.36, '#d9d4e8', -0.75, 0.50, -1.65, { rough: 0.95 });
  K.box(1.25, 0.12, 1.34, '#8a7ac8', 0.25, 0.64, -1.62, { rough: 0.95 });
  K.box(0.66, 0.16, 0.46, '#f2f0fa', -1.42, 0.67, -1.7, { ry: 0.06 });
  // nightstand + lamp + pill bottle
  K.box(0.52, 0.52, 0.46, '#6a4a3c', 0.78, 0.26, -1.95);
  K.cyl(0.09, 0.12, 0.04, '#2f2a3a', 0.78, 0.54, -1.95); K.cyl(0.02, 0.02, 0.26, '#2f2a3a', 0.78, 0.68, -1.95);
  K.cyl(0.07, 0.17, 0.2, '#ffd9a0', 0.78, 0.9, -1.95, { open: true, mat: M('#ffd9a0', { emissive: '#ffb860', ei: 0.9, side: THREE.DoubleSide }) });
  gl(g, '#ffcf8a', 3.0, 0.7, 0.78, 0.92, -1.9);
  g.add(K.light('#ffc98a', 22, 0.78, 1.0, -1.6, { dist: 6.5 }));
  // shelf + plush + posters + fairy lights
  K.box(1.3, 0.08, 0.3, '#3a3358', 1.9, 2.5, -2.84);
  K.sph(0.16, '#f2a0b8', 1.55, 2.68, -2.8, { seg: 12, seg2: 10, sy: 0.9 }); K.sph(0.1, '#f2a0b8', 1.55, 2.86, -2.8, { seg: 10, seg2: 8 });
  K.sph(0.06, '#f2a0b8', 1.43, 2.9, -2.8, { seg: 8, seg2: 6 }); K.sph(0.06, '#f2a0b8', 1.67, 2.9, -2.8, { seg: 8, seg2: 6 });
  K.plane(0.6, 0.8, '#e8a0b8', 1.2, 1.5, -2.86, { shadow: false }); K.plane(0.5, 0.65, '#8ab8e8', 1.95, 1.65, -2.86, { ry: 0.05, shadow: false });
  for (let i = 0; i < 8; i++) gl(g, '#ffd08a', 0.42, 0.75, -3.0 + i * 0.62, 3.05 - 0.14 * Math.sin(i * 1.3), -2.72);
  // desk right edge + clothes on wall
  K.box(0.9, 0.06, 0.5, '#5a4034', 2.6, 0.74, -1.2); K.plane(0.5, 0.7, '#c96a8a', 2.9, 2.6, -2.83, { shadow: false });
  return { g, fog: { c: 0x100e26, n: 6.5, f: 22 }, hemi: ['#6a6aaa', '#2a2442', 0.72], sun: { c: '#8a9ae0', i: 0.85, p: [2.5, 4.5, 3], t: [0, 1, -1], sh: 6 }, exposure: 1.15 };
}

function S_clinic() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#cfe8ff', '#e8f6ff', '#f4fbff'));
  K.plane(30, 30, '#e6e0d2', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.75 });
  K.box(9, 3.6, 0.3, '#d2ecdf', 0, 1.8, -3.0);
  K.box(0.3, 3.6, 8, '#c2e2d2', -3.6, 1.8, -0.6);
  K.box(9, 0.9, 0.34, '#b6dccc', 0, 0.45, -2.98);
  // window with blinds right
  K.plane(1.5, 1.8, '#fff', 1.85, 2.25, -2.82, { mat: new THREE.MeshBasicMaterial({ map: tex('blinds', 256, 256, blindsTxt), toneMapped: false }), shadow: false });
  K.box(1.7, 0.1, 0.12, '#ffffff', 1.85, 1.32, -2.8); K.box(1.7, 0.1, 0.12, '#ffffff', 1.85, 3.18, -2.8); K.box(0.1, 1.9, 0.1, '#ffffff', 1.08, 2.25, -2.8); K.box(0.1, 1.9, 0.1, '#ffffff', 2.62, 2.25, -2.8);
  // heart poster + clock + cabinets
  K.plane(0.95, 0.95, '#fff', -0.15, 2.25, -2.82, { mat: new THREE.MeshBasicMaterial({ map: tex('heartPoster', 256, 256, heartPosterTxt), toneMapped: false }), shadow: false });
  K.plane(0.42, 0.42, '#fff', -1.5, 2.75, -2.82, { mat: new THREE.MeshBasicMaterial({ map: tex('clock', 128, 128, clockTxt), transparent: true, toneMapped: false }), shadow: false });
  K.box(0.9, 1.9, 0.5, '#ffffff', -2.6, 0.95, -2.4); K.box(0.7, 0.03, 0.04, '#9ab0c0', -2.6, 1.25, -2.14); K.box(0.7, 0.03, 0.04, '#9ab0c0', -2.6, 0.7, -2.14);
  K.box(0.6, 0.35, 0.04, '#f4f8fc', -2.6, 1.55, -2.13); K.box(0.08, 0.2, 0.05, '#c9d2dc', -2.42, 1.2, -2.1);
  // exam desk + Doc chair + patient chair
  K.box(1.8, 0.08, 0.85, '#f2ead8', 0.35, 0.76, -0.55);
  K.box(0.7, 0.7, 0.7, '#e2d8c2', 0.85, 0.38, -0.55); for (const y of [0.28, 0.48]) K.box(0.5, 0.03, 0.04, '#b0a48c', 1.22, y, -0.2);
  // monitor + chart + pills on desk
  K.box(0.42, 0.3, 0.05, '#2a3444', -0.3, 1.02, -0.72); K.box(0.06, 0.16, 0.06, '#2a3444', -0.3, 0.86, -0.74); K.plane(0.32, 0.13, '#e8f4ff', -0.3, 1.55, -2.6, { shadow: false });
  K.plane(0.42, 0.3, '#fff', 0.02, 0.806, -0.42, { rx: -Math.PI / 2, mat: new THREE.MeshBasicMaterial({ map: tex('chart', 128, 128, testChartTxt), toneMapped: false }), shadow: false });
  K.cyl(0.035, 0.035, 0.09, '#f4f1ea', 0.5, 0.845, -0.3, { seg: 10 }); K.cyl(0.04, 0.04, 0.03, '#f08a2e', 0.5, 0.905, -0.3, { seg: 10 });
  // chairs
  const chair = (x, z, col) => { K.box(0.48, 0.06, 0.48, col, x, 0.45, z); K.box(0.48, 0.5, 0.06, col, x, 0.74, z - 0.22); K.cyl(0.05, 0.07, 0.44, '#8a94a0', x, 0.22, z, { seg: 10 }); };
  chair(0.45, -1.18, '#7aa8b8'); chair(-0.45, 0.6, '#8ab8c8');
  K.plant(-3.0, 0.0, -1.2, 1.4, '#e8eef2', '#3f9a52');
  return { g, fog: { c: 0xe8f4f0, n: 14, f: 40 }, hemi: ['#f0f8ff', '#d8d2c0', 1.35], sun: { c: '#fff6e8', i: 2.5, p: [3, 5.5, 4], t: [0, 1, -1], sh: 6 }, exposure: 1.06 };
}

function S_er() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#0a1026', '#16264a', '#22345e'));
  K.plane(40, 40, '#1c2438', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.38, metal: 0.15 });
  K.plane(9, 7, '#232d45', 0, 0.012, 1.5, { rx: -Math.PI / 2, rough: 0.3, metal: 0.1 });
  // main building
  K.box(11, 6, 3, '#2a3550', 0, 3.0, -4.8);
  // canopy
  K.box(6.8, 0.32, 3.4, '#3a4668', 0, 3.5, -0.9);
  K.box(6.8, 0.14, 0.1, '#ff5a5a', 0, 3.42, 0.82, { emissive: '#ff4a4a', ei: 2.2 });
  K.box(6.8, 0.1, 0.1, '#ffe0b0', 0, 3.6, 0.84, { emissive: '#ffd9a0', ei: 2.0 });
  for (const px of [-2.7, 2.7]) { K.cyl(0.2, 0.24, 3.4, '#c4cad8', px, 1.7, -0.2, { seg: 16 }); K.cyl(0.32, 0.32, 0.14, '#8a94a8', px, 0.07, -0.2, { seg: 16 }); }
  // glass doors + red cross + glows
  K.plane(3.2, 2.5, '#fff', 0, 1.5, -3.26, { mat: new THREE.MeshBasicMaterial({ map: tex('doorGlow', 384, 384, doorGlowTxt), toneMapped: false }), shadow: false });
  for (const dx of [-1.6, -0.55, 0.55, 1.6]) K.box(0.08, 2.6, 0.1, '#aab4c8', dx, 1.5, -3.24);
  K.box(3.4, 0.1, 0.12, '#aab4c8', 0, 2.8, -3.24);
  K.plane(1.15, 1.15, '#fff', 0, 3.05, -3.22, { mat: new THREE.MeshBasicMaterial({ map: tex('redCross', 256, 256, redCross), toneMapped: false }), shadow: false });
  gl(g, '#ff5a5a', 4.2, 0.42, 0, 3.0, -2.9);
  gl(g, '#bfe0ff', 6, 0.5, 0, 1.5, -3.0);
  gl(g, '#ff8a8a', 6, 0.3, 0, 0.05, 0.6);
  gl(g, '#ffd9a0', 4.5, 0.4, 0, 3.35, 0.9);
  // wet ground glows
  gl(g, '#ff6a6a', 3.4, 0.35, -1.2, 0.05, 1.2);
  gl(g, '#7fb8ff', 3.6, 0.3, 1.1, 0.05, 1.4);
  // plants / hedge / bollards / side glows
  K.plant(-3.4, 0.0, 0.4, 1.7, '#3a3a4a', '#1f4a3a'); K.plant(3.4, 0.0, 0.4, 1.7, '#3a3a4a', '#1f4a3a');
  for (const bx of [-2.0, -1.2, 1.2, 2.0]) K.cyl(0.09, 0.1, 0.62, '#5a647a', bx, 0.31, 2.1, { seg: 10 });
  for (let i = 0; i < 10; i++) gl(g, ['#ff6a5a', '#ffd08a', '#7fb8ff'][i % 3], 1.0, 0.7, -5.5 + i * 1.2, 0.9 + hash(i, 3) * 0.8, -7.5 - hash(i, 7) * 1.5);
  g.add(K.light('#ff5a5a', 16, 0, 2.8, -2.8, { dist: 9 }));
  g.add(K.light('#cfe4ff', 24, 0, 2.4, -1.2, { dist: 9 }));
  return { g, fog: { c: 0x16223e, n: 9, f: 28 }, hemi: ['#3f4f80', '#141a2c', 0.72], sun: { c: '#8fa4ff', i: 0.75, p: [3, 4.5, 4], t: [0, 1, -1], sh: 6 }, exposure: 1.15 };
}

function S_hosp_corridor() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#0c1530', '#162244', '#0e1830'));
  K.plane(4.4, 26, '#3a4664', 0, 0, -3, { rx: -Math.PI / 2, rough: 0.35, metal: 0.1 });
  for (const sx of [-2.05, 2.05]) { K.box(0.3, 3.3, 26, '#2f3a58', sx, 1.65, -3); K.box(0.34, 0.8, 26, '#3a4a70', sx, 0.4, -3); }
  K.box(4.4, 0.2, 26, '#2a3350', 0, 3.35, -3);
  // ceiling light panels + glow + lights
  for (const z of [2.6, -0.4, -3.4, -6.4, -9.4]) {
    K.box(0.7, 0.05, 1.2, '#eaf6ff', 0, 3.24, z, { emissive: '#dff0ff', ei: 2.4, shadow: false });
    gl(g, '#cfe8ff', 2.2, 0.55, 0, 3.15, z);
  }
  g.add(K.light('#cfe4ff', 24, 0, 3.0, -0.4, { dist: 9 }));
  g.add(K.light('#bcd8ff', 20, 0, 3.0, -5.4, { dist: 9 }));
  // end wall glow
  K.plane(3.6, 2.8, '#fff', 0, 1.5, -15.8, { mat: new THREE.MeshBasicMaterial({ map: tex('nightWinDesk', 512, 384, nightCity(false)), toneMapped: false, opacity: 0.55, transparent: true }), shadow: false });
  // doors on walls + bench + handrails
  for (const [sx, z] of [[-1.88, 3.2], [-1.88, -1.8], [-1.88, -6.8], [1.88, -4.2], [1.88, -9.0]]) {
    K.plane(0.95, 2.1, '#2f3f66', sx, 1.05, z, { ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2, shadow: false });
    K.plane(0.3, 0.5, '#8fb4e8', sx + (sx < 0 ? 0.01 : -0.01), 1.55, z, { ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2, mat: new THREE.MeshBasicMaterial({ color: '#7fa4d8' }), shadow: false });
  }
  for (const sx of [-1.86, 1.86]) K.box(0.05, 0.06, 12, '#8a98b8', sx, 0.92, -3, { rough: 0.4, metal: 0.3, shadow: false });
  K.box(0.5, 0.08, 1.9, '#5a7a9a', 1.55, 0.46, 1.2); K.box(0.08, 0.6, 1.9, '#5a7a9a', 1.82, 0.75, 1.2);
  for (const bz of [0.35, 2.05]) K.box(0.42, 0.45, 0.08, '#3a4a68', 1.55, 0.22, bz);
  K.plant(-1.6, 0.0, 3.8, 1.3, '#6a5a7a', '#2f6a4a');
  return { g, fog: { c: 0x121a32, n: 8, f: 26 }, hemi: ['#4a5a8a', '#182036', 0.62], sun: { c: '#8aa0ff', i: 0.55, p: [2, 4, 3], t: [0, 1, -4], sh: 6 }, exposure: 1.22 };
}

function S_garden() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#4a5aa8', '#ff9a8a', '#ffe2b8'));
  K.plane(50, 50, '#5a9a5a', 0, 0, 0, { rx: -Math.PI / 2, rough: 1 });
  K.plane(1.7, 14, '#d9ccb8', 0.1, 0.014, 1, { rx: -Math.PI / 2, rough: 0.9 });
  // gazebo at (0.3, 0, -3.6)
  const gz = { x: 0.3, z: -3.6 };
  K.cyl(1.7, 1.7, 0.16, '#e8dcc8', gz.x, 0.08, gz.z, { seg: 8 });
  for (const [dx, dz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) K.cyl(0.085, 0.1, 2.5, '#f4eee6', gz.x + dx, 1.35, gz.z + dz, { seg: 12 });
  K.cyl(0.02, 1.85, 1.0, '#7a4a52', gz.x, 3.1, gz.z, { seg: 8, ry: Math.PI / 8 });
  K.cyl(1.95, 1.95, 0.08, '#8a5860', gz.x, 2.58, gz.z, { seg: 8 });
  K.sph(0.1, '#f4d9a0', gz.x, 3.68, gz.z);
  gl(g, '#ffd9a0', 3.4, 0.5, gz.x, 1.8, gz.z);
  // cherry tree left
  K.cyl(0.2, 0.3, 2.6, '#5a3a34', -2.6, 1.3, -2.6); K.cyl(0.12, 0.16, 1.8, '#5a3a34', -2.1, 2.4, -2.5, { rz: -0.6 });
  for (const [bx, by, bz, r, c] of [[-2.6, 3.6, -2.6, 1.25, '#ff9ab8'], [-3.5, 3.3, -2.4, 0.95, '#ffb0c8'], [-1.7, 3.4, -2.5, 0.9, '#ff9ab8'], [-2.7, 4.5, -2.7, 0.9, '#ffc0d4'], [-3.3, 4.2, -3.2, 0.8, '#ff9ab8'], [-2.0, 4.3, -3.0, 0.75, '#ffb0c8']]) K.sph(r, c, bx, by, bz, { flat: true, rough: 1, seg: 8, seg2: 6, sy: 0.8 });
  // trees right + background
  K.tree(4.3, -3.4, 1.7, '#4f9a4f', '#6b4a2a', '#6fb35a');
  K.tree(-5.2, -5.5, 1.6, '#4a9148', '#6b4a2a', '#63aa55');
  K.tree(2.2, -8.5, 1.4, '#4f9a4f', '#6b4a2a', '#6fb35a');
  // flower beds along path
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, z = 3.2 - Math.floor(i / 2) * 0.8, x = side * (1.25 + 0.25 * hash(i, 3));
    K.sph(0.26 + 0.1 * hash(i, 5), '#3f8a4a', x, 0.2, z, { flat: true, rough: 1, seg: 7, seg2: 5, sy: 0.75 });
    K.sph(0.11, ['#ff6a8a', '#ffd04a', '#ffffff', '#ff8a5a', '#f2a0c8'][i % 5], x + 0.1 * (hash(i, 7) - 0.5), 0.38, z + 0.15 * (hash(i, 9) - 0.5), { seg: 7, seg2: 5, rough: 0.8 });
  }
  // hedge + arbor posts near path
  for (const sx of [-1.25, 1.35]) { K.cyl(0.08, 0.1, 2.3, '#f0e6d6', sx, 1.15, 2.6); K.sph(0.2, '#f4ece0', sx, 2.36, 2.6, { seg: 8, seg2: 6 }); }
  K.box(2.9, 0.1, 0.12, '#f0e6d6', 0.05, 2.3, 2.6);
  for (let i = 0; i < 8; i++) K.sph(0.18, i % 2 ? '#ffb0c8' : '#3f8a4a', -1.2 + i * 0.35, 2.42 + 0.05 * (i % 2), 2.62, { flat: true, rough: 1, seg: 6, seg2: 5 });
  gl(g, '#ffc6a0', 15, 0.6, 4.5, 3.2, -14);
  return { g, fog: { c: 0xffc6b8, n: 13, f: 44 }, hemi: ['#ffd9e6', '#5a7a5a', 0.95], sun: { c: '#ffc6a4', i: 2.9, p: [4.5, 4.8, 3.5], t: [0, 1, -2], sh: 7 }, exposure: 1.05 };
}

function S_rain_street() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#0a1028', '#16264a', '#1f3058'));
  K.plane(50, 50, '#1a2238', 0, 0, 0, { rx: -Math.PI / 2, rough: 0.3, metal: 0.15 });
  K.plane(4.5, 22, '#26304c', -3.2, 0.014, -1, { rx: -Math.PI / 2, rough: 0.5 });
  // cafe building left
  K.box(4.6, 5.6, 8.5, '#3a2f3c', -4.1, 2.8, -0.6);
  const warm = new THREE.MeshBasicMaterial({ map: tex('cafeInt', 384, 384, interiorWarmTxt), toneMapped: false });
  for (const wz of [-2.2, 0.9]) {
    K.plane(2.0, 2.6, '#fff', -1.78, 1.55, wz, { ry: Math.PI / 2, mat: warm, shadow: false });
    K.box(0.12, 0.14, 2.2, '#2a1f22', -1.76, 0.3, wz); K.box(0.12, 0.14, 2.2, '#2a1f22', -1.76, 2.86, wz);
    K.box(0.1, 2.7, 0.12, '#2a1f22', -1.75, 1.58, wz - 1.05); K.box(0.1, 2.7, 0.12, '#2a1f22', -1.75, 1.58, wz + 1.05); K.box(0.1, 2.7, 0.08, '#2a1f22', -1.74, 1.58, wz);
  }
  K.box(1.7, 0.12, 7.4, '#1f6a5a', -1.0, 2.75, -0.7, { rz: 0.22 });
  gl(g, '#ffb060', 9, 0.55, -1.2, 1.6, -0.4);
  gl(g, '#ffb060', 7, 0.45, -1.0, 1.2, 1.0);
  g.add(K.light('#ffb060', 30, -1.0, 1.6, -0.3, { dist: 9 }));
  // street lamps
  for (const [lx, lz] of [[0.9, -3.0], [2.3, 1.4], [-0.2, -6.5]]) {
    K.cyl(0.07, 0.11, 4.5, '#1a1f2c', lx, 2.25, lz);
    K.box(0.34, 0.5, 0.34, '#ffe2a8', lx, 4.6, lz, { emissive: '#ffd58a', ei: 2.6 });
    K.cyl(0.22, 0.05, 0.16, '#1a1f2c', lx, 4.9, lz, { seg: 4, ry: Math.PI / 4 });
    gl(g, '#ffd08a', 4.5, 0.7, lx, 4.55, lz);
    gl(g, '#ffc87a', 3.0, 0.28, lx, 0.06, lz + 0.6);
  }
  g.add(K.light('#ffd08a', 26, 1.0, 4.2, -1.6, { dist: 10 }));
  // background towers / clock tower
  const bc = ['#1c2440', '#222b4c', '#1a2138'];
  for (let i = 0; i < 7; i++) K.box(2.2, 5 + hash(i, 3) * 4, 2, bc[i % 3], -1 + i * 2.4, 3, -11 - hash(i, 5) * 3, { shadow: false, rough: 1 });
  K.box(1.6, 8.5, 1.6, '#232c4c', 2.8, 4.25, -10.5, { shadow: false });
  K.cyl(0.03, 1.15, 1.9, '#1c2440', 2.8, 9.4, -10.5, { seg: 4, ry: Math.PI / 4, shadow: false });
  K.plane(0.9, 0.9, '#fff', 2.8, 6.9, -9.68, { mat: new THREE.MeshBasicMaterial({ map: tex('clock', 128, 128, clockTxt), transparent: true, toneMapped: false }), shadow: false });
  gl(g, '#ffe0a0', 2.4, 0.55, 2.8, 6.9, -9.4);
  for (let i = 0; i < 16; i++) K.box(0.12, 0.18, 0.05, '#ffd98a', -1.5 + (i % 8) * 1.8, 1.6 + Math.floor(i / 8) * 1.6, -9.9, { emissive: '#ffcf6a', ei: 1.4, shadow: false });
  // trees, hedges, bench
  K.tree(4.4, -3.6, 1.7, '#1f4a3a', '#2a2a2a', '#265a44');
  K.tree(4.0, 1.6, 1.3, '#1f4a3a', '#2a2a2a', '#265a44');
  K.sph(0.5, '#1f4a3a', 2.9, 0.4, -1.2, { flat: true, rough: 1, seg: 7, seg2: 5 });
  K.cyl(0.05, 0.05, 2.8, '#5a6068', 3.4, 1.4, 0.2, { rz: 0.9 }); K.torus(0.26, 0.03, '#2a2f3a', 3.2, 0.62, 1.05, { rseg: 16 }); K.torus(0.26, 0.03, '#2a2f3a', 4.1, 0.62, 1.05, { rseg: 16 });
  return { g, fog: { c: 0x0e1830, n: 9, f: 32 }, hemi: ['#2f3f70', '#0e1424', 0.7], sun: { c: '#8fa4e8', i: 0.9, p: [3, 5, 4], t: [0, 1, -1], sh: 6 }, exposure: 1.15 };
}

function S_univ_corridor() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#0a1026', '#141c3c', '#1a2444'));
  K.plane(4.6, 26, '#2c3a60', 0, 0, -3, { rx: -Math.PI / 2, rough: 0.32, metal: 0.12 });
  for (const sx of [-2.1, 2.1]) { K.box(0.3, 3.3, 26, '#263252', sx, 1.65, -3); K.box(0.34, 0.75, 26, '#324468', sx, 0.38, -3); }
  K.box(4.6, 0.2, 26, '#222c48', 0, 3.35, -3);
  // ceiling strips
  for (const z of [2.4, -1.2, -4.8, -8.4]) {
    K.box(0.5, 0.05, 1.5, '#eaf6ff', 0, 3.24, z, { emissive: '#dff0ff', ei: 2.2, shadow: false });
    gl(g, '#cfe8ff', 2.4, 0.5, 0, 3.12, z);
  }
  g.add(K.light('#cfe4ff', 22, 0, 3.0, 0.8, { dist: 8 }));
  g.add(K.light('#bcd8ff', 20, 0, 3.0, -4.6, { dist: 9 }));
  // lockers left wall
  for (let i = 0; i < 11; i++) {
    const z = 4.4 - i * 0.66;
    K.box(0.38, 1.95, 0.6, i % 3 === 1 ? '#2f7a9a' : '#2a6f92', -1.76, 1.1, z);
    K.box(0.02, 0.26, 0.4, '#1d4f6a', -1.56, 1.72, z); K.box(0.02, 0.1, 0.12, '#c9d2e0', -1.55, 1.15, z + 0.16);
  }
  // right wall: windows + bulletin + bench + plant
  for (const z of [0.6, -3.6]) {
    K.plane(1.5, 1.6, '#fff', 1.92, 2.0, z, { ry: -Math.PI / 2, mat: new THREE.MeshBasicMaterial({ map: tex('nightWinDesk', 512, 384, nightCity(false)), toneMapped: false }), shadow: false });
    K.box(0.1, 1.74, 0.1, '#1a2238', 1.9, 2.0, z - 0.8); K.box(0.1, 1.74, 0.1, '#1a2238', 1.9, 2.0, z + 0.8); K.box(0.1, 0.1, 1.6, '#1a2238', 1.9, 1.16, z);
  }
  K.box(0.8, 0.07, 1.6, '#5a4034', 1.55, 0.45, 2.6); for (const bz of [1.9, 3.3]) K.box(0.06, 0.45, 0.4, '#3a2c26', 1.55, 0.22, bz);
  K.plant(-1.45, 0.0, 3.6, 1.5, '#b0603a', '#2f7a4a');
  K.box(0.06, 0.9, 1.3, '#b08a54', 1.93, 1.75, -1.6);
  // scattered papers on floor
  for (let i = 0; i < 9; i++) K.plane(0.3, 0.22, '#e8e6de', -1.4 + hash(i, 3) * 2.8, 0.016 + i * 0.001, 1.6 - hash(i, 5) * 3.6, { rx: -Math.PI / 2, rz: hash(i, 7) * 3, shadow: false });
  // cliffhanger props: phone + pills + bottle (hidden until shot enables)
  const phone = new THREE.Group();
  const ph = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.15), new THREE.MeshStandardMaterial({ color: '#22263a', roughness: 0.4 }));
  phone.add(ph);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.12), new THREE.MeshBasicMaterial({ color: '#bfe6ff', toneMapped: false }));
  screen.rotation.x = -Math.PI / 2; screen.position.y = 0.008; phone.add(screen);
  phone.position.set(-0.05, 0.012, 0.72); phone.rotation.y = 0.4; g.add(phone);
  const cur = new THREE.Group();
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#ffe86a', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  c1.rotation.x = -Math.PI / 2; cur.add(c1);
  const c2 = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.16, 28), new THREE.MeshBasicMaterial({ color: '#ffe86a', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  c2.rotation.x = -Math.PI / 2; cur.add(c2);
  cur.position.set(-0.05, 0.02, 0.72); cur.visible = false; g.add(cur);
  const pills = new THREE.Group();
  const pillCols = ['#ffffff', '#ffd23f', '#8fd8ff', '#ffffff', '#ffb3c8', '#ffffff', '#ffd23f', '#8fd8ff', '#ffffff', '#ffb3c8', '#ffffff', '#ffd23f'];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996, r = 0.1 + 0.34 * hash(i, 3);
    const pm = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.024, 3, 8), new THREE.MeshStandardMaterial({ color: pillCols[i], roughness: 0.5 }));
    pm.rotation.z = Math.PI / 2; pm.rotation.y = hash(i, 5) * 3; pm.position.set(0.0 + Math.cos(a) * r * 0.95, 0.014, 0.68 + Math.sin(a) * r * 0.5); pills.add(pm);
  }
  const bottle = new THREE.Group();
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.095, 12), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 })); bottle.add(bb);
  const bc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 12), new THREE.MeshStandardMaterial({ color: '#f08a2e', roughness: 0.6 })); bc2.position.y = 0.058; bottle.add(bc2);
  bottle.rotation.z = Math.PI / 2 - 0.1; bottle.rotation.y = 0.5; bottle.position.set(-0.34, 0.04, 0.6); g.add(bottle);
  g.add(pills);
  return { g, fog: { c: 0x0e1830, n: 8, f: 25 }, hemi: ['#3f4f88', '#161e34', 0.68], sun: { c: '#8aa0ff', i: 0.6, p: [2, 4, 3], t: [0, 1, -4], sh: 6 }, exposure: 1.22, userData: { phone, cur, pills, bottle } };
}

function S_rain_window() {
  const g = new THREE.Group(), K = new Kit(g);
  g.add(makeSky('#080c1c', '#101830', '#0c1224'));
  K.box(8, 6, 0.3, '#141824', 0, 2.4, -2.2);
  // window view (night bokeh)
  K.plane(3.6, 3.3, '#fff', 0, 2.05, -2.03, { mat: new THREE.MeshBasicMaterial({ map: tex('endWin', 640, 640, nightCity(true)), toneMapped: false }), shadow: false });
  // frame
  for (const fx of [-1.86, 0, 1.86]) K.box(0.14, 3.5, 0.16, '#1c2030', fx, 2.05, -1.98);
  for (const fy of [0.32, 2.05, 3.8]) K.box(3.9, 0.14, 0.2, '#1c2030', 0, fy, -1.98);
  // curtains
  K.box(0.7, 3.7, 0.12, '#262a4a', -2.25, 2.1, -1.9); K.box(0.7, 3.7, 0.12, '#262a4a', 2.25, 2.1, -1.9);
  // sill + mug + plant
  K.box(4.4, 0.14, 0.55, '#3a3040', 0, 0.26, -1.78);
  K.cyl(0.13, 0.12, 0.24, '#e8d4c0', -0.72, 0.45, -1.68, { seg: 18, rough: 0.5 }); K.torus(0.06, 0.02, '#e8d4c0', -0.57, 0.45, -1.68, { rseg: 12, tseg: 6 });
  K.cyl(0.11, 0.09, 0.2, '#c96f4a', 0.95, 0.43, -1.7, { seg: 14 }); K.sph(0.16, '#3f9a52', 0.95, 0.62, -1.7, { flat: true, rough: 1, seg: 7, seg2: 5 });
  K.sph(0.12, '#ff9ab8', 0.86, 0.74, -1.68, { seg: 7, seg2: 5 });
  // string lights along top
  for (let i = 0; i < 11; i++) gl(g, i % 2 ? '#ffd08a' : '#ffc06a', 0.46, 0.85, -2.2 + i * 0.44, 3.62 - 0.16 * Math.sin(i * 0.9), -1.86);
  g.add(K.light('#ffc27a', 18, -0.8, 2.6, -1.2, { dist: 7 }));
  g.add(K.light('#ffb060', 10, 0.9, 1.4, -1.2, { dist: 5 }));
  return { g, fog: { c: 0x0c1224, n: 5, f: 16 }, hemi: ['#6a6aa8', '#241e36', 0.55], sun: { c: '#8a9aff', i: 0.5, p: [2, 4, 2], t: [0, 2, -2], sh: 4 }, exposure: 1.18 };
}

let SETS = null;
export function buildSets(scene) {
  if (SETS) return SETS;
  SETS = {};
  const makers = {
    gate: S_gate, corridor: S_campus_corridor, library: S_library,
    teashop_day: () => S_teashop(false), teashop_night: () => S_teashop(true),
    desk: S_desk, bleachers: S_bleachers, overpass: S_overpass, apt: S_eli_apt, dorm: S_dorm,
    clinic: S_clinic, er: S_er, hosp_corridor: S_hosp_corridor, garden: S_garden,
    rain_street: S_rain_street, univ_corridor: S_univ_corridor, rain_window: S_rain_window,
  };
  for (const k of Object.keys(makers)) {
    const s = makers[k]();
    s.g.visible = false; s.name = k;
    scene.add(s.g); SETS[k] = s;
  }
  return SETS;
}
