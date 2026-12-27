// Anim Studio engine - multi-part 2D ink actors (designed in y-up "design px", mounted in 3D world)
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
};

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

// ---------------- face (y-down local coords around head centre, ported from ep1 chars.js) ----------------
function talkMouth(g, R, my, open, lw) {
  const h = R * (0.05 + 0.13 * open), w = R * (0.12 + 0.05 * open);
  g.beginPath(); g.ellipse(0, my + h * 0.15, w, h, 0, 0, TAU); ink(g, '#5a2a30', INK, lw * 0.85);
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
  const dot = (x, y, r) => { circ(g, x, y, r, dark, null); circ(g, x - r * 0.3, y - r * 0.32, r * 0.3, '#ffffff', null); };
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
  if (expr === 'sleep') {
    arcEye(-es, ey, R * 0.11, false); arcEye(es, ey, R * 0.11, false);
    brow(-1, -R * 0.26, -R * 0.21, lw * 0.8); brow(1, -R * 0.26, -R * 0.21, lw * 0.8);
    if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.12, R * 0.06);
    blush(); return;
  }
  if (expr === 'happy') {
    arcEye(-es, ey, R * 0.125, true); arcEye(es, ey, R * 0.125, true);
    brow(-1, -R * 0.30, -R * 0.22, lw * 0.8); brow(1, -R * 0.30, -R * 0.22, lw * 0.8);
    if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.20, R * 0.16);
    blush(); return;
  }
  if (expr === 'laughing') {
    arcEye(-es, ey, R * 0.14, true); arcEye(es, ey, R * 0.14, true);
    brow(-1, -R * 0.32, -R * 0.24, lw * 0.8); brow(1, -R * 0.32, -R * 0.24, lw * 0.8);
    openO(R * 0.19, R * 0.17);
    blush(); return;
  }
  if (expr === 'cryclosed') {
    arcEye(-es, ey, R * 0.13, false); arcEye(es, ey, R * 0.13, false);
    brow(-1, -R * 0.33, -R * 0.18); brow(1, -R * 0.33, -R * 0.18);
    // tear streams
    for (const sx of [-1, 1]) { rr(g, sx * es - R * 0.075, ey + R * 0.04, R * 0.15, R * 0.52, R * 0.075, '#8fd8ff', INK, Math.max(3.5, lw * 0.5)); }
    if (open) talkMouth(g, R, my, o.talk, lw); else openO(R * 0.17, R * 0.12);
    blush(); return;
  }
  if (expr === 'crying') {
    dot(-es, ey, R * 0.095); dot(es, ey, R * 0.095);
    brow(-1, -R * 0.33, -R * 0.17); brow(1, -R * 0.33, -R * 0.17);
    const tf = o.tearFall || 0;
    tear(-es - R * 0.06, R * 0.30 + tf * R * 0.55, R * 0.125);
    tear(es + R * 0.06, R * 0.26 + ((tf + 0.5) % 1) * R * 0.55, R * 0.125);
    if (open) talkMouth(g, R, my, o.talk, lw); else frown(R * 0.18, R * 0.07);
    blush(); return;
  }
  if (o.blink) {
    arcEye(-es, ey, R * 0.11, false); arcEye(es, ey, R * 0.11, false);
    if (open) talkMouth(g, R, my, o.talk, lw); else { g.beginPath(); g.moveTo(-R * 0.12, my); g.lineTo(R * 0.12, my); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); }
    return;
  }
  switch (expr) {
    case 'smile': case 'tender':
      dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
      brow(-1, -R * 0.27, -R * 0.21, lw * 0.8); brow(1, -R * 0.27, -R * 0.21, lw * 0.8);
      if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.16, R * 0.11);
      if (o.teary) tear(-es, R * 0.28, R * 0.10);
      blush(); break;
    case 'sad':
      dot(-es, ey, R * 0.09); dot(es, ey, R * 0.09);
      brow(-1, -R * 0.31, -R * 0.19); brow(1, -R * 0.31, -R * 0.19);
      if (open) talkMouth(g, R, my, o.talk, lw); else frown(R * 0.15, R * 0.06);
      if (o.tears) tear(-es - R * 0.04, R * 0.29, R * 0.10);
      break;
    case 'worried': case 'scared':
      dot(-es, ey, R * 0.09); dot(es, ey, R * 0.09);
      brow(-1, -R * 0.33, -R * 0.17); brow(1, -R * 0.33, -R * 0.17);
      if (open) talkMouth(g, R, my, o.talk, lw); else chev();
      break;
    case 'surprised':
      for (const sx of [-1, 1]) { circ(g, sx * es, ey, R * 0.15, '#ffffff', INK, lw * 0.7); circ(g, sx * es, ey + R * 0.02, R * 0.06, dark, null); }
      g.beginPath(); g.arc(-es, -R * 0.34, R * 0.14, Math.PI * 1.2, Math.PI * 1.8); g.strokeStyle = INK; g.lineWidth = lw * 0.85; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.arc(es, -R * 0.34, R * 0.14, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
      if (open) talkMouth(g, R, my, o.talk, lw); else openO(R * 0.085, R * 0.10);
      break;
    case 'angry':
      dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
      brow(-1, -R * 0.11, -R * 0.30, lw * 1.05); brow(1, -R * 0.11, -R * 0.30, lw * 1.05);
      if (open) talkMouth(g, R, my, o.talk, lw); else frown(R * 0.19, R * 0.09);
      blush(); break;
    case 'cold':
      line(g, -es - R * 0.13, ey, -es + R * 0.13, ey, INK, lw); line(g, es - R * 0.13, ey, es + R * 0.13, ey, INK, lw);
      circ(g, -es, ey + R * 0.005, R * 0.06, dark, null); circ(g, es, ey + R * 0.005, R * 0.06, dark, null);
      brow(-1, -R * 0.20, -R * 0.24, lw * 0.85); brow(1, -R * 0.20, -R * 0.24, lw * 0.85);
      if (open) talkMouth(g, R, my, o.talk, lw); else line(g, -R * 0.14, my + R * 0.05, R * 0.14, my + R * 0.05, INK, lw);
      break;
    case 'tired':
      g.beginPath(); g.arc(-es, ey + R * 0.06, R * 0.11, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = INK; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.arc(es, ey + R * 0.06, R * 0.11, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      brow(-1, -R * 0.23, -R * 0.22, lw * 0.8); brow(1, -R * 0.23, -R * 0.22, lw * 0.8);
      if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.10, R * 0.05);
      break;
    default:
      dot(-es, ey, R * 0.085); dot(es, ey, R * 0.085);
      brow(-1, -R * 0.25, -R * 0.22, lw * 0.8); brow(1, -R * 0.25, -R * 0.22, lw * 0.8);
      if (open) talkMouth(g, R, my, o.talk, lw); else smile(R * 0.13, R * 0.08);
  }
}

