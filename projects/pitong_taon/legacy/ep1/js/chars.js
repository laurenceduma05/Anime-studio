// PITONG TAON Ep1 - procedural 2D ink-outline characters + props (drawn from the Meta character sheet)
'use strict';
const INK = '#121016';
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = (x) => clamp(x, 0, 1);
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp01((t - a) / Math.max(1e-6, b - a));
const easeInOut = (u) => { u = clamp01(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);
const backOut = (u) => { u = clamp01(u); const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const pulse = (t, a, b, fin, fout) => smooth(seg(t, a, a + fin)) * (1 - smooth(seg(t, b - fout, b)));

function circle(ctx, x, y, r, fill, stroke, lw) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 8; ctx.stroke(); }
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function fs(ctx, fill, stroke, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
function capsuleLimb(ctx, x1, y1, x2, y2, w, fill, ink) {
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = ink || INK; ctx.lineWidth = w + 14; ctx.stroke();
  ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
}
function bezLimb(ctx, x1, y1, cx, cy, x2, y2, w, fill, ink) {
  ctx.lineCap = 'round';
  const draw = () => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke(); };
  ctx.strokeStyle = ink || INK; ctx.lineWidth = w + 14; draw();
  ctx.strokeStyle = fill; ctx.lineWidth = w; draw();
}

// deterministic blink
function blinkAt(t, seed) {
  const period = 3.1 + (seed * 0.37 % 1) * 1.3;
  const ph = ((t + seed * 1.91) % period + period) % period;
  if (ph < 0.14) return Math.sin(ph / 0.14 * Math.PI);
  return 0;
}

// ---------------- face ----------------
// expr: neutral, smile, happy, sad, worried, scared, surprised, crying, cryclosed, angry, cold, tender, tired
function drawFace(ctx, cx, cy, R, expr, o) {
  o = o || {};
  const ink = INK;
  const es = R * 0.36, ey = cy - R * 0.03, my = cy + R * 0.40;
  const lw = Math.max(6, R * 0.075);
  const blink = o.blink && !['happy', 'cryclosed', 'cry', 'crying', 'closed'].includes(expr);
  const dark = '#1d1620';
  const dot = (x, y, r) => { circle(ctx, x, y, r, dark); circle(ctx, x - r * 0.3, y - r * 0.32, r * 0.3, '#ffffff'); };
  const arcEye = (x, y, rr2, up) => {
    ctx.beginPath();
    if (up) ctx.arc(x, y + rr2 * 0.45, rr2, Math.PI * 1.12, Math.PI * 1.88);
    else ctx.arc(x, y - rr2 * 0.18, rr2, Math.PI * 0.12, Math.PI * 0.88);
    ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  };
  const brow = (side, innerY, outerY, th) => {
    ctx.beginPath();
    ctx.moveTo(side * (es + R * 0.19), cy + outerY);
    ctx.lineTo(side * (es - R * 0.17), cy + innerY);
    ctx.strokeStyle = ink; ctx.lineWidth = th || lw * 0.95; ctx.lineCap = 'round'; ctx.stroke();
  };
  const smile = (w, d, y) => { ctx.beginPath(); ctx.moveTo(-w, y || my); ctx.quadraticCurveTo(0, (y || my) + d * 2, w, y || my); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); };
  const frown = (w, d, y) => { ctx.beginPath(); ctx.moveTo(-w, (y || my) + d); ctx.quadraticCurveTo(0, (y || my) - d, w, (y || my) + d); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); };
  const openO = (w, h) => { ctx.beginPath(); ctx.ellipse(0, my + h * 0.2, w, h, 0, 0, TAU); fs(ctx, '#5a2a30', ink, lw * 0.8); };
  const chevron = () => { ctx.beginPath(); ctx.moveTo(-R * 0.17, my + R * 0.03); ctx.lineTo(-R * 0.07, my - R * 0.04); ctx.lineTo(0, my + R * 0.03); ctx.lineTo(R * 0.07, my - R * 0.04); ctx.lineTo(R * 0.17, my + R * 0.03); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
  const tear = (x, y, s2) => {
    ctx.beginPath(); ctx.moveTo(x, y - s2 * 1.2);
    ctx.bezierCurveTo(x + s2, y - s2 * 0.1, x + s2 * 0.95, y + s2 * 0.8, x, y + s2 * 0.9);
    ctx.bezierCurveTo(x - s2 * 0.95, y + s2 * 0.8, x - s2, y - s2 * 0.1, x, y - s2 * 1.2);
    fs(ctx, '#8fd8ff', ink, Math.max(4, lw * 0.55));
  };
  const blush = () => {
    ctx.save(); ctx.fillStyle = 'rgba(255,140,150,0.38)';
    ctx.beginPath(); ctx.ellipse(-es - R * 0.20, cy + R * 0.26, R * 0.15, R * 0.085, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(es + R * 0.20, cy + R * 0.26, R * 0.15, R * 0.085, 0, 0, TAU); ctx.fill(); ctx.restore();
  };

  // talking override mouth only
  const talkOpen = (o.talk || 0) > 0.05;

  if (expr === 'happy') {
    arcEye(-es, ey, R * 0.125, true); arcEye(es, ey, R * 0.125, true);
    brow(-1, -R * 0.30, -R * 0.22, lw * 0.8); brow(1, -R * 0.30, -R * 0.22, lw * 0.8);
    if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else smile(R * 0.20, R * 0.16);
    blush(); if (o.tears) { tear(-es + R * 0.02, cy + R * 0.26, R * 0.10); }
    return;
  }
  if (expr === 'cryclosed' || expr === 'crying_closed') {
    arcEye(-es, ey, R * 0.13, false); arcEye(es, ey, R * 0.13, false);
    brow(-1, -R * 0.33, -R * 0.18); brow(1, -R * 0.33, -R * 0.18);
    tearStream(ctx, -es, ey, R, lw); tearStream(ctx, es, ey, R, lw);
    if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else openO(R * 0.17, R * 0.12);
    blush(); return;
  }
  if (expr === 'crying') {
    dot(-es, ey, R * 0.095); dot(es, ey, R * 0.095);
    brow(-1, -R * 0.33, -R * 0.17); brow(1, -R * 0.33, -R * 0.17);
    tear(-es - R * 0.06, cy + R * 0.30 + ((o.tearFall || 0) * R * 0.5), R * 0.125);
    tear(es + R * 0.06, cy + R * 0.30 + ((o.tearFall2 !== undefined ? o.tearFall2 : 0.2) * R * 0.5), R * 0.125);
    if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else frown(R * 0.18, R * 0.07);
    blush(); return;
  }
  if (blink) { arcEye(-es, ey, R * 0.11, false); arcEye(es, ey, R * 0.11, false); if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else { ctx.beginPath(); ctx.moveTo(-R * 0.12, my); ctx.lineTo(R * 0.12, my); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); } return; }

  switch (expr) {
    case 'smile': case 'tender':
      dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
      brow(-1, -R * 0.27, -R * 0.21, lw * 0.8); brow(1, -R * 0.27, -R * 0.21, lw * 0.8);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else smile(R * 0.16, R * 0.11);
      if (expr === 'tender' || o.teary) { tear(-es, cy + R * 0.28, R * 0.10); }
      blush(); break;
    case 'sad':
      dot(-es, ey, R * 0.09); dot(es, ey, R * 0.09);
      brow(-1, -R * 0.31, -R * 0.19); brow(1, -R * 0.31, -R * 0.19);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else frown(R * 0.15, R * 0.06);
      if (o.tears) tear(-es - R * 0.04, cy + R * 0.29, R * 0.10);
      break;
    case 'worried': case 'scared':
      dot(-es, ey, R * 0.09); dot(es, ey, R * 0.09);
      brow(-1, -R * 0.33, -R * 0.17); brow(1, -R * 0.33, -R * 0.17);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else { chevron(); }
      if (o.sweat > 0.05) { ctx.save(); ctx.globalAlpha = o.sweat; circle(ctx, es + R * 0.52, cy - R * 0.42 + R * 0.2 * ((o.sweatT || 0) % 1), R * 0.075, '#bfe6ff', ink, 4); ctx.restore(); }
      break;
    case 'surprised':
      for (const sx of [-1, 1]) { circle(ctx, sx * es, ey, R * 0.15, '#ffffff', ink, lw * 0.7); circle(ctx, sx * es, ey + R * 0.02, R * 0.06, dark); }
      ctx.beginPath(); ctx.arc(-es, cy - R * 0.34, R * 0.14, Math.PI * 1.2, Math.PI * 1.8); ctx.strokeStyle = ink; ctx.lineWidth = lw * 0.85; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(es, cy - R * 0.34, R * 0.14, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else openO(R * 0.085, R * 0.10);
      break;
    case 'angry':
      dot(-es, ey, R * 0.088); dot(es, ey, R * 0.088);
      brow(-1, -R * 0.11, -R * 0.30, lw * 1.05); brow(1, -R * 0.11, -R * 0.30, lw * 1.05);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else frown(R * 0.19, R * 0.09);
      blush(); break;
    case 'cold':
      ctx.beginPath(); ctx.moveTo(-es - R * 0.13, ey); ctx.lineTo(-es + R * 0.13, ey); ctx.moveTo(es - R * 0.13, ey); ctx.lineTo(es + R * 0.13, ey); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
      circle(ctx, -es, ey + R * 0.005, R * 0.06, dark); circle(ctx, es, ey + R * 0.005, R * 0.06, dark);
      brow(-1, -R * 0.20, -R * 0.24, lw * 0.85); brow(1, -R * 0.20, -R * 0.24, lw * 0.85);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else { ctx.beginPath(); ctx.moveTo(-R * 0.14, my + R * 0.05); ctx.lineTo(R * 0.14, my + R * 0.05); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); }
      break;
    case 'tired':
      ctx.beginPath(); ctx.arc(-es, ey + R * 0.06, R * 0.11, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(es, ey + R * 0.06, R * 0.11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      brow(-1, -R * 0.23, -R * 0.22, lw * 0.8); brow(1, -R * 0.23, -R * 0.22, lw * 0.8);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else smile(R * 0.10, R * 0.05);
      break;
    default: // neutral
      dot(-es, ey, R * 0.085); dot(es, ey, R * 0.085);
      brow(-1, -R * 0.25, -R * 0.22, lw * 0.8); brow(1, -R * 0.25, -R * 0.22, lw * 0.8);
      if (talkOpen) talkMouth(ctx, R, my, o.talk, lw); else smile(R * 0.13, R * 0.08);
  }
}
function talkMouth(ctx, R, my, open, lw) {
  const h = R * (0.05 + 0.12 * open), w = R * (0.12 + 0.05 * open);
  ctx.beginPath(); ctx.ellipse(0, my + h * 0.15, w, h, 0, 0, TAU); fs(ctx, '#5a2a30', INK, lw * 0.85);
  ctx.beginPath(); ctx.ellipse(0, my + h * 0.55, w * 0.5, h * 0.34, 0, 0, TAU); ctx.fillStyle = '#e86a7a'; ctx.fill();
}
function tearStream(ctx, ex, ey, R, lw) {
  rr(ctx, ex - R * 0.075, ey + R * 0.02, R * 0.15, R * 0.55, R * 0.075); fs(ctx, '#8fd8ff', INK, Math.max(4, lw * 0.55));
}

// ---------------- characters ----------------
// o: {x,y,s,face,flip,talk,blink,tears,tearFall,tilt,bob,rot,prop}
function drawEli(ctx, t, o) {
  const s = o.s || 1;
  ctx.save();
  ctx.translate(o.x, o.y + (o.bob || 0));
  ctx.scale(s * (o.flip ? -1 : 1), s);
  if (o.rot) ctx.rotate(o.rot);
  // legs (dark pants)
  for (const sx of [-46, 46]) {
    rr(ctx, sx - 30, -200, 60, 178, 22); fs(ctx, '#22283a', INK, 9);
  }
  // shoes
  for (const sx of [-50, 50]) {
    ctx.beginPath(); ctx.ellipse(sx, -16, 46, 24, 0, 0, TAU); fs(ctx, '#f5f6fb', INK, 9);
    ctx.beginPath(); ctx.moveTo(sx - 18, -8); ctx.quadraticCurveTo(sx, -2, sx + 18, -8); ctx.strokeStyle = '#2b4b8f'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  }
  // torso: navy jacket over white tee
  rr(ctx, -102, -462, 204, 292, 44); fs(ctx, '#1e4a8a', INK, 10);
  rr(ctx, -36, -452, 72, 270, 14); fs(ctx, '#f7f7fb', null);
  ctx.beginPath(); ctx.moveTo(0, -455); ctx.lineTo(0, -185); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
  // collar
  ctx.beginPath(); ctx.moveTo(-40, -445); ctx.lineTo(0, -405); ctx.lineTo(40, -445); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -445); ctx.lineTo(-14, -420); ctx.moveTo(40, -445); ctx.lineTo(14, -420); ctx.strokeStyle = '#f7f7fb'; ctx.lineWidth = 8; ctx.stroke();
  // arms
  const armA = o.armL !== undefined ? o.armL : 0.1, armB = o.armR !== undefined ? o.armR : 0.1;
  bezLimb(ctx, -98, -424, -136 - 40 * armA, -330, -118 - 60 * armA, -224, 40, '#1e4a8a', INK);
  bezLimb(ctx, 98, -424, 136 + 40 * armB, -330, 118 + 60 * armB, -224, 40, '#1e4a8a', INK);
  circle(ctx, -118 - 60 * armA, -220, 27, '#ffe6c2', INK, 8);
  circle(ctx, 118 + 60 * armB, -220, 27, '#ffe6c2', INK, 8);
  // prop in right hand
  if (o.hold === 'books') {
    ctx.save(); ctx.translate(118, -170); ctx.rotate(-0.12);
    rr(ctx, -62, -10, 124, 26, 8); fs(ctx, '#2e6fb8', INK, 8);
    rr(ctx, -58, -34, 112, 24, 8); fs(ctx, '#e8b23a', INK, 8);
    rr(ctx, -52, -56, 100, 22, 8); fs(ctx, '#d4553f', INK, 8);
    ctx.restore();
  }
  // neck + head
  rr(ctx, -26, -482, 52, 34, 12); fs(ctx, '#f2c79a', INK, 8);
  circle(ctx, 0, -582, 114, '#ffe6c2', INK, 10);
  // hair: messy black cap with tufts
  ctx.beginPath();
  ctx.moveTo(-114, -600);
  ctx.quadraticCurveTo(-122, -690, -44, -706);
  ctx.lineTo(-52, -742); ctx.lineTo(-8, -712);
  ctx.lineTo(14, -746); ctx.lineTo(38, -708);
  ctx.lineTo(78, -730); ctx.lineTo(70, -692);
  ctx.quadraticCurveTo(122, -672, 114, -598);
  ctx.quadraticCurveTo(64, -650, 20, -640);
  ctx.quadraticCurveTo(-40, -660, -114, -600);
  ctx.closePath(); fs(ctx, '#15141c', INK, 9);
  drawFace(ctx, 0, -578, 112, o.face || 'neutral', { talk: o.talk, blink: o.blink !== undefined ? o.blink : blinkAt(t, 0.3) > 0.5, tears: o.tears, tearFall: o.tearFall, tearFall2: o.tearFall2, sweat: o.sweat, sweatT: t });
  ctx.restore();
  if (o.rot || o.flip) { /* noop */ }
}

function drawMia(ctx, t, o) {
  const s = o.s || 1;
  ctx.save();
  ctx.translate(o.x, o.y + (o.bob || 0));
  ctx.scale(s * (o.flip ? -1 : 1), s);
  if (o.rot) ctx.rotate(o.rot);
  // thin black legs + white sneakers
  ctx.lineCap = 'round';
  for (const sx of [-34, 34]) { ctx.beginPath(); ctx.moveTo(sx, -170); ctx.lineTo(sx, -26); ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.stroke(); }
  for (const sx of [-38, 38]) {
    ctx.beginPath(); ctx.ellipse(sx, -14, 42, 22, 0, 0, TAU); fs(ctx, '#f8f8fc', INK, 9);
    ctx.beginPath(); ctx.moveTo(sx - 24, -22); ctx.lineTo(sx + 4, -8); ctx.lineTo(sx + 16, -20); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  }
  // blue pleated skirt
  ctx.beginPath(); ctx.moveTo(-92, -300); ctx.lineTo(92, -300); ctx.lineTo(116, -150); ctx.lineTo(-116, -150); ctx.closePath(); fs(ctx, '#2a55b8', INK, 10);
  for (const dx of [-58, -22, 16, 52]) { ctx.beginPath(); ctx.moveTo(dx * 0.86, -288); ctx.lineTo(dx * 1.08, -162); ctx.strokeStyle = 'rgba(14,26,70,0.55)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); }
  // white blouse + yellow cardigan
  rr(ctx, -86, -482, 172, 200, 36); fs(ctx, '#f8f8fc', INK, 10);
  // cardigan panels
  ctx.beginPath();
  ctx.moveTo(-86, -470); ctx.quadraticCurveTo(-110, -466, -106, -420); ctx.lineTo(-100, -282);
  ctx.lineTo(-34, -282); ctx.quadraticCurveTo(-26, -360, -30, -444); ctx.lineTo(-40, -478); ctx.quadraticCurveTo(-62, -486, -86, -470); ctx.closePath();
  fs(ctx, '#f2b11f', INK, 9);
  ctx.beginPath();
  ctx.moveTo(86, -470); ctx.quadraticCurveTo(110, -466, 106, -420); ctx.lineTo(100, -282);
  ctx.lineTo(34, -282); ctx.quadraticCurveTo(26, -360, 30, -444); ctx.lineTo(40, -478); ctx.quadraticCurveTo(62, -486, 86, -470); ctx.closePath();
  fs(ctx, '#f2b11f', INK, 9);
  // blouse collar + buttons
  ctx.beginPath(); ctx.moveTo(-26, -466); ctx.lineTo(0, -432); ctx.lineTo(26, -466); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.stroke();
  circle(ctx, -22, -372, 6, '#8a5a10'); circle(ctx, 22, -372, 6, '#8a5a10'); circle(ctx, -22, -330, 6, '#8a5a10'); circle(ctx, 22, -330, 6, '#8a5a10');
  // arms (yellow sleeves)
  const armA = o.armL !== undefined ? o.armL : 0.1, armB = o.armR !== undefined ? o.armR : 0.1;
  bezLimb(ctx, -94, -444, -130 - 38 * armA, -350, -112 - 56 * armA, -250, 38, '#f2b11f', INK);
  bezLimb(ctx, 94, -444, 130 + 38 * armB, -350, 112 + 56 * armB, -250, 38, '#f2b11f', INK);
  circle(ctx, -112 - 56 * armA, -246, 25, '#ffe6c2', INK, 8);
  circle(ctx, 112 + 56 * armB, -246, 25, '#ffe6c2', INK, 8);
  if (o.hold === 'bottle') { drawPillBottle(ctx, 112 + 56 * armB, -262, 0.9, 0.15); }
  if (o.hold === 'paper') { drawPaper7(ctx, 0, -330, 0.9, 0.03, 0); }
  if (o.painHeld) { ctx.save(); ctx.restore(); }
  // hair back (bob) behind head
  ctx.beginPath();
  ctx.moveTo(-118, -640);
  ctx.quadraticCurveTo(-150, -520, -112, -466);
  ctx.lineTo(-84, -500); ctx.lineTo(84, -500); ctx.lineTo(112, -466);
  ctx.quadraticCurveTo(150, -520, 118, -640);
  ctx.closePath(); fs(ctx, '#15141c', INK, 9);
  // head
  circle(ctx, 0, -596, 108, '#ffe6c2', INK, 10);
  // hair front: bangs
  ctx.beginPath();
  ctx.moveTo(-108, -604);
  ctx.quadraticCurveTo(-112, -688, -26, -704);
  ctx.quadraticCurveTo(68, -712, 108, -618);
  ctx.quadraticCurveTo(60, -668, 10, -652);
  ctx.quadraticCurveTo(20, -628, 20, -616);
  ctx.quadraticCurveTo(-16, -650, -34, -650);
  ctx.quadraticCurveTo(-64, -648, -108, -604);
  ctx.closePath(); fs(ctx, '#15141c', INK, 9);
  // red ribbon on left
  ctx.save(); ctx.translate(-88, -668); ctx.rotate(-0.5);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-38, -22); ctx.lineTo(-34, 16); ctx.closePath(); fs(ctx, '#d8323c', INK, 7);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(36, -24); ctx.lineTo(38, 14); ctx.closePath(); fs(ctx, '#d8323c', INK, 7);
  circle(ctx, 0, 0, 10, '#e84a52', INK, 6);
  ctx.restore();
  drawFace(ctx, 0, -592, 108, o.face || 'neutral', { talk: o.talk, blink: o.blink !== undefined ? o.blink : blinkAt(t, 0.62) > 0.5, tears: o.tears, tearFall: o.tearFall, tearFall2: o.tearFall2, sweat: o.sweat, sweatT: t });
  ctx.restore();
}

function drawBea(ctx, t, o) {
  const s = o.s || 1;
  ctx.save();
  ctx.translate(o.x, o.y + (o.bob || 0));
  ctx.scale(s * (o.flip ? -1 : 1), s);
  if (o.rot) ctx.rotate(o.rot);
  // dark pants + teal sneakers
  for (const sx of [-44, 44]) { rr(ctx, sx - 28, -206, 56, 184, 22); fs(ctx, '#23262f', INK, 9); }
  for (const sx of [-48, 48]) { ctx.beginPath(); ctx.ellipse(sx, -15, 44, 23, 0, 0, TAU); fs(ctx, '#1fb3b0', INK, 9); ctx.beginPath(); ctx.moveTo(sx - 20, -6); ctx.lineTo(sx + 20, -6); ctx.strokeStyle = '#f7f8fc'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); }
  // ponytail behind (on right)
  ctx.beginPath();
  ctx.moveTo(64, -690);
  ctx.quadraticCurveTo(190, -700, 176, -560);
  ctx.quadraticCurveTo(166, -470, 118, -462);
  ctx.quadraticCurveTo(150, -540, 92, -612);
  ctx.closePath(); fs(ctx, '#15141c', INK, 9);
  // torso teal windbreaker + white tee
  rr(ctx, -98, -474, 196, 290, 42); fs(ctx, '#1fb3b0', INK, 10);
  rr(ctx, -32, -466, 64, 268, 12); fs(ctx, '#f7f7fb', null);
  ctx.beginPath(); ctx.moveTo(0, -468); ctx.lineTo(0, -196); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -458); ctx.lineTo(0, -420); ctx.lineTo(40, -458); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.stroke();
  // arms
  const armA = o.armL !== undefined ? o.armL : 0.1, armB = o.armR !== undefined ? o.armR : 0.1;
  bezLimb(ctx, -94, -436, -130 - 36 * armA, -344, -112 - 56 * armA, -242, 38, '#1fb3b0', INK);
  bezLimb(ctx, 94, -436, 130 + 36 * armB, -344, 112 + 56 * armB, -242, 38, '#1fb3b0', INK);
  circle(ctx, -112 - 56 * armA, -238, 25, '#ffe6c2', INK, 8);
  circle(ctx, 112 + 56 * armB, -238, 25, '#ffe6c2', INK, 8);
  // head
  rr(ctx, -24, -496, 48, 32, 12); fs(ctx, '#f2c79a', INK, 8);
  circle(ctx, 0, -596, 108, '#ffe6c2', INK, 10);
  // hair cap + bun base
  ctx.beginPath();
  ctx.moveTo(-108, -610);
  ctx.quadraticCurveTo(-114, -700, -30, -714);
  ctx.quadraticCurveTo(60, -722, 110, -624);
  ctx.quadraticCurveTo(70, -664, 14, -656);
  ctx.quadraticCurveTo(-40, -652, -108, -610);
  ctx.closePath(); fs(ctx, '#15141c', INK, 9);
  // glasses
  for (const sx of [-40, 40]) {
    circle(ctx, sx, -576, 42, 'rgba(255,255,255,0.25)', INK, 9);
  }
  ctx.beginPath(); ctx.moveTo(-6, -580); ctx.lineTo(6, -580); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
  // face without eyes collision: pass normal face, glasses drawn over eyes
  drawFace(ctx, 0, -590, 108, o.face || 'neutral', { talk: o.talk, blink: o.blink !== undefined ? o.blink : blinkAt(t, 0.81) > 0.5, tears: o.tears, tearFall: o.tearFall, tearFall2: o.tearFall2 });
  for (const sx of [-40, 40]) { circle(ctx, sx, -576, 42, null, INK, 8); }
  ctx.restore();
}

