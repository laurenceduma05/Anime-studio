// Anim Studio engine - multi-part 2D ink actors (designed in y-up "design px", mounted in 3D world)
// ★ ENHANCED EDITION ★ - richer faces, ears, hair, clothing folds, hands, props, and poses
import * as THREE from 'three';
import { TAU, clamp, clamp01, lerp, seg, smooth, easeInOut, easeOut, easeIn, backOut, pulse } from './util.js';

export const INK = '#121016';
export const PX = 0.00225;            // world metres per design px (actor ~1.8m tall)
export const DIM = { HIP: 300, THIGH: 150, SHIN: 150, SH_X: 95, SH_Y: 568, UPPER: 92, FORE: 100, NECK: 600, HEAD_CY: 664, R: 100 };

const PAL = {
  eli: { skin: '#ffe3bd', hair: '#15141c', top: '#1e4a8a', topD: '#153566', pants: '#22283a', shoes: '#f5f6fb', sole: '#2b4b8f' },
  mia: { skin: '#ffe3bd', hair: '#15141c', cardigan: '#f2b11f', blouse: '#f8f8fc', skirt: '#2a55b8', ribbon: '#d8323c', shoes: '#f8f8fc', sole: '#2a2f45' },
  bea: { skin: '#ffe3bd', hair: '#15141c', top: '#1fb3b0', tee: '#f7f7fb', pants: '#23262f', shoes: '#1fb3b0', sole: '#f7f8fc' },
  doc: { skin: '#d9a36c', hair: '#2a2c36', coat: '#f6f8fc', scrubs: '#2a9d9a', pants: '#3a4a5a', shoes: '#3a2a22', sole: '#1e1a18' },
  ina: { skin: '#e7b58c', hair: '#2b2933', hairG: '#9a97a4', blouse: '#7d9c84', apron: '#f3e4c6', apronD: '#d8c19a', skirt: '#493f5c', patch: '#d06a5a', shoes: '#a9713f', sole: '#6c4425' },
  anak: { skin: '#f1c59d', hair: '#17161f', top: '#d24a3a', topD: '#a5342a', cord: '#f6ecd4', pants: '#262c43', shoes: '#f5f5fa', sole: '#d24a3a' },
  anak_older: { skin: '#f1c59d', hair: '#17161f', top: '#4f7a68', topD: '#3c5f51', cord: '#f6ecd4', pants: '#2c3245', shoes: '#f0efe8', sole: '#8a6a4a', apron: '#f3e4c6', apronD: '#d8c19a', patch: '#d06a5a' },
  jinnie_bata: { skin: '#f6cba4', hair: '#1c1a24', top: '#f4b23e', topD: '#d8922a', skirt: '#d65a4a', tie: '#ffd23f', shoes: '#e8a24a', sole: '#8a5a2a' },
  domeng: { skin: '#c58f63', hair: '#1c1a20', top: '#6f8a86', topD: '#566e6a', pants: '#3a3f4f', shoes: '#8a6238', sole: '#5a3d22' },
  domeng_maayos: { skin: '#c58f63', hair: '#1c1a20', top: '#3f78b8', topD: '#2c5a90', stripe: '#cfe2f7', pants: '#2a3040', shoes: '#1f1c22', sole: '#0f0d12' },
  ising: { skin: '#e5b48c', hair: '#2b2933', hairG: '#8f8c98', blouse: '#c47a66', apron: '#f0dfc0', apronD: '#d5bd96', skirt: '#3f5560', patch: '#6a8a9a', shoes: '#8a6238', sole: '#5a3d22' },
  jinnie: { skin: '#f6cba4', hair: '#191822', top: '#8fb8d8', topD: '#6f98bc', inner: '#f6f2e8', pants: '#3d4d6e', shoes: '#f5f5fa', sole: '#4a7ab0' },
  jinnie_guro: { skin: '#f0c49c', hair: '#1d1b26', hairG: '#9a97a4', cardigan: '#a8685a', top: '#efe4d2', topD: '#cbb89c', skirt: '#4a3f5e', shoes: '#8a6238', sole: '#5a3d22' },
};

// ---------------- NEW: color helpers for cell-shading ----------------
function shade(hex, amt) {
  const c = parseInt(hex.slice(1), 16);
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  r = Math.round(r * (1 - amt)); g = Math.round(g * (1 - amt)); b = Math.round(b * (1 - amt));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function tint(hex, amt) {
  const c = parseInt(hex.slice(1), 16);
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  r = Math.round(r + (255 - r) * amt); g = Math.round(g + (255 - g) * amt); b = Math.round(b + (255 - b) * amt);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ---------------- 2D helpers (y-up design coords) ----------------
function ink(g, fill, stroke = INK, lw = 8) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function circ(g, x, y, r, fill, stroke = INK, lw = 7) { g.beginPath(); g.arc(x, y, r, 0, TAU); ink(g, fill, stroke, lw); }
function poly(g, pts, fill, stroke = INK, lw = 7, close = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); ink(g, fill, stroke, lw); }
function rr(g, x, y, w, h, r, fill, stroke = INK, lw = 8) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); ink(g, fill, stroke, lw);
}
function line(g, x1, y1, x2, y2, color = INK, lw = 7) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); ink(g, null, color, lw); }
function qline(g, x1, y1, cx, cy, x2, y2, color = INK, lw = 7) { g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); ink(g, null, color, lw); }
function cap(g, x1, y1, x2, y2, w, fill, lw = 7) {
  g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = INK; g.lineWidth = w + lw * 2; g.stroke();
  g.strokeStyle = fill; g.lineWidth = w; g.stroke();
}
// NEW: subtle fold curve helper (uses shade color, thin line)
function fold(g, x1, y1, cx, cy, x2, y2, color, lw = 5) { qline(g, x1, y1, cx, cy, x2, y2, color, lw); }
// NEW: highlight strip on a garment
function hiStrip(g, x, y, w, h, color, r = 6) { rr(g, x, y, w, h, r, color, null, 0); }