// ---------------- part drawing (y-up) ----------------
function torsoEli(g) {
  const p = PAL.eli;
  rr(g, -106, 300, 212, 310, 46, p.top, INK, 10);
  // white tee strip
  g.fillStyle = p.topD; g.fillRect(-34, 306, 68, 288);
  g.fillStyle = '#f7f7fb'; g.fillRect(-30, 306, 60, 286);
  line(g, -30, 310, -30, 590, INK, 8); line(g, 30, 310, 30, 590, INK, 8);
  line(g, 0, 308, 0, 592, INK, 8);
  // collar
  g.beginPath(); g.moveTo(-42, 598); g.lineTo(0, 560); g.lineTo(42, 598); ink(g, null, INK, 10);
  g.beginPath(); g.moveTo(-30, 600); g.lineTo(-8, 574); g.moveTo(30, 600); g.lineTo(8, 574); ink(g, null, '#f7f7fb', 7);
  // hem + pockets
  line(g, -98, 318, 98, 318, INK, 7);
  line(g, -88, 352, -54, 352, p.topD, 6); line(g, 54, 352, 88, 352, p.topD, 6);
}
function torsoMia(g) {
  const p = PAL.mia;
  // skirt
  poly(g, [[-92, 310], [92, 310], [118, 142], [-118, 142]], p.skirt, INK, 10);
  for (const dx of [-58, -20, 20, 58]) line(g, dx * 0.9, 300, dx * 1.15, 150, 'rgba(14,26,70,0.55)', 7);
  // blouse
  rr(g, -88, 300, 176, 308, 40, p.blouse, INK, 10);
  // cardigan panels
  g.beginPath(); g.moveTo(-92, 606); g.quadraticCurveTo(-120, 600, -116, 540); g.lineTo(-110, 298); g.lineTo(-34, 298); g.quadraticCurveTo(-26, 420, -30, 560); g.lineTo(-44, 606); g.quadraticCurveTo(-64, 618, -92, 606); g.closePath(); ink(g, p.cardigan, INK, 9);
  g.beginPath(); g.moveTo(92, 606); g.quadraticCurveTo(120, 600, 116, 540); g.lineTo(110, 298); g.lineTo(34, 298); g.quadraticCurveTo(26, 420, 30, 560); g.lineTo(44, 606); g.quadraticCurveTo(64, 618, 92, 606); g.closePath(); ink(g, p.cardigan, INK, 9);
  // collar
  g.beginPath(); g.moveTo(-26, 606); g.lineTo(0, 566); g.lineTo(26, 606); ink(g, null, INK, 9);
  // buttons
  for (const [bx, by] of [[-38, 520], [-36, 462], [38, 520], [36, 462]]) circ(g, bx, by, 6, '#8a5a10', null);
}
function torsoBea(g) {
  const p = PAL.bea;
  rr(g, -106, 300, 212, 310, 46, p.top, INK, 10);
  g.fillStyle = p.tee; g.fillRect(-30, 306, 60, 288);
  line(g, -30, 310, -30, 590, INK, 8); line(g, 30, 310, 30, 590, INK, 8);
  line(g, 0, 308, 0, 592, INK, 8);
  g.beginPath(); g.moveTo(-42, 598); g.lineTo(0, 562); g.lineTo(42, 598); ink(g, null, INK, 10);
  line(g, -98, 318, 98, 318, INK, 7);
}
function torsoDoc(g) {
  const p = PAL.doc;
  rr(g, -108, 190, 216, 428, 42, p.coat, INK, 10);
  // scrubs V
  poly(g, [[-40, 612], [40, 612], [0, 468]], p.scrubs, INK, 8);
  // lapels
  g.beginPath(); g.moveTo(-46, 606); g.lineTo(-8, 520); g.lineTo(-44, 492); ink(g, null, INK, 8);
  g.beginPath(); g.moveTo(46, 606); g.lineTo(8, 520); g.lineTo(44, 492); ink(g, null, INK, 8);
  line(g, 0, 468, 0, 196, INK, 8);
  line(g, -80, 360, -42, 360, '#9aa5b8', 6); line(g, 42, 360, 80, 360, '#9aa5b8', 6);
  // stethoscope
  qline(g, -36, 598, -64, 512, -20, 482, '#26375a', 9); qline(g, 36, 598, 64, 512, 20, 482, '#26375a', 9);
  circ(g, 0, 466, 15, '#c9d2e0', INK, 7);
}
function torsoDraw(g, kind) { if (kind === 'eli') torsoEli(g); else if (kind === 'mia') torsoMia(g); else if (kind === 'bea') torsoBea(g); else torsoDoc(g); }
function sleeveColor(kind) { return kind === 'eli' ? PAL.eli.top : kind === 'mia' ? PAL.mia.cardigan : kind === 'bea' ? PAL.bea.top : PAL.doc.coat; }
function upperDraw(g, kind) { cap(g, 0, -6, 0, -88, 30, sleeveColor(kind), 7); }
function foreDraw(g, kind) {
  cap(g, 0, -6, 0, -62, 28, sleeveColor(kind), 7);
  const sk = PAL[kind].skin;
  circ(g, 0, -98, 24, sk, INK, 7);
}
function thighDraw(g, kind) {
  if (kind === 'mia') cap(g, 0, -6, 0, -144, 30, PAL.mia.skin, 7);
  else cap(g, 0, -6, 0, -144, 44, PAL[kind].pants, 8);
}
function shinDraw(g, kind) {
  const p = PAL[kind];
  if (kind === 'mia') {
    cap(g, 0, -4, 0, -112, 28, p.skin, 7);
    cap(g, 0, -108, 0, -124, 30, '#f8f8fc', 6);
    g.beginPath(); g.ellipse(8, -136, 36, 20, 0, 0, TAU); ink(g, p.shoes, INK, 8);
    line(g, -8, -122, 8, -128, INK, 5); line(g, 8, -128, 24, -122, INK, 5);
  } else {
    cap(g, 0, -4, 0, -112, 40, p.pants, 8);
    g.beginPath(); g.ellipse(8, -134, 40, 22, 0, 0, TAU); ink(g, p.shoes, INK, 8);
    line(g, -16, -140, 28, -140, p.sole, 7);
  }
}