function drawDoc(ctx, t, o) {
  const s = o.s || 1;
  ctx.save();
  ctx.translate(o.x, o.y + (o.bob || 0));
  ctx.scale(s * (o.flip ? -1 : 1), s);
  if (o.rot) ctx.rotate(o.rot);
  // legs tan slacks + brown shoes
  for (const sx of [-44, 44]) { rr(ctx, sx - 30, -230, 60, 208, 22); fs(ctx, '#3a4a5a', INK, 9); }
  for (const sx of [-48, 48]) { ctx.beginPath(); ctx.ellipse(sx, -16, 46, 24, 0, 0, TAU); fs(ctx, '#3a2a22', INK, 9); }
  // long white lab coat over teal scrubs
  rr(ctx, -104, -500, 208, 360, 40); fs(ctx, '#f6f8fc', INK, 10);
  rr(ctx, -40, -486, 80, 170, 14); fs(ctx, '#2a9d9a', null);
  ctx.beginPath(); ctx.moveTo(0, -486); ctx.lineTo(0, -150); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
  // lapels
  ctx.beginPath(); ctx.moveTo(-44, -492); ctx.lineTo(-8, -420); ctx.lineTo(-42, -392); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -492); ctx.lineTo(8, -420); ctx.lineTo(42, -392); ctx.stroke();
  // stethoscope
  ctx.beginPath(); ctx.moveTo(-34, -478); ctx.quadraticCurveTo(-60, -400, -18, -372); ctx.strokeStyle = '#2a3a5a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34, -478); ctx.quadraticCurveTo(60, -400, 18, -372); ctx.stroke();
  circle(ctx, 0, -360, 16, '#c9d2e0', INK, 7);
  // arms
  const armA = o.armL !== undefined ? o.armL : 0.1, armB = o.armR !== undefined ? o.armR : 0.1;
  bezLimb(ctx, -100, -456, -136 - 40 * armA, -356, -120 - 60 * armA, -246, 40, '#f6f8fc', INK);
  bezLimb(ctx, 100, -456, 136 + 40 * armB, -356, 120 + 60 * armB, -246, 40, '#f6f8fc', INK);
  circle(ctx, -120 - 60 * armA, -242, 27, '#d9a36c', INK, 8);
  circle(ctx, 120 + 60 * armB, -242, 27, '#d9a36c', INK, 8);
  // clipboard prop in left hand
  if (o.hold === 'chart') {
    ctx.save(); ctx.translate(-120 - 60 * armA, -270); ctx.rotate(0.1);
    rr(ctx, -44, -58, 88, 116, 10); fs(ctx, '#8a6438', INK, 8);
    rr(ctx, -34, -44, 68, 94, 6); fs(ctx, '#fbfbf4', INK, 5);
    for (const ly of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(-22, ly); ctx.lineTo(22, ly); ctx.strokeStyle = '#8a94a8'; ctx.lineWidth = 5; ctx.stroke(); }
    ctx.restore();
  }
  // neck + head
  rr(ctx, -24, -516, 48, 32, 12); fs(ctx, '#d9a36c', INK, 8);
  circle(ctx, 0, -622, 110, '#d9a36c', INK, 10);
  // hair: tidy short gray-black
  ctx.beginPath();
  ctx.moveTo(-108, -636);
  ctx.quadraticCurveTo(-112, -726, -20, -740);
  ctx.quadraticCurveTo(80, -744, 110, -650);
  ctx.quadraticCurveTo(66, -690, 10, -684);
  ctx.quadraticCurveTo(-50, -682, -108, -636);
  ctx.closePath(); fs(ctx, '#2a2c36', INK, 9);
  drawFace(ctx, 0, -618, 110, o.face || 'neutral', { talk: o.talk, blink: o.blink !== undefined ? o.blink : blinkAt(t, 0.47) > 0.5, tears: o.tears });
  ctx.restore();
}