// ---------------- face (y-down local coords around head centre, ported from ep1 chars.js) ----------------
function talkMouth(g, R, my, open, lw) {
  const h = R * (0.05 + 0.13 * open), w = R * (0.12 + 0.05 * open);
  g.beginPath(); g.ellipse(0, my + h * 0.15, w, h, 0, 0, TAU); ink(g, '#5a2a30', INK, lw * 0.85);
  // NEW: upper teeth hint when wide open
  if (open > 0.5) {
    g.beginPath(); g.ellipse(0, my - h * 0.32, w * 0.65, h * 0.20, 0, 0, TAU);
    g.fillStyle = '#f0ebe0'; g.fill();
  }
  g.beginPath(); g.ellipse(0, my + h * 0.55, w * 0.5, h * 0.34, 0, 0, TAU); g.fillStyle = '#e86a7a'; g.fill();
}
function tearDrop(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y - s * 1.2);
  g.bezierCurveTo(x + s, y - s * 0.1, x + s * 0.95, y + s * 0.8, x, y + s * 0.9);
  g.bezierCurveTo(x - s * 0.95, y + s * 0.8, x - s, y - s * 0.1, x, y - s * 1.2);
  ink(g, '#8fd8ff', INK, Math.max(3.5, s * 0.5));
}
export function drawFace(g, R, expr, o = {}) {
  const es = R * 0.36, ey = -R * 0.02, my = R * 0.40, lw = Math.max(6, R * 0.075);
  const dark = '#1d1620';
  // NEW: enhanced eye with double-shine + subtle iris ring
  const dot = (x, y, r) => {
    circ(g, x, y, r, dark, null);
    circ(g, x - r * 0.32, y - r * 0.34, r * 0.34, '#ffffff', null);
    g.beginPath(); g.arc(x, y, r * 1.18, 0, TAU);
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = r * 0.22; g.stroke();
  };
  const arcEye = (x, y, r2, up) => {
    g.beginPath();
    if (up) g.arc(x, y + r2 * 0.45, r2, Math.PI * 1.12, Math.PI * 1.88);
    else g.arc(x, y - r2 * 0.10, r2, Math.PI * 0.10, Math.PI * 0.90);
    g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
  };
  const brow = (side, innerY, outerY, th) => { g.beginPath(); g.moveTo(side * (es + R * 0.19), outerY); g.lineTo(side * (es - R * 0.17), innerY); g.strokeStyle = INK; g.lineWidth = th || lw * 0.95; g.lineCap = 'round'; g.stroke(); };
  const smile = (w, d, y) => { y = y === undefined ? my : y; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + d * 2, w, y); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  const frown = (w, d, y) => { y = y === undefined ? my : y; g.beginPath(); g.moveTo(-w, y + d); g.quadraticCurveTo(0, y - d, w, y + d); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  const openO = (w, h) => { g.beginPath(); g.ellipse(0, my + h * 0.2, w, h, 0, 0, TAU); ink(g, '#5a2a30', INK, lw * 0.8); };
  const chev = () => { g.beginPath(); g.moveTo(-R * 0.17, my + R * 0.03); g.lineTo(-R * 0.07, my - R * 0.04); g.lineTo(0, my + R * 0.03); g.lineTo(R * 0.07, my - R * 0.04); g.lineTo(R * 0.17, my + R * 0.03); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const blush = () => {
    g.save(); g.fillStyle = 'rgba(255,140,150,0.36)';
    g.beginPath(); g.ellipse(-es - R * 0.20, R * 0.26, R * 0.15, R * 0.085, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(es + R * 0.20, R * 0.26, R * 0.15, R * 0.085, 0, 0, TAU); g.fill(); g.restore();
  };
  const open = (o.talk || 0) > 0.05;
  const tear = (x, y, s) => tearDrop(g, x, y, s);
  // NEW: nose
  const nose = () => {
    g.beginPath();
    g.moveTo(-R * 0.02, R * 0.15);
    g.quadraticCurveTo(R * 0.02, R * 0.21, R * 0.06, R * 0.17);
    g.strokeStyle = INK; g.lineWidth = lw * 0.48; g.lineCap = 'round'; g.stroke();
  };

  // ---- existing expressions ----
  if (expr === 'sleep') {
    arcEye(-es, ey, R * 0.11, false); arcEye(es, ey, R * 0.11, false);
    brow(-1, -R * 0.26, -R * 0.21, lw * 0.8); brow(1, -R * 0.26, -R * 0.21, lw * 0.8);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.12, R * 0.06);
    blush(); return;
  }
  if (expr === 'happy') {
    arcEye(-es, ey, R * 0.125, true); arcEye(es, ey, R * 0.125, true);
    brow(-1, -R * 0.30, -R * 0.22, lw * 0.8); brow(1, -R * 0.30, -R * 0.22, lw * 0.8);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.20, R * 0.16);
    blush(); return;
  }
  if (expr === 'laughing') {
    arcEye(-es, ey, R * 0.14, true); arcEye(es, ey, R * 0.14, true);
    brow(-1, -R * 0.32, -R * 0.24, lw * 0.8); brow(1, -R * 0.32, -R * 0.24, lw * 0.8);
    nose();
    openO(R * 0.19, R * 0.17);
    blush(); return;
  }
  if (expr === 'cryclosed') {
    arcEye(-es, ey, R * 0.13, false); arcEye(es, ey, R * 0.13, false);
    brow(-1, -R * 0.33, -R * 0.18); brow(1, -R * 0.33, -R * 0.18);
    for (const sx of [-1, 1]) { rr(g, sx * es - R * 0.075, ey + R * 0.04, R * 0.15, R * 0.52, R * 0.075, '#8fd8ff', INK, Math.max(3.5, lw * 0.5)); }
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw); else openO(R * 0.17, R * 0.12);
    blush(); return;
  }
  if (expr === 'crying') {
    dot(-es, ey, R * 0.095); dot(es, ey, R * 0.095);
    brow(-1, -R * 0.33, -R * 0.17); brow(1, -R * 0.33, -R * 0.17);
    const tf = o.tearFall || 0;
    tear(-es - R * 0.06, R * 0.30 + tf * R * 0.55, R * 0.125);
    tear(es + R * 0.06, R * 0.26 + ((tf + 0.5) % 1) * R * 0.55, R * 0.125);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw); else frown(R * 0.18, R * 0.07);
    blush(); return;
  }
  if (o.blink) {
    arcEye(-es, ey, R * 0.11, false); arcEye(es, ey, R * 0.11, false);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw); else { g.beginPath(); g.moveTo(-R * 0.12, my); g.lineTo(R * 0.12, my); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); }
    return;
  }

  // ---- NEW: 6 new expressions ----
  if (expr === 'smirk') {
    dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
    // half-lid lines
    line(g, -es - R * 0.14, ey - R * 0.12, -es + R * 0.14, ey - R * 0.12, INK, lw * 0.85);
    line(g, es - R * 0.14, ey - R * 0.12, es + R * 0.14, ey - R * 0.12, INK, lw * 0.85);
    brow(-1, -R * 0.26, -R * 0.22, lw * 0.85);
    brow(1, -R * 0.31, -R * 0.24, lw * 0.9);
    nose();
    // crooked half-smile
    g.beginPath(); g.moveTo(-R * 0.16, my + R * 0.02);
    g.quadraticCurveTo(R * 0.02, my + R * 0.10, R * 0.18, my - R * 0.03);
    g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
    blush(); return;
  }
  if (expr === 'determined') {
    dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
    brow(-1, -R * 0.16, -R * 0.28, lw * 1.0); brow(1, -R * 0.16, -R * 0.28, lw * 1.0);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw);
    else { g.beginPath(); g.moveTo(-R * 0.13, my + R * 0.02); g.quadraticCurveTo(0, my + R * 0.05, R * 0.13, my + R * 0.02); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); }
    return;
  }
  if (expr === 'shy') {
    dot(-es, ey + R * 0.08, R * 0.085); dot(es, ey + R * 0.08, R * 0.085);
    brow(-1, -R * 0.24, -R * 0.24, lw * 0.8); brow(1, -R * 0.24, -R * 0.24, lw * 0.8);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.11, R * 0.06);
    // bigger blush
    g.save(); g.fillStyle = 'rgba(255,140,150,0.55)';
    g.beginPath(); g.ellipse(-es - R * 0.20, R * 0.26, R * 0.18, R * 0.10, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(es + R * 0.20, R * 0.26, R * 0.18, R * 0.10, 0, 0, TAU); g.fill(); g.restore();
    return;
  }
  if (expr === 'thinking') {
    dot(-es - R * 0.04, ey - R * 0.06, R * 0.085); dot(es - R * 0.04, ey - R * 0.06, R * 0.085);
    brow(-1, -R * 0.26, -R * 0.22, lw * 0.85);
    brow(1, -R * 0.36, -R * 0.28, lw * 0.9);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw);
    else { g.beginPath(); g.ellipse(R * 0.04, my, R * 0.05, R * 0.055, 0, 0, TAU); ink(g, '#5a2a30', INK, lw * 0.7); }
    return;
  }
  if (expr === 'pout') {
    dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
    brow(-1, -R * 0.28, -R * 0.22, lw * 0.85); brow(1, -R * 0.28, -R * 0.22, lw * 0.85);
    nose();
    if (open) talkMouth(g, R, my, o.talk, lw);
    else { g.beginPath(); g.ellipse(R * 0.02, my + R * 0.02, R * 0.09, R * 0.07, 0, 0, TAU); ink(g, '#c85a6a', INK, lw * 0.85); }
    blush(); return;
  }
  if (expr === 'scream') {
    for (const sx of [-1, 1]) {
      circ(g, sx * es, ey, R * 0.15, '#ffffff', INK, lw * 0.7);
      circ(g, sx * es, ey, R * 0.06, dark, null);
    }
    brow(-1, -R * 0.30, -R * 0.22, lw); brow(1, -R * 0.30, -R * 0.22, lw);
    nose();
    g.beginPath(); g.ellipse(0, my + R * 0.05, R * 0.19, R * 0.22, 0, 0, TAU); ink(g, '#5a2a30', INK, lw * 0.9);
    g.beginPath(); g.ellipse(0, my - R * 0.12, R * 0.16, R * 0.05, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
    g.beginPath(); g.ellipse(0, my + R * 0.14, R * 0.10, R * 0.07, 0, 0, TAU); g.fillStyle = '#e86a7a'; g.fill();
    return;
  }

  // ---- existing switch ----
  switch (expr) {
    case 'smile': case 'tender':
      dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
      brow(-1, -R * 0.27, -R * 0.21, lw * 0.8); brow(1, -R * 0.27, -R * 0.21, lw * 0.8);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.16, R * 0.11);
      if (o.teary) tear(-es, R * 0.28, R * 0.10);
      blush(); break;
    case 'sad':
      dot(-es, ey, R * 0.09); dot(es, ey, R * 0.09);
      brow(-1, -R * 0.31, -R * 0.19); brow(1, -R * 0.31, -R * 0.19);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else frown(R * 0.15, R * 0.06);
      if (o.tears) tear(-es - R * 0.04, R * 0.29, R * 0.10);
      break;
    case 'worried': case 'scared':
      dot(-es, ey, R * 0.09); dot(es, ey, R * 0.09);
      brow(-1, -R * 0.33, -R * 0.17); brow(1, -R * 0.33, -R * 0.17);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else chev();
      break;
    case 'surprised':
      for (const sx of [-1, 1]) { circ(g, sx * es, ey, R * 0.15, '#ffffff', INK, lw * 0.7); circ(g, sx * es, ey + R * 0.02, R * 0.06, dark, null); }
      g.beginPath(); g.arc(-es, -R * 0.34, R * 0.14, Math.PI * 1.2, Math.PI * 1.8); g.strokeStyle = INK; g.lineWidth = lw * 0.85; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.arc(es, -R * 0.34, R * 0.14, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else openO(R * 0.085, R * 0.10);
      break;
    case 'angry':
      dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
      brow(-1, -R * 0.11, -R * 0.30, lw * 1.05); brow(1, -R * 0.11, -R * 0.30, lw * 1.05);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else frown(R * 0.19, R * 0.09);
      blush(); break;
    case 'cold':
      line(g, -es - R * 0.13, ey, -es + R * 0.13, ey, INK, lw); line(g, es - R * 0.13, ey, es + R * 0.13, ey, INK, lw);
      circ(g, -es, ey + R * 0.005, R * 0.06, dark, null); circ(g, es, ey + R * 0.005, R * 0.06, dark, null);
      brow(-1, -R * 0.20, -R * 0.24, lw * 0.85); brow(1, -R * 0.20, -R * 0.24, lw * 0.85);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else line(g, -R * 0.14, my + R * 0.05, R * 0.14, my + R * 0.05, INK, lw);
      break;
    case 'tired':
      g.beginPath(); g.arc(-es, ey + R * 0.06, R * 0.11, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.arc(es, ey + R * 0.06, R * 0.11, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      brow(-1, -R * 0.23, -R * 0.22, lw * 0.8); brow(1, -R * 0.23, -R * 0.22, lw * 0.8);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.10, R * 0.05);
      break;
    default:
      dot(-es, ey, R * 0.085); dot(es, ey, R * 0.085);
      brow(-1, -R * 0.25, -R * 0.22, lw * 0.8); brow(1, -R * 0.25, -R * 0.22, lw * 0.8);
      nose();
      if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.13, R * 0.08);
  }
}