// hair helpers: converter from ep1 chars.js coords (y-down actor coords, head centre hy) to our y-up coords
const cv = (hy) => (x, y) => [x * 0.877, 664 - 0.877 * (y - hy)];
function hairPath(g, cmds, fill, lw = 9) {
  g.beginPath();
  for (const c of cmds) { if (c[0] === 'M') g.moveTo(c[1], c[2]); else if (c[0] === 'L') g.lineTo(c[1], c[2]); else if (c[0] === 'Q') g.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'Z') g.closePath(); }
  g.closePath(); ink(g, fill, INK, lw);
}
function tf(cmds, f) {
  // map raw cmds using converter f
  return cmds.map(c => {
    if (c[0] === 'Q') { const a = f(c[1], c[2]), b = f(c[3], c[4]); return ['Q', a[0], a[1], b[0], b[1]]; }
    const a = f(c[1], c[2]); return [c[0], a[0], a[1]];
  });
}
const ELI_HAIR = [['M', -114, -600], ['Q', -122, -690, -44, -706], ['L', -52, -742], ['L', -8, -712], ['L', 14, -746], ['L', 38, -708], ['L', 78, -730], ['L', 70, -692], ['Q', 122, -672, 114, -598], ['Q', 64, -650, 20, -640], ['Q', -40, -660, -114, -600]];
const MIA_BACK = [['M', -118, -640], ['Q', -150, -520, -112, -466], ['L', -84, -500], ['L', 84, -500], ['L', 112, -466], ['Q', 150, -520, 118, -640], ['Z']];
const MIA_FRONT = [['M', -108, -604], ['Q', -112, -688, -26, -704], ['Q', 68, -712, 108, -618], ['Q', 60, -668, 10, -652], ['Q', 20, -628, 20, -616], ['Q', -16, -650, -34, -650], ['Q', -64, -648, -108, -604]];
const BEA_PONY = [['M', 64, -690], ['Q', 190, -700, 176, -560], ['Q', 166, -470, 118, -462], ['Q', 150, -540, 92, -612], ['Z']];
const BEA_CAP = [['M', -108, -610], ['Q', -114, -700, -30, -714], ['Q', 60, -722, 110, -624], ['Q', 70, -664, 14, -656], ['Q', -40, -652, -108, -610]];
const DOC_HAIR = [['M', -108, -636], ['Q', -112, -726, -20, -740], ['Q', 80, -744, 110, -650], ['Q', 66, -690, 10, -684], ['Q', -50, -682, -108, -636]];