// ---------------- props ----------------
function drawPaper7(ctx, x, y, s, rot, glow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s || 1, s || 1);
  rr(ctx, -96, -62, 192, 124, 10); fs(ctx, '#fbf3dc', INK, 7);
  for (let i = 0; i < 7; i++) {
    const hx = -72 + i * 24, hy = 0 + (i % 2 ? 14 : -12);
    ctx.beginPath();
    ctx.moveTo(hx, hy + 9);
    ctx.bezierCurveTo(hx - 14, hy - 2, hx - 8, hy - 13, hx, hy - 5);
    ctx.bezierCurveTo(hx + 8, hy - 13, hx + 14, hy - 2, hx, hy + 9);
    ctx.closePath(); fs(ctx, '#d8323c', INK, 4);
  }
  if (glow > 0.02) { ctx.save(); ctx.globalAlpha = glow * 0.5; ctx.beginPath(); ctx.ellipse(0, 0, 120, 80, 0, 0, TAU); ctx.fillStyle = '#fff0b0'; ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function drawHeart(ctx, x, y, s, color, rot, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.beginPath(); ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-22, -4, -14, -22, 0, -8);
  ctx.bezierCurveTo(14, -22, 22, -4, 0, 14); ctx.closePath();
  fs(ctx, color || '#e33a4a', INK, 4);
  ctx.restore();
}
function drawPillBottle(ctx, x, y, s, rot, label) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s || 1, s || 1);
  rr(ctx, -30, -40, 60, 92, 12); fs(ctx, '#f4f1ea', INK, 7);
  rr(ctx, -34, -58, 68, 24, 8); fs(ctx, '#f08a2e', INK, 7);
  rr(ctx, -22, -12, 44, 40, 6); fs(ctx, '#ffffff', INK, 4);
  ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(12, -2); ctx.moveTo(-12, 10); ctx.lineTo(6, 10); ctx.strokeStyle = '#d8323c'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}