// ---------------- part drawing (y-up) ----------------
function torsoEli(g) {
  const p = PAL.eli;
  rr(g, -106, 300, 212, 310, 46, p.top, INK, 10);
  g.fillStyle = p.topD; g.fillRect(-34, 306, 68, 288);
  g.fillStyle = '#f7f7fb'; g.fillRect(-30, 306, 60, 286);
  line(g, -30, 310, -30, 590, INK, 8); line(g, 30, 310, 30, 590, INK, 8);
  line(g, 0, 308, 0, 592, INK, 8);
  g.beginPath(); g.moveTo(-42, 598); g.lineTo(0, 560); g.lineTo(42, 598); ink(g, null, INK, 10);
  g.beginPath(); g.moveTo(-30, 600); g.lineTo(-8, 574); g.moveTo(30, 600); g.lineTo(8, 574); ink(g, null, '#f7f7fb', 7);
  line(g, -98, 318, 98, 318, INK, 7);
  line(g, -88, 352, -54, 352, p.topD, 6); line(g, 54, 352, 88, 352, p.topD, 6);
  // NEW: folds + highlight on blue panels
  fold(g, -78, 470, -58, 440, -66, 400, shade(p.top, 0.22), 5);
  fold(g, 78, 470, 58, 440, 66, 400, shade(p.top, 0.22), 5);
  fold(g, -86, 360, -76, 340, -80, 322, shade(p.top, 0.28), 4);
  hiStrip(g, -100, 540, 9, 60, tint(p.top, 0.18), 4);
  hiStrip(g, 91, 540, 9, 60, tint(p.top, 0.18), 4);
}
function torsoMia(g) {
  const p = PAL.mia;
  poly(g, [[-92, 310], [92, 310], [118, 142], [-118, 142]], p.skirt, INK, 10);
  for (const dx of [-58, -20, 20, 58]) line(g, dx * 0.9, 300, dx * 1.15, 150, 'rgba(14,26,70,0.55)', 7);
  rr(g, -88, 300, 176, 308, 40, p.blouse, INK, 10);
  g.beginPath(); g.moveTo(-92, 606); g.quadraticCurveTo(-120, 600, -116, 540); g.lineTo(-110, 298); g.lineTo(-34, 298); g.quadraticCurveTo(-26, 420, -30, 560); g.lineTo(-44, 606); g.quadraticCurveTo(-64, 618, -92, 606); g.closePath(); ink(g, p.cardigan, INK, 9);
  g.beginPath(); g.moveTo(92, 606); g.quadraticCurveTo(120, 600, 116, 540); g.lineTo(110, 298); g.lineTo(34, 298); g.quadraticCurveTo(26, 420, 30, 560); g.lineTo(44, 606); g.quadraticCurveTo(64, 618, 92, 606); g.closePath(); ink(g, p.cardigan, INK, 9);
  g.beginPath(); g.moveTo(-26, 606); g.lineTo(0, 566); g.lineTo(26, 606); ink(g, null, INK, 9);
  for (const [bx, by] of [[-38, 520], [-36, 462], [38, 520], [36, 462]]) {
    circ(g, bx, by, 6, '#8a5a10', null);
    circ(g, bx - 2, by - 2, 2, '#fff2c0', null); // NEW: button shine
  }
  // NEW: cardigan folds + blouse highlight
  fold(g, -100, 500, -84, 460, -90, 420, shade(p.cardigan, 0.22), 5);
  fold(g, 100, 500, 84, 460, 90, 420, shade(p.cardigan, 0.22), 5);
  hiStrip(g, -30, 380, 6, 80, 'rgba(255,255,255,0.55)', 3); // blouse highlight strip
  // skirt hem stitch
  g.setLineDash([6, 5]); line(g, -114, 152, 114, 152, 'rgba(255,255,255,0.35)', 4); g.setLineDash([]);
}
function torsoBea(g) {
  const p = PAL.bea;
  rr(g, -106, 300, 212, 310, 46, p.top, INK, 10);
  g.fillStyle = p.tee; g.fillRect(-30, 306, 60, 288);
  line(g, -30, 310, -30, 590, INK, 8); line(g, 30, 310, 30, 590, INK, 8);
  line(g, 0, 308, 0, 592, INK, 8);
  g.beginPath(); g.moveTo(-42, 598); g.lineTo(0, 562); g.lineTo(42, 598); ink(g, null, INK, 10);
  line(g, -98, 318, 98, 318, INK, 7);
  // NEW: folds + highlight
  fold(g, -76, 460, -56, 430, -64, 392, shade(p.top, 0.22), 5);
  fold(g, 76, 460, 56, 430, 64, 392, shade(p.top, 0.22), 5);
  hiStrip(g, -100, 540, 9, 56, tint(p.top, 0.20), 4);
  hiStrip(g, 91, 540, 9, 56, tint(p.top, 0.20), 4);
  // white tee stitch lines
  g.setLineDash([4, 4]); line(g, -28, 320, -28, 580, 'rgba(0,0,0,0.25)', 3); line(g, 28, 320, 28, 580, 'rgba(0,0,0,0.25)', 3); g.setLineDash([]);
}
function torsoDoc(g) {
  const p = PAL.doc;
  rr(g, -108, 190, 216, 428, 42, p.coat, INK, 10);
  poly(g, [[-40, 612], [40, 612], [0, 468]], p.scrubs, INK, 8);
  g.beginPath(); g.moveTo(-46, 606); g.lineTo(-8, 520); g.lineTo(-44, 492); ink(g, null, INK, 8);
  g.beginPath(); g.moveTo(46, 606); g.lineTo(8, 520); g.lineTo(44, 492); ink(g, null, INK, 8);
  line(g, 0, 468, 0, 196, INK, 8);
  line(g, -80, 360, -42, 360, '#9aa5b8', 6); line(g, 42, 360, 80, 360, '#9aa5b8', 6);
  qline(g, -36, 598, -64, 512, -20, 482, '#26375a', 9); qline(g, 36, 598, 64, 512, 20, 482, '#26375a', 9);
  circ(g, 0, 466, 15, '#c9d2e0', INK, 7);
  // NEW: coat folds + pocket stitching
  fold(g, -92, 520, -74, 480, -82, 440, '#c8d2e0', 5);
  fold(g, 92, 520, 74, 480, 82, 440, '#c8d2e0', 5);
  fold(g, -98, 400, -80, 380, -86, 340, '#c8d2e0', 5);
  fold(g, 98, 400, 80, 380, 86, 340, '#c8d2e0', 5);
  hiStrip(g, -104, 560, 8, 44, 'rgba(255,255,255,0.7)', 3);
  // pocket stitches
  g.setLineDash([5, 4]); line(g, -80, 370, -42, 370, '#7a8698', 3); line(g, 42, 370, 80, 370, '#7a8698', 3); g.setLineDash([]);
  // stethoscope shine
  circ(g, -3, 463, 5, 'rgba(255,255,255,0.7)', null);
}
function torsoIna(g, p = PAL.ina) {
  poly(g, [[-88, 324], [88, 324], [124, 132], [-124, 132]], p.skirt, INK, 10);
  for (const dx of [-54, -18, 18, 54]) line(g, dx * 0.86, 314, dx * 1.22, 140, 'rgba(20,16,34,0.5)', 6);
  rr(g, -100, 300, 200, 314, 44, p.blouse, INK, 10);
  line(g, -36, 606, -50, 552, INK, 14); line(g, -36, 606, -50, 552, p.apron, 7);
  line(g, 36, 606, 50, 552, INK, 14); line(g, 36, 606, 50, 552, p.apron, 7);
  g.beginPath(); g.moveTo(-62, 552); g.lineTo(62, 552); g.lineTo(82, 292); g.lineTo(-82, 292); g.closePath(); ink(g, p.apron, INK, 9);
  rr(g, -40, 392, 80, 70, 12, p.apronD, INK, 6);
  line(g, -40, 432, 40, 432, INK, 5);
  rr(g, 28, 306, 42, 36, 6, p.patch, INK, 5);
  g.beginPath(); g.moveTo(-34, 610); g.lineTo(0, 568); g.lineTo(34, 610); ink(g, null, INK, 9);
  // NEW: blouse folds + apron highlight + patch stitch
  fold(g, -88, 480, -74, 440, -82, 400, shade(p.blouse, 0.22), 5);
  fold(g, 88, 480, 74, 440, 82, 400, shade(p.blouse, 0.22), 5);
  hiStrip(g, -60, 460, 8, 60, tint(p.apron, 0.30), 3);
  g.setLineDash([4, 3]); line(g, -30, 398, 30, 398, 'rgba(120,90,40,0.4)', 3); g.setLineDash([]);
  // apron hem stitch
  g.setLineDash([6, 5]); line(g, -78, 302, 78, 302, 'rgba(120,90,40,0.45)', 4); g.setLineDash([]);
}
function torsoAnak(g, p = PAL.anak) {
  rr(g, -108, 300, 216, 314, 46, p.top, INK, 10);
  g.beginPath(); g.moveTo(-88, 604); g.quadraticCurveTo(-78, 654, 0, 646); g.quadraticCurveTo(78, 654, 88, 604); g.lineTo(64, 572); g.lineTo(-64, 572); g.closePath(); ink(g, p.topD, INK, 9);
  qline(g, -36, 604, -44, 556, -38, 512, INK, 13); qline(g, -36, 604, -44, 556, -38, 512, p.cord, 6);
  qline(g, 36, 604, 44, 556, 38, 512, INK, 13); qline(g, 36, 604, 44, 556, 38, 512, p.cord, 6);
  g.beginPath(); g.moveTo(-66, 384); g.lineTo(66, 384); g.lineTo(82, 314); g.lineTo(-82, 314); g.closePath(); ink(g, p.topD, INK, 8);
  line(g, -58, 360, -44, 322, INK, 6); line(g, 58, 360, 44, 322, INK, 6);
  line(g, -100, 320, 100, 320, INK, 6);
  // NEW: folds + highlight
  fold(g, -78, 520, -60, 480, -68, 440, shade(p.top, 0.22), 5);
  fold(g, 78, 520, 60, 480, 68, 440, shade(p.top, 0.22), 5);
  hiStrip(g, -100, 560, 9, 44, tint(p.top, 0.18), 4);
  hiStrip(g, 91, 560, 9, 44, tint(p.top, 0.18), 4);
  // cord aglets
  circ(g, -38, 510, 5, p.cord, INK, 4); circ(g, 38, 510, 5, p.cord, INK, 4);
}
function torsoAnakOlder(g) {
  const p = PAL.anak_older;
  torsoAnak(g, p);
  line(g, -36, 606, -50, 552, INK, 14); line(g, -36, 606, -50, 552, p.apron, 7);
  line(g, 36, 606, 50, 552, INK, 14); line(g, 36, 606, 50, 552, p.apron, 7);
  g.beginPath(); g.moveTo(-62, 552); g.lineTo(62, 552); g.lineTo(82, 292); g.lineTo(-82, 292); g.closePath(); ink(g, p.apron, INK, 9);
  rr(g, -40, 392, 80, 70, 12, p.apronD, INK, 6);
  line(g, -40, 432, 40, 432, INK, 5);
  rr(g, 28, 306, 42, 36, 6, p.patch, INK, 5);
  hiStrip(g, -60, 460, 8, 60, tint(p.apron, 0.30), 3);
  g.setLineDash([6, 5]); line(g, -78, 302, 78, 302, 'rgba(120,90,40,0.45)', 4); g.setLineDash([]);
}
function torsoBata(g) {
  const p = PAL.jinnie_bata;
  poly(g, [[-92, 306], [92, 306], [116, 160], [-116, 160]], p.skirt, INK, 10);
  for (const dx of [-56, -20, 20, 56]) line(g, dx * 0.9, 296, dx * 1.14, 168, 'rgba(90,20,20,0.45)', 6);
  rr(g, -96, 296, 192, 280, 42, p.top, INK, 10);
  g.beginPath(); g.moveTo(-38, 574); g.lineTo(0, 540); g.lineTo(38, 574); ink(g, null, INK, 9);
  rr(g, -44, 356, 88, 58, 10, p.topD, INK, 6);
  line(g, -82, 318, 82, 318, p.topD, 6);
  circ(g, 0, 386, 12, p.tie, INK, 4);
  // NEW: folds + highlight
  fold(g, -72, 470, -56, 440, -62, 404, shade(p.top, 0.22), 5);
  fold(g, 72, 470, 56, 440, 62, 404, shade(p.top, 0.22), 5);
  hiStrip(g, -90, 500, 9, 56, tint(p.top, 0.20), 4);
  hiStrip(g, 81, 500, 9, 56, tint(p.top, 0.20), 4);
  // skirt hem stitch
  g.setLineDash([5, 4]); line(g, -112, 170, 112, 170, 'rgba(255,255,255,0.30)', 4); g.setLineDash([]);
}
function torsoDomeng(g, p = PAL.domeng) {
  rr(g, -104, 300, 208, 308, 44, p.top, INK, 10);
  g.beginPath(); g.moveTo(-42, 600); g.lineTo(0, 528); g.lineTo(42, 600); ink(g, p.topD, INK, 9);
  line(g, 0, 528, 0, 306, INK, 6);
  for (const by of [478, 428, 378, 336]) circ(g, 0, by, 5, '#e8dcc4', INK, 3);
  rr(g, -78, 420, 50, 48, 8, p.topD, INK, 5); rr(g, 28, 420, 50, 48, 8, p.topD, INK, 5);
  line(g, -96, 322, 96, 322, INK, 6);
  // NEW: folds + highlight + pocket stitches
  fold(g, -76, 500, -60, 468, -68, 436, shade(p.top, 0.20), 5);
  fold(g, 76, 500, 60, 468, 68, 436, shade(p.top, 0.20), 5);
  hiStrip(g, -98, 540, 8, 44, tint(p.top, 0.18), 3);
  hiStrip(g, 90, 540, 8, 44, tint(p.top, 0.18), 3);
  g.setLineDash([4, 3]); line(g, -76, 428, -30, 428, 'rgba(0,0,0,0.30)', 3); line(g, 30, 428, 76, 428, 'rgba(0,0,0,0.30)', 3); g.setLineDash([]);
  // button shines
  for (const by of [478, 428, 378, 336]) circ(g, -1.5, by - 1.5, 1.8, '#fff9e0', null);
}
function torsoDomengNeat(g) {
  const p = PAL.domeng_maayos;
  rr(g, -104, 300, 208, 308, 44, p.top, INK, 10);
  for (let i = -4; i <= 4; i++) { if (i === 0) continue; line(g, i * 22, 306, i * 22, 604, p.stripe, 5); }
  g.beginPath(); g.moveTo(-42, 600); g.lineTo(0, 522); g.lineTo(42, 600); ink(g, p.topD, INK, 9);
  line(g, 0, 522, 0, 306, INK, 6);
  for (const by of [472, 420, 368, 330]) circ(g, 0, by, 5, '#f2f6fc', INK, 3);
  line(g, -96, 322, 96, 322, INK, 6);
  // NEW: folds + highlight
  fold(g, -78, 500, -62, 468, -70, 436, shade(p.top, 0.20), 5);
  fold(g, 78, 500, 62, 468, 70, 436, shade(p.top, 0.20), 5);
  hiStrip(g, -98, 560, 8, 40, tint(p.top, 0.20), 3);
  // button shines
  for (const by of [472, 420, 368, 330]) circ(g, -1.5, by - 1.5, 1.8, '#ffffff', null);
}
function torsoJinnie(g) {
  const p = PAL.jinnie;
  rr(g, -102, 300, 204, 308, 44, p.top, INK, 10);
  poly(g, [[-34, 604], [34, 604], [0, 548]], p.inner, INK, 8);
  g.beginPath(); g.moveTo(-34, 604); g.lineTo(-10, 556); g.lineTo(-34, 520); ink(g, null, INK, 7);
  g.beginPath(); g.moveTo(34, 604); g.lineTo(10, 556); g.lineTo(34, 520); ink(g, null, INK, 7);
  for (const by of [486, 430, 374, 326]) {
    circ(g, 0, by, 6, '#f6f2e8', INK, 4);
    circ(g, -2, by - 2, 2.2, '#fffdf6', null);
  }
  line(g, -94, 318, 94, 318, p.topD, 6);
  // NEW: folds + highlight
  fold(g, -74, 500, -58, 468, -66, 436, shade(p.top, 0.20), 5);
  fold(g, 74, 500, 58, 468, 66, 436, shade(p.top, 0.20), 5);
  hiStrip(g, -96, 540, 8, 50, tint(p.top, 0.20), 3);
  hiStrip(g, 88, 540, 8, 50, tint(p.top, 0.20), 3);
}
function torsoJinnieGuro(g) {
  const p = PAL.jinnie_guro;
  poly(g, [[-90, 310], [90, 310], [118, 150], [-118, 150]], p.skirt, INK, 10);
  for (const dx of [-56, -20, 20, 56]) line(g, dx * 0.9, 300, dx * 1.14, 160, 'rgba(16,12,32,0.5)', 6);
  rr(g, -88, 300, 176, 306, 40, p.top, INK, 10);
  g.beginPath(); g.moveTo(-92, 606); g.quadraticCurveTo(-120, 600, -116, 540); g.lineTo(-110, 298); g.lineTo(-34, 298); g.quadraticCurveTo(-26, 420, -30, 560); g.lineTo(-44, 606); g.quadraticCurveTo(-64, 618, -92, 606); g.closePath(); ink(g, p.cardigan, INK, 9);
  g.beginPath(); g.moveTo(92, 606); g.quadraticCurveTo(120, 600, 116, 540); g.lineTo(110, 298); g.lineTo(34, 298); g.quadraticCurveTo(26, 420, 30, 560); g.lineTo(44, 606); g.quadraticCurveTo(64, 618, 92, 606); g.closePath(); ink(g, p.cardigan, INK, 9);
  g.beginPath(); g.moveTo(-26, 606); g.lineTo(0, 566); g.lineTo(26, 606); ink(g, null, INK, 9);
  for (const [bx, by] of [[-38, 500], [-36, 440], [38, 500], [36, 440]]) {
    circ(g, bx, by, 6, '#6a3a30', null);
    circ(g, bx - 2, by - 2, 2, '#f0d0a0', null);
  }
  // NEW: folds + highlight
  fold(g, -100, 490, -84, 450, -90, 410, shade(p.cardigan, 0.22), 5);
  fold(g, 100, 490, 84, 450, 90, 410, shade(p.cardigan, 0.22), 5);
  hiStrip(g, -28, 380, 6, 76, 'rgba(255,255,255,0.55)', 3);
}
function torsoDraw(g, kind) {
  if (kind === 'eli') torsoEli(g); else if (kind === 'mia') torsoMia(g); else if (kind === 'bea') torsoBea(g); else if (kind === 'ina') torsoIna(g);
  else if (kind === 'anak') torsoAnak(g); else if (kind === 'anak_older') torsoAnakOlder(g); else if (kind === 'jinnie_bata') torsoBata(g);
  else if (kind === 'domeng') torsoDomeng(g); else if (kind === 'domeng_maayos') torsoDomengNeat(g); else if (kind === 'ising') torsoIna(g, PAL.ising);
  else if (kind === 'jinnie') torsoJinnie(g); else if (kind === 'jinnie_guro') torsoJinnieGuro(g); else torsoDoc(g);
}
function sleeveColor(kind) { const p = PAL[kind]; return p.cardigan || p.top || p.blouse || p.coat; }
function upperDraw(g, kind) {
  cap(g, 0, -6, 0, -88, 30, sleeveColor(kind), 7);
  // NEW: sleeve fold
  qline(g, -12, -30, -6, -46, -14, -60, shade(sleeveColor(kind), 0.22), 4);
}
function foreDraw(g, kind) {
  cap(g, 0, -6, 0, -62, 28, sleeveColor(kind), 7);
  const sk = PAL[kind].skin;
  // NEW: cuff line
  line(g, -14, -60, 14, -60, shade(sleeveColor(kind), 0.30), 4);
  // palm
  circ(g, 0, -98, 24, sk, INK, 7);
  // NEW: thumb bump
  g.beginPath(); g.ellipse(-16, -100, 9, 13, -0.3, 0, TAU); ink(g, sk, INK, 5);
  // NEW: finger hint lines
  for (const fx of [-6, 4, 14]) {
    g.beginPath(); g.moveTo(fx, -108); g.lineTo(fx, -116);
    g.strokeStyle = INK; g.lineWidth = 3.5; g.lineCap = 'round'; g.stroke();
  }
}
function thighDraw(g, kind) {
  if (['mia', 'ina', 'ising', 'jinnie_bata', 'jinnie_guro'].includes(kind)) cap(g, 0, -6, 0, -144, 30, PAL[kind].skin, 7);
  else cap(g, 0, -6, 0, -144, 44, PAL[kind].pants, 8);
  // NEW: fold at knee area
  qline(g, -20, -60, -6, -80, -18, -100, shade(PAL[kind].pants || PAL[kind].skin, 0.30), 4);
}
function shinDraw(g, kind) {
  const p = PAL[kind];
  if (['ina', 'ising', 'jinnie_bata', 'jinnie_guro'].includes(kind)) {
    cap(g, 0, -4, 0, -116, 28, p.skin, 7);
    if (kind === 'jinnie_guro') { g.beginPath(); g.ellipse(8, -134, 34, 18, 0, 0, TAU); ink(g, p.shoes, INK, 8); line(g, -12, -128, 26, -130, '#5a3a2a', 5); }
    else { g.beginPath(); g.ellipse(8, -136, 36, 20, 0, 0, TAU); ink(g, p.shoes, INK, 8); line(g, -8, -122, 8, -128, INK, 5); line(g, 8, -128, 24, -122, INK, 5); }
  } else if (kind === 'domeng') {
    cap(g, 0, -4, 0, -96, 40, p.pants, 8);
    cap(g, 0, -100, 0, -116, 28, p.skin, 7);
    g.beginPath(); g.ellipse(8, -136, 38, 20, 0, 0, TAU); ink(g, p.shoes, INK, 8);
    line(g, -8, -124, 8, -130, INK, 5); line(g, 8, -130, 24, -124, INK, 5);
  } else if (kind === 'mia') {
    cap(g, 0, -4, 0, -112, 28, p.skin, 7);
    cap(g, 0, -108, 0, -124, 30, '#f8f8fc', 6);
    g.beginPath(); g.ellipse(8, -136, 36, 20, 0, 0, TAU); ink(g, p.shoes, INK, 8);
    line(g, -8, -122, 8, -128, INK, 5); line(g, 8, -128, 24, -122, INK, 5);
  } else {
    cap(g, 0, -4, 0, -112, 40, p.pants, 8);
    g.beginPath(); g.ellipse(8, -134, 40, 22, 0, 0, TAU); ink(g, p.shoes, INK, 8);
    line(g, -16, -140, 28, -140, p.sole, 7);
  }
  // NEW: ankle fold / shoe highlight
  g.beginPath(); g.ellipse(-2, -132, 10, 4, -0.2, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
}

// ---------------- hair helpers ----------------
const cv = (hy) => (x, y) => [x * 0.877, 664 - 0.877 * (y - hy)];
function hairPath(g, cmds, fill, lw = 9) {
  g.beginPath();
  for (const c of cmds) { if (c[0] === 'M') g.moveTo(c[1], c[2]); else if (c[0] === 'L') g.lineTo(c[1], c[2]); else if (c[0] === 'Q') g.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'Z') g.closePath(); }
  g.closePath(); ink(g, fill, INK, lw);
}
function tf(cmds, f) {
  return cmds.map(c => {
    if (c[0] === 'Q') { const a = f(c[1], c[2]), b = f(c[3], c[4]); return ['Q', a[0], a[1], b[0], b[1]]; }
    const a = f(c[1], c[2]); return [c[0], a[0], a[1]];
  });
}
// NEW: hair highlight helper (draws a soft arc on the hair top)
function hairHi(g, x, y, r, a1, a2, lw = 8) {
  g.beginPath(); g.arc(x, y, r, a1, a2);
  g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
}
// NEW: hair strand helper (thin darker line for texture)
function hairStrand(g, x1, y1, cx, cy, x2, y2, color = 'rgba(0,0,0,0.30)', lw = 3) {
  qline(g, x1, y1, cx, cy, x2, y2, color, lw);
}