function drawHead(g, kind, expr, talkQ, blink, tears, tf01) {
  const R = DIM.R, cy = 664;
  if (kind === 'mia') hairPath(g, tf(MIA_BACK, cv(-596)), PAL.mia.hair, 9);
  if (kind === 'bea') hairPath(g, tf(BEA_PONY, cv(-596)), PAL.bea.hair, 9);
  // head
  circ(g, 0, cy, R, PAL[kind].skin, INK, 10);
  // face in y-down local frame
  g.save(); g.translate(0, cy); g.scale(1, -1);
  drawFace(g, R, expr, { talk: talkQ, blink: !!blink, tears: !!tears, teary: !!tears, tearFall: tf01 || 0 });
  g.restore();
  // front hair
  if (kind === 'eli') hairPath(g, tf(ELI_HAIR, cv(-582)), PAL.eli.hair, 9);
  if (kind === 'mia') {
    hairPath(g, tf(MIA_FRONT, cv(-596)), PAL.mia.hair, 9);
    // red ribbon
    g.save(); g.translate(-84, 728); g.rotate(0.52);
    poly(g, [[0, 0], [-38, 22], [-34, -16]], PAL.mia.ribbon, INK, 7);
    poly(g, [[0, 0], [36, 24], [38, -14]], PAL.mia.ribbon, INK, 7);
    circ(g, 0, 0, 10, '#e84a52', INK, 6);
    g.restore();
  }
  if (kind === 'bea') {
    hairPath(g, tf(BEA_CAP, cv(-596)), PAL.bea.hair, 9);
    // glasses
    for (const sx of [-36, 36]) { g.beginPath(); g.arc(sx, 646, 37, 0, TAU); ink(g, 'rgba(255,255,255,0.16)', INK, 8); }
    line(g, -6, 646, 6, 646, INK, 8);
  }
  if (kind === 'doc') hairPath(g, tf(DOC_HAIR, cv(-622)), PAL.doc.hair, 9);
}