function drawPills(ctx, x, y, t, power) {
  ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < 12; i++) {
    const a = (i * 2.39996) % TAU, sp = (0.35 + ((i * 37) % 10) / 14) * 150 * (power || 1);
    const px = Math.cos(a) * sp, py = Math.sin(a) * sp * 0.42;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    rr(ctx, -13, -7, 26, 14, 7); fs(ctx, i % 3 === 0 ? '#ffd23f' : (i % 3 === 1 ? '#ffffff' : '#8fd8ff'), INK, 4);
    ctx.restore();
  }
  ctx.restore();
}
function drawPhone(ctx, x, y, s, rot, ring, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s || 1, s || 1);
  const wob = ring > 0.02 ? Math.sin(t * 55) * 5 * ring : 0; ctx.translate(wob, 0);
  rr(ctx, -28, -52, 56, 104, 12); fs(ctx, '#22263a', INK, 7);
  rr(ctx, -20, -42, 40, 78, 6); fs(ctx, ring > 0.02 ? '#bfe6ff' : '#39415c', null);
  if (ring > 0.02) {
    ctx.save(); ctx.globalAlpha = ring; ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(-24, -52, 16 + i * 12, Math.PI * 0.85, Math.PI * 1.35); ctx.stroke(); ctx.beginPath(); ctx.arc(24, -52, 16 + i * 12, -Math.PI * 0.35, Math.PI * 0.15); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}