const ELI_HAIR = [['M', -114, -600], ['Q', -122, -690, -44, -706], ['L', -52, -742], ['L', -8, -712], ['L', 14, -746], ['L', 38, -708], ['L', 78, -730], ['L', 70, -692], ['Q', 122, -672, 114, -598], ['Q', 64, -650, 20, -640], ['Q', -40, -660, -114, -600]];
const MIA_BACK = [['M', -118, -640], ['Q', -150, -520, -112, -466], ['L', -84, -500], ['L', 84, -500], ['L', 112, -466], ['Q', 150, -520, 118, -640], ['Z']];
const MIA_FRONT = [['M', -108, -604], ['Q', -112, -688, -26, -704], ['Q', 68, -712, 108, -618], ['Q', 60, -668, 10, -652], ['Q', 20, -628, 20, -616], ['Q', -16, -650, -34, -650], ['Q', -64, -648, -108, -604]];
const BEA_PONY = [['M', 64, -690], ['Q', 190, -700, 176, -560], ['Q', 166, -470, 118, -462], ['Q', 150, -540, 92, -612], ['Z']];
const BEA_CAP = [['M', -108, -610], ['Q', -114, -700, -30, -714], ['Q', 60, -722, 110, -624], ['Q', 70, -664, 14, -656], ['Q', -40, -652, -108, -610]];
const DOC_HAIR = [['M', -108, -636], ['Q', -112, -726, -20, -740], ['Q', 80, -744, 110, -650], ['Q', 66, -690, 10, -684], ['Q', -50, -682, -108, -636]];
const INA_BACK = [['M', -114, 700], ['Q', -134, 646, -104, 600], ['L', 104, 600], ['Q', 134, 646, 114, 700], ['Z']];
const INA_FRONT = [['M', -110, 704], ['Q', -120, 776, -44, 770], ['Q', 30, 772, 110, 708], ['Q', 82, 742, 34, 732], ['Q', -10, 724, -40, 690], ['Q', -78, 692, -110, 704]];
const ANAK_HAIR = [['M', -108, 702], ['Q', -126, 776, -48, 788], ['L', -58, 816], ['L', -14, 790], ['L', 14, 824], ['L', 44, 790], ['L', 88, 806], ['L', 76, 764], ['Q', 120, 744, 108, 698], ['Q', 76, 726, 28, 716], ['L', 8, 694], ['L', -10, 720], ['Q', -52, 708, -80, 686], ['Q', -96, 692, -108, 702]];
const BATA_BACK = [['M', -112, 700], ['Q', -134, 646, -104, 598], ['L', 104, 598], ['Q', 134, 646, 112, 700], ['Z']];
const BATA_FRONT = [['M', -108, 704], ['Q', -118, 778, -44, 772], ['Q', 30, 774, 108, 708], ['Q', 80, 740, 40, 728], ['Q', 10, 742, -12, 714], ['Q', -50, 734, -80, 700], ['Q', -98, 706, -108, 704]];
const JINNIE_BACK = [['M', -114, 704], ['Q', -144, 652, -134, 540], ['Q', -124, 462, -84, 444], ['L', 84, 444], ['Q', 124, 462, 134, 540], ['Q', 144, 652, 114, 704], ['Z']];
const JINNIE_FRONT = [['M', -110, 706], ['Q', -122, 780, -42, 774], ['Q', 46, 782, 110, 712], ['Q', 86, 752, 30, 742], ['Q', -10, 724, -46, 692], ['Q', -80, 696, -110, 706]];
const DOMENG_FRONT = [['M', -108, 704], ['Q', -120, 780, -40, 788], ['Q', 52, 794, 108, 712], ['Q', 74, 742, 26, 734], ['Q', -4, 722, -32, 700], ['Q', -72, 708, -94, 692], ['Q', -102, 698, -108, 704]];
const DOMENG_NEAT = [['M', -106, 704], ['Q', -116, 784, -30, 790], ['Q', 58, 794, 108, 714], ['Q', 66, 740, 12, 740], ['Q', -34, 736, -84, 700], ['Q', -98, 700, -106, 704]];