// ---------------- bounds [xmin, xmax, ymin, ymax] in design px + pivots (actor coords) ----------------
const BOUNDS = {
  torso: [-150, 150, 128, 650], head: [-165, 250, 520, 850], upper: [-44, 44, -116, 18],
  fore: [-42, 42, -150, 18], thigh: [-56, 56, -168, 18], shin: [-58, 62, -168, 20], prop: [-170, 170, -170, 170],
};
const TS = 1.7; // texture canvas px per design px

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
    // subdivided mesh: keep base verts + design-space coords so setPose can bend hair/cloth in the wind
    const pos = geo.attributes.position, n = pos.count;
    const dx = new Float32Array(n), dy = new Float32Array(n);
    for (let i = 0; i < n; i++) { dx[i] = pos.getX(i) + m.position.x + pivotX; dy[i] = pos.getY(i) + m.position.y + pivotY; }
    m.userData.wind = { base: new Float32Array(pos.array), dx, dy };
    pos.setUsage(THREE.DynamicDrawUsage);
  }
  return m;
}

// ---------------- 2D hand props (drawn in y-up, origin = hand centre) ----------------
const PROP_BOUNDS = [-180, 180, -180, 180];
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
  },
  book1(g) { rr(g, -60, -30, 120, 60, 10, '#2e6fb8', INK, 7); line(g, -44, 0, 44, 0, '#ffffff', 4); rr(g, -34, 10, 68, 14, 4, '#ffffff', INK, 3); },
  cup(g) {
    poly(g, [[-26, 40], [26, 40], [20, -26], [-20, -26]], '#f6b6d0', INK, 7);
    rr(g, -30, 30, 60, 15, 6, '#ffffff', INK, 6);
    line(g, 4, 42, 14, 82, INK, 9); line(g, 4, 42, 14, 82, '#ffffff', 4);
    for (let i = 0; i < 3; i++) circ(g, -10 + i * 10, 4, 4, '#5a3a2a', null);
  },
  cupGreen(g) {
    poly(g, [[-26, 40], [26, 40], [20, -26], [-20, -26]], '#bfe8c8', INK, 7);
    rr(g, -30, 30, 60, 15, 6, '#ffffff', INK, 6);
    line(g, 4, 42, 12, 80, INK, 9); line(g, 4, 42, 12, 80, '#ffffff', 4);
    for (let i = 0; i < 3; i++) circ(g, -10 + i * 10, 2, 4, '#3a2a22', null);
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
  },
  bottle(g) {
    rr(g, -30, -40, 60, 90, 12, '#f4f1ea', INK, 7);
    rr(g, -34, 46, 68, 24, 8, '#f08a2e', INK, 7);
    rr(g, -22, -14, 44, 40, 6, '#ffffff', INK, 4);
    line(g, -12, 6, 12, 6, '#d8323c', 5); line(g, -12, -4, 6, -4, '#d8323c', 5);
  },
  phone(g) {
    rr(g, -28, -50, 56, 100, 12, '#22263a', INK, 7);
    rr(g, -20, -42, 40, 78, 6, '#bfe6ff', null);
    circ(g, 0, -45, 3, '#5a6180', null);
  },
  flag(g) {
    line(g, -10, -70, 8, 96, '#6b4a2a', 9);
    poly(g, [[8, 92], [96, 72], [78, 34], [2, 50]], '#ffd23f', INK, 7);
    poly(g, [[78, 34], [96, 72], [86, 56]], '#e84a52', INK, 4);
  },
  bag(g) {
    rr(g, -44, -30, 88, 92, 12, '#c98b4a', INK, 8);
    qline(g, -28, 60, 0, 92, 28, 60, INK, 8);
    rr(g, -26, 0, 52, 30, 6, '#b0733a', INK, 5);
  },
  testpaper(g) {
    rr(g, -52, -66, 104, 132, 6, '#fbfbf4', INK, 7);
    for (let i = 0; i < 4; i++) line(g, -34, 36 - i * 22, 34 - (i % 2) * 14, 36 - i * 22, '#8a94a8', 5);
    circ(g, 22, -42, 14, '#e84a52', INK, 4);
  },
  pencil(g) {
    g.save(); g.rotate(-0.7);
    poly(g, [[-10, -60], [10, -60], [10, 50], [-10, 50]], '#f0b429', INK, 6);
    poly(g, [[-10, 50], [10, 50], [0, 78]], '#f3d9b0', INK, 6);
    poly(g, [[-4, 66], [4, 66], [0, 80]], INK, null);
    rr(g, -10, -76, 20, 16, 4, '#e86a7a', INK, 5);
    g.restore();
  },
  box(g) { rr(g, -56, -34, 112, 68, 10, '#f2b11f', INK, 8); line(g, -56, 4, 56, 4, INK, 6); rr(g, -10, -8, 20, 16, 4, '#ffffff', INK, 5); },
};