function drawCup(ctx, x, y, s, rot, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s || 1, s || 1);
  ctx.beginPath(); ctx.moveTo(-26, -64); ctx.lineTo(26, -64); ctx.lineTo(20, 22); ctx.lineTo(-20, 22); ctx.closePath(); fs(ctx, color || '#f6b6d0', INK, 7);
  rr(ctx, -30, -76, 60, 16, 6); fs(ctx, '#ffffff', INK, 6);
  ctx.beginPath(); ctx.moveTo(4, -74); ctx.lineTo(12, -112); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  for (let i = 0; i < 3; i++) circle(ctx, -10 + i * 10, 0, 4, '#5a3a2a');
  ctx.restore();
}
function drawFlag(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s || 1, s || 1);
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, -120); ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  const w = Math.sin(t * 6) * 10;
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.quadraticCurveTo(52, -130 + w, 108, -104 + w * 0.6); ctx.quadraticCurveTo(56, -84 - w, 0, -68); ctx.closePath(); fs(ctx, '#ffd23f', INK, 7);
  ctx.restore();
}
function drawPlane(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s || 1, s || 1);
  ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(-26, -22); ctx.lineTo(-10, 0); ctx.lineTo(-26, 22); ctx.closePath(); fs(ctx, '#f5f7fb', INK, 6);
  ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, -34); ctx.lineTo(18, -32); ctx.lineTo(8, -6); ctx.closePath(); fs(ctx, '#cfe0f5', INK, 5);
  ctx.restore();
}
function drawBubble(ctx, cx, cy, r, grow, contentFn, tail) {
  const g = clamp01(grow); if (g <= 0.01) return;
  const k = backOut(g);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.globalAlpha = clamp01(g * 3);
  if (tail) { for (let i = 0; i < 3; i++) { const rr2 = 26 - i * 7; circle(ctx, (tail[0] - cx) * (0.7 + i * 0.14), (tail[1] - cy) * (0.7 + i * 0.14), rr2, '#fbfcff', INK, 8); } }
  // cloud bubble
  ctx.fillStyle = '#fbfcff'; ctx.strokeStyle = INK; ctx.lineWidth = 12;
  const blobs = [[0, 0, r * 0.82]]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3; blobs.push([Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.60, r * 0.36]); }
  for (const [dx, dy, rr2] of blobs) { circle(ctx, dx, dy, rr2 + 6, INK); }
  for (const [dx, dy, rr2] of blobs) { circle(ctx, dx, dy, rr2, '#fbfcff'); }
  ctx.save(); circle(ctx, 0, 0, r * 0.76, null); ctx.clip(); contentFn(ctx, r); ctx.restore();
  ctx.restore();
}
function drawRain(ctx, t, alpha, heavy) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round';
  const hash = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? (heavy ? 110 : 60) : (heavy ? 70 : 36);
    const speed = layer === 0 ? 1900 : 2700, len = layer === 0 ? 58 : 96;
    ctx.strokeStyle = layer === 0 ? `rgba(205,228,255,${(0.30 * alpha).toFixed(3)})` : `rgba(235,243,255,${(0.24 * alpha).toFixed(3)})`;
    ctx.lineWidth = layer === 0 ? 3.2 : 4.8;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = hash(i, layer + 1) * 1180 - 60;
      const sp = 0.8 + 0.4 * hash(i, layer + 7);
      const y0 = ((t * speed * sp + hash(i, layer + 3) * 2280) % 2280) - 180;
      ctx.moveTo(x0, y0); ctx.lineTo(x0 - len * 0.26, y0 + len);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function drawPetals(ctx, t, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const seed = ((i * 7919) % 1000) / 1000;
    const x = ((seed * 1200 + t * (34 + seed * 30) + Math.sin(t * 1.3 + i) * 40) % 1180) - 50;
    const y = ((seed * 1900 + t * (70 + seed * 40)) % 2000) - 40;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * (0.8 + seed) + i); ctx.globalAlpha = alpha * (0.5 + 0.4 * Math.sin(t + i));
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 7, 0, 0, TAU); fs(ctx, i % 2 ? '#ffb3c8' : '#ffd1dd', 'rgba(90,30,50,0.6)', 2.5);
    ctx.restore();
  }
  ctx.restore();
}