function drawHead(g, kind, expr, talkQ, blink, tears, tf01) {
  const R = DIM.R, cy = 664;
  if (kind === 'mia') hairPath(g, tf(MIA_BACK, cv(-596)), PAL.mia.hair, 9);
  if (kind === 'bea') hairPath(g, tf(BEA_PONY, cv(-596)), PAL.bea.hair, 9);
  if (kind === 'ina' || kind === 'ising') {
    const p = PAL[kind];
    hairPath(g, INA_BACK, p.hair, 9);
    circ(g, 18, 792, 40, p.hair, INK, 9);
    if (kind === 'ina') { qline(g, -6, 800, 18, 814, 44, 788, p.hairG, 6); qline(g, 2, 778, 26, 790, 44, 772, p.hairG, 5); }
    else qline(g, -10, 802, 16, 816, 44, 790, '#d9cfe0', 6);
  }
  if (kind === 'jinnie_bata') {
    hairPath(g, BATA_BACK, PAL.jinnie_bata.hair, 9);
    for (const sx of [-1, 1]) {
      circ(g, sx * 120, 694, 33, PAL.jinnie_bata.hair, INK, 9);
      circ(g, sx * 106, 720, 13, PAL.jinnie_bata.tie, INK, 6);
    }
  }
  if (kind === 'jinnie' || kind === 'jinnie_guro') hairPath(g, JINNIE_BACK, PAL[kind].hair, 9);
  // head
  circ(g, 0, cy, R, PAL[kind].skin, INK, 10);
  // NEW: ears
  for (const sx of [-1, 1]) {
    g.beginPath(); g.ellipse(sx * 96, cy - 6, 13, 20, sx * 0.15, 0, TAU);
    ink(g, PAL[kind].skin, INK, 7);
  }
  // face
  g.save(); g.translate(0, cy); g.scale(1, -1);
  drawFace(g, R, expr, { talk: talkQ, blink: !!blink, tears: !!tears, teary: !!tears, tearFall: tf01 || 0 });
  g.restore();
  // front hair + NEW highlights/strands
  if (kind === 'eli') {
    hairPath(g, tf(ELI_HAIR, cv(-582)), PAL.eli.hair, 9);
    hairHi(g, -20, 720, 60, Math.PI * 1.15, Math.PI * 1.45, 9);
    hairStrand(g, -60, 700, -30, 720, 10, 710, 'rgba(255,255,255,0.12)', 4);
  }
  if (kind === 'mia') {
    hairPath(g, tf(MIA_FRONT, cv(-596)), PAL.mia.hair, 9);
    hairHi(g, 0, 720, 80, Math.PI * 1.20, Math.PI * 1.55, 10);
    hairStrand(g, -70, 690, -40, 700, -10, 688, 'rgba(255,255,255,0.14)', 4);
    hairStrand(g, 40, 688, 70, 700, 90, 690, 'rgba(255,255,255,0.14)', 4);
    // red ribbon
    g.save(); g.translate(-84, 728); g.rotate(0.52);
    poly(g, [[0, 0], [-38, 22], [-34, -16]], PAL.mia.ribbon, INK, 7);
    poly(g, [[0, 0], [36, 24], [38, -14]], PAL.mia.ribbon, INK, 7);
    circ(g, 0, 0, 10, '#e84a52', INK, 6);
    circ(g, -2, -2, 3, '#ffffff', null); // ribbon shine
    g.restore();
  }
  if (kind === 'bea') {
    hairPath(g, tf(BEA_CAP, cv(-596)), PAL.bea.hair, 9);
    hairHi(g, 0, 720, 70, Math.PI * 1.2, Math.PI * 1.5, 9);
    // NEW: enhanced glasses with shine + temple arms
    for (const sx of [-36, 36]) {
      g.beginPath(); g.arc(sx, 646, 37, 0, TAU);
      ink(g, 'rgba(200,230,255,0.20)', INK, 8);
      // lens shine
      g.beginPath(); g.arc(sx - 12, 636, 14, Math.PI * 0.8, Math.PI * 1.6);
      g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke();
    }
    line(g, -6, 646, 6, 646, INK, 8);
    // temple arms
    line(g, -73, 646, -88, 640, INK, 6); line(g, 73, 646, 88, 640, INK, 6);
  }
  if (kind === 'doc') {
    hairPath(g, tf(DOC_HAIR, cv(-622)), PAL.doc.hair, 9);
    hairHi(g, 0, 700, 70, Math.PI * 1.2, Math.PI * 1.55, 9);
  }
  if (kind === 'ina' || kind === 'ising') {
    const p = PAL[kind];
    hairPath(g, INA_FRONT, p.hair, 9);
    hairHi(g, 0, 740, 70, Math.PI * 1.25, Math.PI * 1.55, 9);
    if (kind === 'ina') { qline(g, -78, 748, -54, 758, -22, 744, p.hairG, 5); qline(g, 28, 760, 58, 760, 86, 738, p.hairG, 5); }
    else { qline(g, -70, 752, -48, 760, -20, 748, '#e8c9a8', 5); }
  }
  if (kind === 'anak' || kind === 'anak_older') {
    hairPath(g, ANAK_HAIR, PAL[kind].hair, 9);
    hairHi(g, 0, 760, 80, Math.PI * 1.22, Math.PI * 1.5, 9);
    hairStrand(g, -40, 760, -10, 775, 20, 762, 'rgba(255,255,255,0.15)', 4);
  }
  if (kind === 'jinnie_bata') {
    hairPath(g, BATA_FRONT, PAL.jinnie_bata.hair, 9);
    hairHi(g, 0, 740, 70, Math.PI * 1.25, Math.PI * 1.55, 9);
    // bun shines
    for (const sx of [-1, 1]) {
      hairHi(g, sx * 120, 694, 22, Math.PI * 1.2, Math.PI * 1.5, 6);
    }
  }
  if (kind === 'domeng') {
    hairPath(g, DOMENG_FRONT, PAL.domeng.hair, 9);
    hairHi(g, 0, 740, 70, Math.PI * 1.25, Math.PI * 1.55, 9);
    // soot smudges from the tubuhan
    g.save(); g.fillStyle = 'rgba(38,30,28,0.42)';
    g.beginPath(); g.ellipse(62, 640, 22, 10, -0.35, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(-58, 626, 15, 8, 0.3, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(18, 742, 26, 8, 0.15, 0, TAU); g.fill();
    g.restore();
  }
  if (kind === 'domeng_maayos') {
    hairPath(g, DOMENG_NEAT, PAL.domeng_maayos.hair, 9);
    hairHi(g, 0, 742, 70, Math.PI * 1.25, Math.PI * 1.55, 9);
    // neat comb line
    hairStrand(g, -50, 760, 0, 768, 50, 760, 'rgba(255,255,255,0.12)', 4);
  }
  if (kind === 'jinnie' || kind === 'jinnie_guro') {
    const p = PAL[kind];
    hairPath(g, INA_FRONT, p.hair, 9);
    hairHi(g, 0, 742, 70, Math.PI * 1.25, Math.PI * 1.55, 9);
    if (kind === 'jinnie_guro') {
      qline(g, -74, 752, -50, 762, -20, 748, p.hairG, 5); qline(g, 30, 764, 60, 762, 86, 740, p.hairG, 5);
      // glasses with shine
      for (const sx of [-29, 29]) {
        g.beginPath(); g.arc(sx, 648, 27, 0, TAU);
        ink(g, 'rgba(200,230,255,0.20)', INK, 7);
        g.beginPath(); g.arc(sx - 9, 640, 10, Math.PI * 0.8, Math.PI * 1.6);
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
      }
      line(g, -6, 648, 6, 648, INK, 7);
    }
  }
}

// ---------------- bounds + textures ----------------
const BOUNDS = {
  torso: [-150, 150, 128, 650], head: [-165, 250, 520, 850], upper: [-44, 44, -116, 18],
  fore: [-42, 42, -150, 18], thigh: [-56, 56, -168, 18], shin: [-58, 62, -168, 20], prop: [-170, 170, -170, 170],
};
const TS = 1.7;
function partTex(kind, part, drawFn) {
  const b = BOUNDS[part];
  const w = Math.ceil((b[1] - b[0]) * TS), h = Math.ceil((b[3] - b[2]) * TS);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.setTransform(TS, 0, 0, -TS, -b[0] * TS, b[3] * TS);
  drawFn(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function partMesh(tex, part, pivotX, pivotY, order, mats, seg) {
  const b = BOUNDS[part];
  const w = b[1] - b[0], h = b[3] - b[2];
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  if (mats) mats.push(mat);
  const geo = seg ? new THREE.PlaneGeometry(w, h, seg[0], seg[1]) : new THREE.PlaneGeometry(w, h);
  const m = new THREE.Mesh(geo, mat);
  m.position.set((b[0] + b[1]) / 2 - pivotX, (b[2] + b[3]) / 2 - pivotY, 0);
  m.renderOrder = order; m.frustumCulled = false;
  if (seg) {
    const pos = geo.attributes.position, n = pos.count;
    const dx = new Float32Array(n), dy = new Float32Array(n);
    for (let i = 0; i < n; i++) { dx[i] = pos.getX(i) + m.position.x + pivotX; dy[i] = pos.getY(i) + m.position.y + pivotY; }
    m.userData.wind = { base: new Float32Array(pos.array), dx, dy };
    pos.setUsage(THREE.DynamicDrawUsage);
  }
  return m;
}

// ---------------- props (hand-drawn, y-up, origin = hand centre) ----------------
function propToTex(drawFn) {
  const S = 1.6, w = 360, h = 360, half = 180;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d');
  g.setTransform(S, 0, 0, -S, half * S, half * S);
  drawFn(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const PROP_DRAW = {
  books(g) {
    rr(g, -70, -8, 140, 26, 8, '#2e6fb8', INK, 7);
    rr(g, -66, 18, 132, 24, 8, '#e8b23a', INK, 7);
    rr(g, -58, 42, 116, 22, 8, '#d4553f', INK, 7);
    line(g, -52, 5, 52, 5, '#ffffff', 4); line(g, -46, 30, 46, 30, '#fff4d0', 4); line(g, -40, 53, 40, 53, '#ffd9d0', 4);
    // NEW: spine highlights
    hiStrip(g, -68, 0, 5, 18, 'rgba(255,255,255,0.35)', 2);
    hiStrip(g, -64, 22, 5, 16, 'rgba(255,255,255,0.35)', 2);
  },
  book1(g) { rr(g, -60, -30, 120, 60, 10, '#2e6fb8', INK, 7); line(g, -44, 0, 44, 0, '#ffffff', 4); rr(g, -34, 10, 68, 14, 4, '#ffffff', INK, 3); hiStrip(g, -56, 0, 5, 36, 'rgba(255,255,255,0.4)', 2); },
  cup(g) {
    poly(g, [[-26, 40], [26, 40], [20, -26], [-20, -26]], '#f6b6d0', INK, 7);
    rr(g, -30, 30, 60, 15, 6, '#ffffff', INK, 6);
    line(g, 4, 42, 14, 82, INK, 9); line(g, 4, 42, 14, 82, '#ffffff', 4);
    for (let i = 0; i < 3; i++) circ(g, -10 + i * 10, 4, 4, '#5a3a2a', null);
    // NEW: cup shine + straw
    hiStrip(g, -22, -8, 4, 30, 'rgba(255,255,255,0.45)', 2);
    g.beginPath(); g.ellipse(20, 8, 5, 12, 0.4, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
  },
  cupGreen(g) {
    poly(g, [[-26, 40], [26, 40], [20, -26], [-20, -26]], '#bfe8c8', INK, 7);
    rr(g, -30, 30, 60, 15, 6, '#ffffff', INK, 6);
    line(g, 4, 42, 12, 80, INK, 9); line(g, 4, 42, 12, 80, '#ffffff', 4);
    for (let i = 0; i < 3; i++) circ(g, -10 + i * 10, 2, 4, '#3a2a22', null);
    hiStrip(g, -22, -8, 4, 30, 'rgba(255,255,255,0.45)', 2);
  },
  paper7(g) {
    rr(g, -96, -62, 192, 124, 10, '#fbf3dc', INK, 7);
    for (let i = 0; i < 7; i++) {
      const hx = -72 + i * 24, hy = 0 + (i % 2 ? 12 : -10);
      g.beginPath(); g.moveTo(hx, hy + 10);
      g.bezierCurveTo(hx - 15, hy - 2, hx - 8, hy - 14, hx, hy - 6);
      g.bezierCurveTo(hx + 8, hy - 14, hx + 15, hy - 2, hx, hy + 10);
      g.closePath(); ink(g, '#e33a4a', INK, 4);
    }
    // NEW: paper shadow + fold crease
    hiStrip(g, -88, -56, 176, 6, 'rgba(0,0,0,0.15)', 2);
    g.setLineDash([5, 4]); line(g, -90, 40, 90, 40, 'rgba(0,0,0,0.20)', 3); g.setLineDash([]);
  },
  bottle(g) {
    rr(g, -30, -40, 60, 90, 12, '#f4f1ea', INK, 7);
    rr(g, -34, 46, 68, 24, 8, '#f08a2e', INK, 7);
    rr(g, -22, -14, 44, 40, 6, '#ffffff', INK, 4);
    line(g, -12, 6, 12, 6, '#d8323c', 5); line(g, -12, -4, 6, -4, '#d8323c', 5);
    // NEW: bottle shine
    hiStrip(g, -26, -30, 5, 70, 'rgba(255,255,255,0.5)', 2);
  },
  phone(g) {
    rr(g, -28, -50, 56, 100, 12, '#22263a', INK, 7);
    rr(g, -20, -42, 40, 78, 6, '#bfe6ff', null);
    circ(g, 0, -45, 3, '#5a6180', null);
    // NEW: screen shine
    g.beginPath(); g.ellipse(-10, 20, 6, 16, 0.3, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
  },
  flag(g) {
    line(g, -10, -70, 8, 96, '#6b4a2a', 9);
    poly(g, [[8, 92], [96, 72], [78, 34], [2, 50]], '#ffd23f', INK, 7);
    poly(g, [[78, 34], [96, 72], [86, 56]], '#e84a52', INK, 4);
    // NEW: flag shine
    g.beginPath(); g.moveTo(20, 78); g.quadraticCurveTo(40, 66, 60, 60); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; g.stroke();
  },
  bag(g) {
    rr(g, -44, -30, 88, 92, 12, '#c98b4a', INK, 8);
    qline(g, -28, 60, 0, 92, 28, 60, INK, 8);
    rr(g, -26, 0, 52, 30, 6, '#b0733a', INK, 5);
    // NEW: bag shine + buckle
    hiStrip(g, -40, 0, 5, 50, 'rgba(255,255,255,0.35)', 2);
    circ(g, 0, 20, 4, '#e8d090', INK, 3);
  },
  testpaper(g) {
    rr(g, -52, -66, 104, 132, 6, '#fbfbf4', INK, 7);
    for (let i = 0; i < 4; i++) line(g, -34, 36 - i * 22, 34 - (i % 2) * 14, 36 - i * 22, '#8a94a8', 5);
    circ(g, 22, -42, 14, '#e84a52', INK, 4);
    // NEW: grade letter + shadow
    g.save(); g.translate(22, -42); g.scale(1, -1);
    g.fillStyle = '#ffffff'; g.font = '900 22px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('A', 0, 0);
    g.restore();
    hiStrip(g, -48, -62, 96, 5, 'rgba(0,0,0,0.10)', 2);
  },
  pencil(g) {
    g.save(); g.rotate(-0.7);
    poly(g, [[-10, -60], [10, -60], [10, 50], [-10, 50]], '#f0b429', INK, 6);
    poly(g, [[-10, 50], [10, 50], [0, 78]], '#f3d9b0', INK, 6);
    poly(g, [[-4, 66], [4, 66], [0, 80]], INK, null);
    rr(g, -10, -76, 20, 16, 4, '#e86a7a', INK, 5);
    // NEW: pencil shine
    hiStrip(g, -8, -50, 3, 84, 'rgba(255,255,255,0.4)', 1);
    g.restore();
  },
  box(g) {
    rr(g, -56, -34, 112, 68, 10, '#f2b11f', INK, 8);
    line(g, -56, 4, 56, 4, INK, 6);
    rr(g, -10, -8, 20, 16, 4, '#ffffff', INK, 5);
    // NEW: box shine
    hiStrip(g, -52, 6, 4, 22, 'rgba(255,255,255,0.45)', 2);
  },
  purse(g) {
    g.beginPath(); g.ellipse(0, -6, 76, 60, 0, 0, TAU); ink(g, '#b3564a', INK, 8);
    rr(g, -56, 2, 112, 42, 16, '#c96a5a', INK, 7);
    circ(g, 0, 20, 12, '#f2cf5a', INK, 5);
    circ(g, 36, -34, 14, '#f2cf5a', INK, 5);
    // NEW: purse highlights
    hiStrip(g, -66, 6, 4, 30, 'rgba(255,255,255,0.35)', 2);
    circ(g, -4, 16, 4, '#fff2c0', null);
  },
  espading(g) {
    g.save(); g.rotate(-0.62);
    rr(g, -12, -28, 24, 86, 9, '#8a5a36', INK, 7);
    rr(g, -15, 50, 30, 16, 6, '#5a4636', INK, 6);
    g.beginPath(); g.moveTo(-16, 62); g.lineTo(18, 62); g.quadraticCurveTo(34, 130, 20, 188); g.quadraticCurveTo(4, 168, -14, 174); g.closePath(); ink(g, '#c9d2dc', INK, 7);
    g.beginPath(); g.moveTo(-4, 74); g.quadraticCurveTo(10, 122, 4, 160); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke();
    // NEW: blade shine
    g.beginPath(); g.moveTo(12, 80); g.quadraticCurveTo(22, 130, 18, 168); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; g.stroke();
    g.restore();
  },
  bill500(g) {
    rr(g, -92, -46, 184, 92, 10, '#8f78c8', INK, 8);
    rr(g, -78, -34, 156, 68, 6, null, '#e6dcff', 4);
    circ(g, -38, 0, 26, '#d9c8f5', INK, 5); circ(g, -38, 0, 13, '#8f78c8', null);
    rr(g, 22, -24, 42, 14, 4, '#e6dcff', null); rr(g, 22, -4, 32, 10, 4, '#e6dcff', null);
    g.save(); g.translate(72, 2); g.scale(1, -1);
    g.fillStyle = '#2a1840'; g.font = '900 42px "Arial Black", Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('500', 0, 0);
    g.restore();
    // NEW: bill shine
    hiStrip(g, -88, 34, 176, 6, 'rgba(255,255,255,0.35)', 3);
    g.beginPath(); g.ellipse(-60, -20, 10, 6, 0.4, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
  },

  // ★ NEW PROPS ★
  envelope(g) {
    rr(g, -86, -56, 172, 112, 8, '#fbf7ee', INK, 7);
    // flap
    g.beginPath(); g.moveTo(-86, 56); g.lineTo(0, -8); g.lineTo(86, 56); ink(g, null, INK, 6);
    // wax seal
    circ(g, 0, -6, 14, '#c8302c', INK, 4);
    circ(g, -3, -9, 4, '#f0a8a4', null);
    // address lines
    line(g, -50, 24, 50, 24, '#a8a49c', 3); line(g, -40, 12, 40, 12, '#a8a49c', 3);
  },
  key(g) {
    // bow (ring)
    g.beginPath(); g.arc(-58, 0, 30, 0, TAU); ink(g, null, INK, 16);
    g.beginPath(); g.arc(-58, 0, 30, 0, TAU); ink(g, null, '#f2cf5a', 10);
    g.beginPath(); g.arc(-62, -8, 6, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
    // shaft
    rr(g, -32, -8, 110, 16, 6, '#f2cf5a', INK, 7);
    // teeth
    rr(g, 40, 8, 12, 22, 4, '#f2cf5a', INK, 6);
    rr(g, 58, 8, 12, 28, 4, '#f2cf5a', INK, 6);
    // shaft shine
    hiStrip(g, -28, 0, 90, 4, 'rgba(255,255,255,0.55)', 1);
  },
  coin(g) {
    circ(g, 0, 0, 72, '#f2cf5a', INK, 10);
    circ(g, 0, 0, 62, '#e0b840', INK, 6);
    // inner ring
    circ(g, 0, 0, 52, null, INK, 5);
    // shine arc
    g.beginPath(); g.arc(0, 0, 56, Math.PI * 1.15, Math.PI * 1.55);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 8; g.lineCap = 'round'; g.stroke();
    // center mark
    g.save(); g.scale(1, -1);
    g.fillStyle = '#8a6010'; g.font = '900 54px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('₱', 0, 0);
    g.restore();
  },
  schoolbag(g) {
    // body
    rr(g, -78, -88, 156, 176, 26, '#3a5a9c', INK, 9);
    // front pocket
    rr(g, -56, -56, 112, 66, 14, '#2f4880', INK, 7);
    // zipper
    line(g, -56, -16, 56, -16, INK, 5);
    g.setLineDash([5, 4]); line(g, -54, -12, 54, -12, '#e8d090', 4); g.setLineDash([]);
    // top handle
    qline(g, -30, 88, 0, 110, 30, 88, INK, 9);
    // straps (on top)
    line(g, -50, 88, -70, 64, INK, 10);
    line(g, 50, 88, 70, 64, INK, 10);
    // buckles
    circ(g, -50, 28, 8, '#e8d090', INK, 5);
    circ(g, 50, 28, 8, '#e8d090', INK, 5);
    // highlight + logo
    hiStrip(g, -72, 32, 6, 120, 'rgba(255,255,255,0.35)', 3);
    circ(g, 0, -22, 16, '#f2cf5a', INK, 5);
    circ(g, -3, -25, 5, '#fff2c0', null);
  },
  photo(g) {
    rr(g, -78, -88, 156, 176, 6, '#f0e6d0', INK, 8);
    // inner photo
    rr(g, -64, -74, 128, 128, 4, '#7ac0e0', INK, 5);
    // simple mountain scene
    poly(g, [[-64, -74], [-20, -10], [20, -74]], '#5a8f5a', INK, 4);
    poly(g, [[-20, -74], [20, -30], [64, -74]], '#4a7a4a', INK, 4);
    circ(g, 30, 20, 16, '#ffd23f', INK, 4); // sun
    // shine
    g.beginPath(); g.ellipse(-40, 40, 12, 20, 0.4, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fill();
    // corner mount
    for (const [cx, cy] of [[-64, 64], [64, 64], [-64, -64], [64, -64]]) {
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx < 0 ? 14 : -14), cy); g.lineTo(cx, cy + (cy < 0 ? 14 : -14)); g.closePath(); g.fillStyle = '#2a2420'; g.fill();
    }
  },
  letter(g) {
    // folded letter
    rr(g, -74, -50, 148, 100, 6, '#fbf7ee', INK, 7);
    // fold line across middle
    line(g, -74, 0, 74, 0, INK, 4);
    g.setLineDash([5, 4]); line(g, -70, 0, 70, 0, 'rgba(0,0,0,0.30)', 3); g.setLineDash([]);
    // handwriting lines
    for (let i = 0; i < 3; i++) line(g, -56, 34 - i * 14, 56 - i * 10, 34 - i * 14, '#8a8f9c', 3);
    // corner curl
    g.beginPath(); g.moveTo(74, -50); g.lineTo(74, -30); g.lineTo(54, -50); g.closePath(); ink(g, '#e8dfc8', INK, 4);
    // small heart stamp
    g.save(); g.translate(-52, -28); g.scale(1, -1);
    g.beginPath(); g.moveTo(0, 8);
    g.bezierCurveTo(-10, -2, -6, -12, 0, -6);
    g.bezierCurveTo(6, -12, 10, -2, 0, 8);
    g.fillStyle = '#e33a4a'; g.fill();
    g.restore();
  },
};

// ---------------- caches ----------------
const staticTex = {};
const propTexCache = {};
const headCaches = {};
function getStatic(kind, part) {
  const k = kind + ':' + part;
  if (!staticTex[k]) {
    let fn;
    if (part === 'torso') fn = (g) => torsoDraw(g, kind);
    else if (part === 'upper') fn = (g) => upperDraw(g, kind);
    else if (part === 'fore') fn = (g) => foreDraw(g, kind);
    else if (part === 'thigh') fn = (g) => thighDraw(g, kind);
    else if (part === 'shin') fn = (g) => shinDraw(g, kind);
    staticTex[k] = partTex(kind, part, fn);
  }
  return staticTex[k];
}
function getHeadTex(kind, expr, talkQ, blink, tears, tfq) {
  const key = [expr, talkQ, blink ? 1 : 0, tears ? 1 : 0, tfq].join('|');
  const cache = headCaches[kind] || (headCaches[kind] = new Map());
  let t = cache.get(key);
  if (!t) {
    const b = BOUNDS.head;
    const w = Math.ceil((b[1] - b[0]) * TS), h = Math.ceil((b[3] - b[2]) * TS);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.setTransform(TS, 0, 0, -TS, -b[0] * TS, b[3] * TS);
    drawHead(g, kind, expr, talkQ, blink, tears, tfq);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    cache.set(key, t);
  }
  return t;
}
function getPropTex(name) {
  if (!propTexCache[name]) propTexCache[name] = propToTex(PROP_DRAW[name]);
  return propTexCache[name];
}
let _blobTex = null;
function blobTex() {
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); _blobTex = new THREE.CanvasTexture(c); return _blobTex;
}

// ---------------- Actor ----------------
export class Actor {
  constructor(kind, opts = {}) {
    this.kind = kind; this.mats = [];
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    const D = DIM;
    this.thighL = new THREE.Group(); this.thighL.position.set(-44, D.HIP, 0); this.body.add(this.thighL);
    this.thighL.add(partMesh(getStatic(kind, 'thigh'), 'thigh', 0, 0, 1, this.mats));
    this.shinL = new THREE.Group(); this.shinL.position.set(0, -D.THIGH, 0); this.thighL.add(this.shinL);
    this.shinL.add(partMesh(getStatic(kind, 'shin'), 'shin', 0, 0, 2, this.mats));
    this.thighR = new THREE.Group(); this.thighR.position.set(44, D.HIP, 0); this.body.add(this.thighR);
    this.thighR.add(partMesh(getStatic(kind, 'thigh'), 'thigh', 0, 0, 1, this.mats));
    this.shinR = new THREE.Group(); this.shinR.position.set(0, -D.THIGH, 0); this.thighR.add(this.shinR);
    this.shinR.add(partMesh(getStatic(kind, 'shin'), 'shin', 0, 0, 2, this.mats));
    this.torso = new THREE.Group(); this.torso.position.set(0, D.HIP, 0); this.body.add(this.torso);
    this.torsoMesh = partMesh(getStatic(kind, 'torso'), 'torso', 0, D.HIP, 4, this.mats, [6, 10]);
    this.torso.add(this.torsoMesh);
    this.head = new THREE.Group(); this.head.position.set(0, D.NECK - D.HIP, 0.02); this.torso.add(this.head);
    this.headMesh = partMesh(getHeadTex(kind, 'neutral', 0, false, false, 0), 'head', 0, D.NECK, 8, this.mats, [6, 12]);
    this.head.add(this.headMesh);
    const mkArm = (sx) => {
      const up = new THREE.Group(); up.position.set(sx * D.SH_X, D.SH_Y - D.HIP, 0.05); this.torso.add(up);
      up.add(partMesh(getStatic(kind, 'upper'), 'upper', 0, 0, 5, this.mats));
      const fo = new THREE.Group(); fo.position.set(0, -D.UPPER, 0.01); up.add(fo);
      fo.add(partMesh(getStatic(kind, 'fore'), 'fore', 0, 0, 6, this.mats));
      return { up, fo };
    };
    this.armL = mkArm(-1); this.armR = mkArm(1);
    this.props = {};
    for (const side of ['L', 'R']) {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
      pm.position.set(0, -D.FORE, 0.03); pm.renderOrder = 7; pm.frustumCulled = false; pm.visible = false;
      (side === 'L' ? this.armL.fo : this.armR.fo).add(pm);
      this.props[side] = pm;
    }
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(330, 150), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.85, toneMapped: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.set(0, 1.5, 0); this.blob.renderOrder = 0; this.root.add(this.blob);
    this.root.visible = false;
    this._faceKey = ''; this._propKeyL = ''; this._propKeyR = '';
    this._tint = null;
  }
  place(x, y, z, o = {}) {
    this.root.visible = true;
    this.root.position.set(x, y, z);
    const sc = PX * (o.scale || 1);
    this.root.scale.set(sc, sc, sc);
    this.blob.visible = o.shadow !== false;
    if (o.tint) { if (this._tint !== o.tint) { this._tint = o.tint; for (const m of this.mats) m.color.set(o.tint); } }
    else if (this._tint !== null) { this._tint = null; for (const m of this.mats) m.color.set('#ffffff'); }
    if (o.alpha !== undefined) { for (const m of this.mats) { m.opacity = o.alpha; m.transparent = true; } }
    return this;
  }
  billboard(cam) {
    const dx = cam.position.x - this.root.position.x, dz = cam.position.z - this.root.position.z;
    this.root.rotation.y = Math.atan2(dx, dz);
  }
  face(expr, talk = 0, blink = false, tears = false, tf = 0) {
    const tq = talk > 0.62 ? 1 : (talk > 0.28 ? 0.55 : 0);
    const tfq = tears ? Math.round(clamp01(tf) * 3) : 0;
    const key = expr + '|' + tq + '|' + (blink ? 1 : 0) + '|' + (tears ? 1 : 0) + '|' + tfq;
    if (key === this._faceKey) return;
    this._faceKey = key;
    const tex = getHeadTex(this.kind, expr, tq, blink, tears, tfq / 3);
    this.headMesh.material.map = tex; this.headMesh.material.needsUpdate = true;
  }
  setPose(p = {}) {
    const b = this.body;
    b.position.x = p.bobX || 0; b.position.y = p.bobY || 0; b.rotation.z = p.lean || 0;
    this.torso.rotation.z = p.torso || 0;
    this.torso.scale.y = p.squash || 1;
    this.head.rotation.z = p.head || 0;
    const aL = p.armL || [0, 0], aR = p.armR || [0, 0];
    this.armL.up.rotation.z = -aL[0]; this.armL.fo.rotation.z = aL[1];
    this.armR.up.rotation.z = aR[0]; this.armR.fo.rotation.z = -aR[1];
    const lL = p.legL || [0, 0], lR = p.legR || [0, 0];
    this.thighL.rotation.z = -lL[0]; this.shinL.rotation.z = lL[1];
    this.thighR.rotation.z = lR[0]; this.shinR.rotation.z = -lR[1];
    this.setProp('L', p.propL); this.setProp('R', p.propR);
    this.applyWind(p.wind || 0, p.windT || 0, p.windDir === undefined ? 1 : p.windDir, p.windSeed || 0);
  }
  applyWind(amp, t, dir, seed) {
    const A = amp * dir, ph = seed * 1.7;
    for (const m of [this.headMesh, this.torsoMesh]) {
      const wd = m.userData.wind; if (!wd) continue;
      const isHead = m === this.headMesh;
      const pos = m.geometry.attributes.position, arr = pos.array, base = wd.base, dx = wd.dx, dy = wd.dy;
      for (let i = 0, v = 0; i < arr.length; i += 3, v++) {
        const bx = base[i], by = base[i + 1], x = dx[v], y = dy[v];
        let w, sx, sy;
        if (isHead) {
          const top = smooth((y - 712) / 82);
          const side = smooth((Math.abs(x) - 85) / 45) * smooth((675 - y) / 90);
          w = Math.min(1, Math.max(top, side));
          const wave = Math.sin(t * 2.2 + ph + y * 0.016) + 0.5 * Math.sin(t * 3.9 + ph * 1.7 + x * 0.02 + y * 0.008);
          sx = 12 * A * w * wave;
          sy = 2.4 * A * w * Math.sin(t * 2.0 + ph + x * 0.02);
        } else {
          w = smooth((430 - y) / 220);
          const wave = Math.sin(t * 2.5 + ph + y * 0.022 + x * 0.012) + 0.5 * Math.sin(t * 4.1 + ph * 1.3 + x * 0.025);
          sx = 15 * A * w * wave;
          sy = 1.8 * A * w * Math.sin(t * 2.1 + ph + y * 0.03);
        }
        arr[i] = bx + sx; arr[i + 1] = by + sy;
      }
      pos.needsUpdate = true;
    }
  }
  setProp(side, prop) {
    const pm = this.props[side];
    const key = prop ? JSON.stringify(prop) : '';
    const kk = '_propKey' + side;
    if (this[kk] === key) return; this[kk] = key;
    if (!prop) { pm.visible = false; return; }
    pm.visible = true; pm.material.map = getPropTex(prop.name); pm.material.needsUpdate = true;
    const b = DIM.FORE;
    pm.position.set(prop.dx || 0, -b + (prop.dy || 0), 0.03);
    pm.rotation.z = prop.rot || 0;
    const sc = prop.scale || 1; pm.scale.set(sc, sc, 1);
    pm.renderOrder = prop.back ? 3 : 7;
  }
}
export const makeActor = (kind, opts) => new Actor(kind, opts);

// ---------------- blink + pose library ----------------
export function blinkAt(t, seed) {
  const period = 3.2 + (seed * 0.37 % 1) * 1.4;
  const ph = ((t + seed * 1.91) % period + period) % period;
  const d = 0.14;
  if (ph < d) return Math.sin(ph / d * Math.PI) > 0.45;
  if (seed > 1.3 && ph > d + 0.14 && ph < 2 * d + 0.14) return Math.sin((ph - d - 0.14) / d * Math.PI) > 0.45;
  return false;
}
export function poseStand(t, seed = 0, o = {}) {
  const br = Math.sin(t * 1.7 + seed * 2.1);
  return Object.assign({
    bobY: br * 1.6, torso: 0.012 * br, head: 0.02 * Math.sin(t * 0.8 + seed) + (o.head || 0),
    armL: [0.09 + 0.025 * br, 0.16], armR: [0.09 + 0.025 * br, 0.16],
    legL: [0.02, 0.04], legR: [0.02, 0.04],
    wind: o.wind === undefined ? 0.55 : o.wind, windT: t, windDir: o.windDir === undefined ? 1 : o.windDir, windSeed: seed,
  }, o.pose || {});
}
export function poseWalk(t, o = {}) {
  const sp = o.speed === undefined ? 1.1 : o.speed;
  const ph = t * TAU * sp + (o.phase || 0);
  const c = Math.cos(ph);
  const A = o.legAmp === undefined ? 0.38 : o.legAmp, K = o.kneeAmp === undefined ? 0.60 : o.kneeAmp;
  const wR = Math.pow(Math.max(0, c), 1.25), wL = Math.pow(Math.max(0, -c), 1.25);
  const crouch = Math.pow(1 - Math.abs(c), 1.5);
  const bob = o.bob === undefined ? 12 : o.bob, sway = o.sway === undefined ? 9 : o.sway;
  const pose = {
    bobY: -bob * 0.42 * crouch + (o.baseBobY || 0),
    bobX: -sway * c + (o.bobX || 0),
    torso: 0.036 * c + (o.torso || 0),
    squash: 1 - 0.012 * crouch,
    head: -0.026 * c - 0.012 * crouch + (o.head || 0),
    legR: [0.02 + A * wR + 0.05 * crouch, 0.04 + K * wR + 0.12 * crouch],
    legL: [0.02 + A * wL + 0.05 * crouch, 0.04 + K * wL + 0.12 * crouch],
    wind: o.wind === undefined ? 1.0 : o.wind, windT: t, windDir: o.windDir === undefined ? 1 : o.windDir, windSeed: o.windSeed === undefined ? 0 : o.windSeed,
  };
  if (o.lean !== undefined) pose.lean = o.lean;
  if (o.carry) {
    pose.armL = [0.26 + 0.02 * c, 1.55]; pose.armR = [0.26 - 0.02 * c, 1.55];
    pose.torso += 0.010 * crouch;
  } else {
    const aA = o.armAmp === undefined ? 0.48 : o.armAmp;
    const fR = wL, fL = wR;
    pose.armR = [0.09 + 0.16 * fR + 0.04 * wR, 0.16 + aA * fR + 0.05 * wR];
    pose.armL = [0.09 + 0.16 * fL + 0.04 * wL, 0.16 + aA * fL + 0.05 * wL];
  }
  return Object.assign(pose, o.pose || {});
}
export function poseCry(t, seed = 0, o = {}) {
  const base = poseStand(t, seed, o);
  const strength = o.strength === undefined ? 1 : o.strength;
  const shiver = Math.sin(t * 13.5 + seed * 2.7);
  const deep = Math.sin(t * 7.2 + seed * 1.9);
  const sob = Math.pow(Math.max(0, Math.sin(t * 2.4 + seed)), 2);
  return Object.assign(base, {
    bobX: (shiver * 9 + 3 * Math.sin(t * 21.0 + seed)) * strength,
    bobY: (-18 * sob - 3 * deep) * strength + (o.bobY || 0),
    lean: (0.035 * shiver + 0.018 * deep) * strength + (o.lean || 0),
    torso: (0.035 * shiver - 0.025 * sob) * strength,
    squash: 1 - 0.018 * sob * strength,
    head: (0.075 * shiver + 0.018 * deep) * strength,
    armL: [0.42 - 0.12 * sob, 1.30 + 0.22 * Math.sin(t * 10.5 + seed)],
    armR: [0.42 + 0.12 * sob, 1.30 - 0.22 * Math.sin(t * 10.5 + seed)],
    legL: [0.02 + 0.018 * deep * strength, 0.04 - 0.028 * shiver * strength],
    legR: [0.02 - 0.018 * deep * strength, 0.04 + 0.028 * shiver * strength],
    wind: o.wind === undefined ? 0.45 : o.wind,
  }, o.pose || {});
}
export function poseLaugh(t, seed = 0, o = {}) {
  const base = poseStand(t, seed, o);
  const strength = o.strength === undefined ? 1 : o.strength;
  const beat = Math.pow(Math.max(0, Math.sin(t * 5.8 + seed)), 1.2);
  const sway = Math.sin(t * 5.8 + seed + 0.8);
  return Object.assign(base, {
    bobX: 4.5 * sway * strength,
    bobY: -12 * beat * strength,
    torso: -0.05 * beat * strength,
    squash: 1 - 0.045 * beat * strength,
    head: 0.08 * sway * strength,
    armL: [0.15 + 0.62 * beat, 0.65 - 0.35 * beat],
    armR: [-0.15 - 0.62 * beat, 0.65 - 0.35 * beat],
    legL: [0.02 - 0.04 * beat, 0.04], legR: [0.02 - 0.04 * beat, 0.04],
  }, o.pose || {});
}
export function poseSit(t, seed = 0, o = {}) {
  const br = Math.sin(t * 1.6 + seed * 2.3);
  const pose = {
    bobY: -100 + br * 1.2 + (o.bobY || 0), torso: 0.01 * br,
    legR: [1.2 + (o.kneeLag || 0), 1.08], legL: [1.2 + (o.kneeLag || 0), 1.08],
    armL: [0.22, 0.9 + 0.04 * br], armR: [0.22, 0.9 - 0.04 * br], head: 0.02 * Math.sin(t * 0.8 + seed),
    wind: o.wind === undefined ? 0.35 : o.wind, windT: t, windDir: o.windDir === undefined ? 1 : o.windDir, windSeed: seed,
  };
  return Object.assign(pose, o.pose || {});
}
// ★ NEW POSES ★
export function poseWave(t, o = {}) {
  const base = poseStand(t, o.seed || 0, o);
  const w = Math.sin(t * 6.5);
  const side = o.side === 'L' ? 'L' : 'R';
  const armUp = [1.85 + 0.10 * w, 0.55 + 0.25 * w];
  const p = Object.assign(base, { head: 0.06 + (base.head || 0), torso: 0.025 });
  if (side === 'R') p.armR = armUp; else p.armL = armUp;
  return Object.assign(p, o.pose || {});
}
export function posePoint(t, o = {}) {
  const base = poseStand(t, o.seed || 0, o);
  const side = o.side === 'L' ? 'L' : 'R';
  const jitter = Math.sin(t * 2.1) * 0.03;
  const armP = [1.55 + jitter, 0.05];
  const p = Object.assign(base, { torso: (o.torso || 0) + 0.03, head: (o.head || 0) + 0.02, lean: 0.02 });
  if (side === 'R') p.armR = armP; else p.armL = armP;
  return Object.assign(p, o.pose || {});
}
function lerpArr(a, b, u) { return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
export function mixPose(a, b, u) {
  const o = {};
  for (const k of ['bobX', 'bobY', 'lean', 'torso', 'head', 'wind', 'windT', 'windDir', 'windSeed']) o[k] = lerp(a[k] || 0, b[k] || 0, u);
  o.squash = lerp(a.squash === undefined ? 1 : a.squash, b.squash === undefined ? 1 : b.squash, u);
  for (const k of ['armL', 'armR', 'legL', 'legR']) o[k] = lerpArr(a[k] || [0, 0], b[k] || [0, 0], u);
  o.propL = u < 0.5 ? a.propL : b.propL; o.propR = u < 0.5 ? a.propR : b.propR;
  return o;
}