// ---------------- face / head texture cache ----------------
const staticTex = {};   // `${kind}:${part}` -> texture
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

// soft blob shadow texture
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
    // legs
    this.thighL = new THREE.Group(); this.thighL.position.set(-44, D.HIP, 0); this.body.add(this.thighL);
    this.thighL.add(partMesh(getStatic(kind, 'thigh'), 'thigh', 0, 0, 1, this.mats));
    this.shinL = new THREE.Group(); this.shinL.position.set(0, -D.THIGH, 0); this.thighL.add(this.shinL);
    this.shinL.add(partMesh(getStatic(kind, 'shin'), 'shin', 0, 0, 2, this.mats));
    this.thighR = new THREE.Group(); this.thighR.position.set(44, D.HIP, 0); this.body.add(this.thighR);
    this.thighR.add(partMesh(getStatic(kind, 'thigh'), 'thigh', 0, 0, 1, this.mats));
    this.shinR = new THREE.Group(); this.shinR.position.set(0, -D.THIGH, 0); this.thighR.add(this.shinR);
    this.shinR.add(partMesh(getStatic(kind, 'shin'), 'shin', 0, 0, 2, this.mats));
    // torso pivot at hip
    this.torso = new THREE.Group(); this.torso.position.set(0, D.HIP, 0); this.body.add(this.torso);
    this.torsoMesh = partMesh(getStatic(kind, 'torso'), 'torso', 0, D.HIP, 4, this.mats, [6, 10]);
    this.torso.add(this.torsoMesh);
    // head
    this.head = new THREE.Group(); this.head.position.set(0, D.NECK - D.HIP, 0.02); this.torso.add(this.head);
    this.headMesh = partMesh(getHeadTex(kind, 'neutral', 0, false, false, 0), 'head', 0, D.NECK, 8, this.mats, [6, 12]);
    this.head.add(this.headMesh);
    // arms
    const mkArm = (sx) => {
      const up = new THREE.Group(); up.position.set(sx * D.SH_X, D.SH_Y - D.HIP, 0.05); this.torso.add(up);
      up.add(partMesh(getStatic(kind, 'upper'), 'upper', 0, 0, 5, this.mats));
      const fo = new THREE.Group(); fo.position.set(0, -D.UPPER, 0.01); up.add(fo);
      fo.add(partMesh(getStatic(kind, 'fore'), 'fore', 0, 0, 6, this.mats));
      return { up, fo };
    };
    this.armL = mkArm(-1); this.armR = mkArm(1);
    // props (attached to forearms at hand centre)
    this.props = {};
    for (const side of ['L', 'R']) {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
      pm.position.set(0, -D.FORE, 0.03); pm.renderOrder = 7; pm.frustumCulled = false; pm.visible = false;
      (side === 'L' ? this.armL.fo : this.armR.fo).add(pm);
      this.props[side] = pm;
    }
    // blob shadow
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
  // wind: bend the top/side of the head mesh (hair + ribbon) and the lower torso mesh (skirt/cardigan/hem)
  // with layered sine waves. Pure function of time, so random-access renders stay deterministic.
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
  // add a double blink sometimes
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
// front-facing walk cycle (v3): one stance leg stays planted straight, the swing leg lifts with a knee fold,
// weight shifts over the stance foot, double-support dip, opposite arm swings forward with a bent elbow
export function poseWalk(t, o = {}) {
  const sp = o.speed === undefined ? 1.1 : o.speed;
  const ph = t * TAU * sp + (o.phase || 0);
  const c = Math.cos(ph);
  const A = o.legAmp === undefined ? 0.38 : o.legAmp, K = o.kneeAmp === undefined ? 0.60 : o.kneeAmp;
  const wR = Math.pow(Math.max(0, c), 1.25), wL = Math.pow(Math.max(0, -c), 1.25); // swing leg lift (0..1)
  const crouch = Math.pow(1 - Math.abs(c), 1.5); // double-support dip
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
    const fR = wL, fL = wR; // right arm forward while left leg swings, and vice versa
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
function lerpArr(a, b, u) { return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
export function mixPose(a, b, u) {
  const o = {};
  for (const k of ['bobX', 'bobY', 'lean', 'torso', 'head', 'wind', 'windT', 'windDir', 'windSeed']) o[k] = lerp(a[k] || 0, b[k] || 0, u);
  o.squash = lerp(a.squash === undefined ? 1 : a.squash, b.squash === undefined ? 1 : b.squash, u);
  for (const k of ['armL', 'armR', 'legL', 'legR']) o[k] = lerpArr(a[k] || [0, 0], b[k] || [0, 0], u);
  o.propL = u < 0.5 ? a.propL : b.propL; o.propR = u < 0.5 ? a.propR : b.propR;
  return o;
}
