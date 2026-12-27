// PITONG TAON Ep1 - scene timeline & rendering (pure function of t, deterministic)
'use strict';
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
window.ctx = ctx;

function camT(c) { ctx.setTransform(c.z, 0, 0, c.z, 540 - c.x * c.z, 960 - c.y * c.z); }
function camKeys(t, keys) {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], z: keys[0][3] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) {
      const e = easeInOut(seg(t, a[0], b[0]));
      return { x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], e), z: lerp(a[3], b[3], e) };
    }
  }
  const k = keys[keys.length - 1];
  return { x: k[1], y: k[2], z: k[3] };
}
function bg(name, c) {
  camT(c);
  const im = window.BG && window.BG[name];
  if (im) ctx.drawImage(im, 0, 0, 1080, 1920);
  else { ctx.fillStyle = '#1a2040'; ctx.fillRect(0, 0, 1080, 1920); }
}
function nW(s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ''); }
function wTime(p, word, occ) {
  occ = occ || 0; const target = nW(word); let n = 0;
  for (const w of p.words) { if (nW(w.w) === target) { if (n === occ) return w.t0; n++; } }
  return p.start;
}
function wEnd(p, word, occ) {
  occ = occ || 0; const target = nW(word); let n = 0;
  for (const w of p.words) { if (nW(w.w) === target) { if (n === occ) return w.t1; n++; } }
  return p.end;
}
function actorTalk(p, sp, t) {
  for (const q of p.quotes) {
    if (q.speaker === sp && t >= q.a - 0.03 && t <= q.b + 0.06) {
      const ph = Math.abs(Math.sin((t - q.a) * Math.PI * 4.4));
      const env = Math.min(1, (t - q.a) / 0.12, (q.b + 0.06 - t) / 0.12);
      return clamp01((0.3 + 0.7 * ph) * env);
    }
  }
  return 0;
}
function quoteNow(p, sp, t) { for (const q of p.quotes) if (q.speaker === sp && t >= q.a - 0.05 && t <= q.b + 0.05) return q; return null; }
function lastQuoteEnd(p, sp, t) { let r = -1; for (const q of p.quotes) if (q.speaker === sp && q.b < t) r = Math.max(r, q.b); return r; }

// ---------------- overlays (screen space) ----------------
function drawCaptions(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const c of EP.captions) {
    if (t >= c.t0 && t < c.t1) {
      const pop = 1 + 0.05 * (1 - easeOut(clamp01((t - c.t0) / 0.12)));
      ctx.save();
      ctx.font = '74px "Arial Black", "Arial Bold", Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let lines = [c.text];
      if (ctx.measureText(c.text).width > 920) {
        const ws = c.text.split(' '); let best = null;
        for (let k = 1; k < ws.length; k++) {
          const a = ws.slice(0, k).join(' '), b = ws.slice(k).join(' ');
          const d = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width);
          if (!best || d < best.d) best = { a, b, d };
        }
        if (best) lines = [best.a, best.b];
      }
      const y0 = lines.length > 1 ? 1572 : 1624;
      ctx.translate(540, lines.length > 1 ? 1624 : 1624);
      ctx.scale(pop, pop);
      ctx.lineJoin = 'round'; ctx.miterLimit = 2;
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < lines.length; i++) {
          const yy = (i - (lines.length - 1) / 2) * 84;
          if (pass === 0) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(lines[i], 4, yy + 7); }
          else if (pass === 1) { ctx.strokeStyle = '#000000'; ctx.lineWidth = 20; ctx.strokeText(lines[i], 0, yy); ctx.lineWidth = 18; ctx.strokeText(lines[i], 0, yy); }
          else { ctx.fillStyle = '#ffffff'; ctx.fillText(lines[i], 0, yy); }
        }
      }
      ctx.restore();
      return;
    }
  }
}
function titleText(txt, x, y, size, o) {
  o = o || {};
  ctx.save();
  ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
  ctx.font = `${o.weight || ''} ${size}px "Arial Black", "Arial Bold", Impact, sans-serif`;
  let sc = o.scale || 1;
  if (o.maxW) { const wNow = ctx.measureText(txt).width + (o.lw || 16) * 2; if (wNow > o.maxW) sc *= o.maxW / wNow; }
  if (sc !== 1) ctx.scale(sc, sc);
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if (o.shadow) { ctx.fillStyle = o.shadow; ctx.strokeStyle = o.shadow; ctx.lineWidth = o.lw || 16; ctx.strokeText(txt, 0, (o.shY === undefined ? 9 : o.shY)); ctx.fillText(txt, 0, (o.shY === undefined ? 9 : o.shY)); }
  ctx.strokeStyle = o.stroke || '#000'; ctx.lineWidth = (o.lw || 16) * 2; ctx.strokeText(txt, 0, 0);
  ctx.fillStyle = o.fill || '#fff'; ctx.fillText(txt, 0, 0);
  ctx.restore();
}
function vignette(alpha) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (alpha <= 0.01) return;
  const g = ctx.createRadialGradient(540, 900, 380, 540, 960, 1250);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(4,6,18,${alpha})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
}
function scrim(a) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 1300, 0, 1920);
  g.addColorStop(0, 'rgba(4,6,16,0)'); g.addColorStop(0.5, `rgba(4,6,16,${0.38 * a})`); g.addColorStop(1, `rgba(4,6,16,${0.62 * a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 1250, 1080, 670);
}
function topGrad(a) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, `rgba(4,6,18,${0.5 * a})`); g.addColorStop(1, 'rgba(4,6,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 420);
}
function floatHearts(t, t0, n, x0, y0, spread, color) {
  for (let i = 0; i < n; i++) {
    const st = t0 + i * 0.28;
    const age = t - st;
    if (age < 0 || age > 2.8) continue;
    const u = age / 2.8;
    const hx = x0 + (i - (n - 1) / 2) * spread + Math.sin(age * 2.2 + i) * 26;
    const hy = y0 - u * 300;
    drawHeart(ctx, hx, hy, 0.8 + 0.5 * Math.sin(Math.PI * u), color || '#ff5a76', Math.sin(age * 2 + i) * 0.25, Math.sin(Math.PI * u) * 0.95);
  }
}

// ---------------- title intro ----------------
function drawIntro(t) {
  const c = { x: 540, y: lerp(960, 985, t / EP.intro), z: lerp(1.0, 1.08, t / EP.intro) };
  bg('ep1_01_campus_gate_golden', c);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(8,10,24,${0.34 + 0.2 * seg(t, EP.intro - 0.5, EP.intro)})`; ctx.fillRect(0, 0, 1080, 1920);
  const a = smooth(seg(t, 0.15, 0.65)) * (1 - smooth(seg(t, EP.intro - 0.45, EP.intro - 0.05)));
  const sc = 0.86 + 0.14 * backOut(clamp01((t - 0.1) / 0.6));
  ctx.save(); ctx.globalAlpha = a;
  titleText('PITONG TAON', 540, 760, 150, { scale: sc, maxW: 920, fill: '#ffd84a', stroke: '#161320', lw: 22, shadow: 'rgba(0,0,0,0.55)', shY: 14 });
  titleText('EPISODE 1', 540, 940, 66, { maxW: 720, fill: '#ffffff', stroke: '#161320', lw: 12, shadow: 'rgba(0,0,0,0.5)', shY: 8 });
  ctx.restore();
}

// ---------------- paragraphs ----------------
const PARAS = [];
// P1 gate: meet Mia
PARAS[0] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 960, 1.0], [p.end, 540, 992, 1.10]]);
  bg('ep1_01_campus_gate_golden', c);
  const ein = easeOut(seg(t, p.start, p.start + 3.4)), min = easeOut(seg(t, p.start + 1.0, p.start + 4.4));
  const xe = lerp(-150, 330, ein), xm = lerp(1230, 760, min);
  const heartT = wTime(p, 'puso');
  drawEli(ctx, t, { x: xe, y: 1775 + 3 * Math.sin(t * 1.8), s: 1.05, face: t < wTime(p, 'napansin') ? 'neutral' : 'smile', blink: blinkAt(t, 0.3) > 0.5 });
  drawMia(ctx, t, { x: xm, y: 1775 + 3 * Math.sin(t * 1.8 + 1), s: 1.0, face: 'smile', blink: blinkAt(t, 0.62) > 0.5 });
  if (heartT > 0 && t > heartT) floatHearts(t, heartT, 5, 545, 1050, 90, '#ff6a84');
  scrim(0.8); vignette(0.28);
};
// P2 corridor: walks her to class
PARAS[1] = function (t, p) {
  const c = camKeys(t, [[p.start, 495, 990, 1.06], [p.start + 14, 560, 975, 1.11], [p.end, 590, 965, 1.07]]);
  bg('ep1_02_campus_corridor_day', c);
  const bob = Math.abs(Math.sin(t * 4.6)) * 7;
  const tE = actorTalk(p, 'Eli', t), tM = actorTalk(p, 'Mia', t);
  drawEli(ctx, t, { x: 372, y: 1772 - bob, s: 1.04, face: quoteNow(p, 'Mia', t) ? 'smile' : (tE > 0.05 ? 'happy' : 'smile'), talk: tE, hold: 'books', blink: blinkAt(t, 0.3) > 0.5, armR: 0.25 });
  drawMia(ctx, t, { x: 726, y: 1772 - bob * 0.85, s: 1.0, face: tM > 0.05 ? 'smile' : 'smile', talk: tM, blink: blinkAt(t, 0.62) > 0.5 });
  scrim(0.8); vignette(0.26);
};
// P3 library: she falls asleep on his shoulder
PARAS[2] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 965, 1.05], [p.end, 560, 985, 1.12]]);
  bg('ep1_03_library_afternoon', c);
  const sleepT = wTime(p, 'nakakatulog');
  const lean = easeInOut(seg(t, sleepT + 0.2, sleepT + 1.5));
  drawEli(ctx, t, { x: 356, y: 1772 + 3 * Math.sin(t * 1.7), s: 1.05, face: lean > 0.5 ? 'tender' : 'smile', blink: blinkAt(t, 0.3) > 0.5, headRot: -0.03 * lean });
  drawMia(ctx, t, { x: lerp(742, 590, lean), y: 1774, s: 1.0, rot: 0.16 * lean, face: lean > 0.6 ? 'happy' : 'smile', blink: false });
  if (lean > 0.7) {
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.45 + i * 0.33) % 1);
      ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * u) * 0.9; ctx.font = 'bold 54px Arial'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#4a5680'; ctx.lineWidth = 9; ctx.lineJoin = 'round';
      const zx = 840 + u * 90 + i * 20, zy = 1010 - u * 150;
      ctx.strokeText('z', zx, zy); ctx.fillText('z', zx, zy); ctx.restore();
    }
  }
  scrim(0.8); vignette(0.28);
};
// P4 milk tea day: the 7-year promise
PARAS[3] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 985, 1.06], [p.start + 24, 630, 995, 1.17], [p.end, 570, 990, 1.10]]);
  bg('ep1_04_milktea_shop_day', c);
  const tE = actorTalk(p, 'Eli', t), tM = actorTalk(p, 'Mia', t);
  const qM0 = quoteNow(p, 'Mia', t), qE1 = quoteNow(p, 'Eli', t);
  const tell = wTime(p, 'pitong', 0);
  const mFace = t >= tell ? 'sad' : 'worried';
  const eFace = t >= wTime(p, 'labing') ? 'tender' : (qE1 ? 'surprised' : 'smile');
  drawCup(ctx, 486, 1612, 1.05, -0.04, '#f6b6d0');
  drawCup(ctx, 606, 1618, 1.05, 0.05, '#bfe8c8');
  drawEli(ctx, t, { x: 330, y: 1774 + 3 * Math.sin(t * 1.8), s: 1.02, face: eFace, talk: tE, blink: blinkAt(t, 0.3) > 0.5 });
  drawMia(ctx, t, { x: 752, y: 1774 + 3 * Math.sin(t * 1.8 + 1), s: 1.0, face: mFace, talk: tM, blink: blinkAt(t, 0.62) > 0.5, headDx: -6 * (mFace === 'anxious') });
  scrim(0.8); vignette(0.26);
};
// P5 seven hearts desk (close-up prop plate; the 7 hearts on the paper are in the bg image)
PARAS[4] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 920, 1.05], [p.start + 7, 560, 990, 1.26], [p.end, 590, 1010, 1.33]]);
  bg('ep1_15_seven_hearts_desk', c);
  const tDraw = wTime(p, 'kumuha');
  // hearts pop one by one off the drawn hearts on the paper and float up (world coords)
  for (let i = 0; i < 7; i++) {
    const st = tDraw + 0.25 + i * 0.17;
    const age = t - st;
    if (age < 0 || age > 2.7) continue;
    const u = age / 2.7;
    const hx = lerp(342, 762, i / 6) + Math.sin(age * 2.4 + i) * 22;
    const hy = lerp(1228, 1146, i / 6) - easeOut(u) * 250 - 40 * Math.sin(Math.PI * u);
    const pop = backOut(clamp01(age / 0.3));
    drawHeart(ctx, hx, hy, 0.95 * pop * (1 + 0.1 * Math.sin(t * 3 + i)), i % 2 ? '#ff6a84' : '#e33a4a', Math.sin(age * 2 + i) * 0.2, Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.95);
  }
  const tQ = wTime(p, 'pitumpu');
  if (t > tQ - 0.3) floatHearts(t, tQ - 0.3, 7, 545, 1130, 80, '#ff5a76');
  const sp = pulse(t, wTime(p, 'pangako', 0), wTime(p, 'pangako', 0) + 1.4, 0.2, 0.5);
  if (sp > 0.03) { for (const [dx, dy, r] of [[380, 1140, 26], [760, 1080, 22], [560, 1250, 18]]) drawSparkle(ctx, dx, dy, r * sp, sp, '#fff2a0'); }
  scrim(0.6); vignette(0.25);
};
// need drawSparkle (small)
function drawSparkle(x, y, r, alpha, color) {
  if (alpha <= 0.02 || r <= 0.2) return;
  ctx.save(); ctx.globalAlpha = clamp01(alpha); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0); ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
  ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0); ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
  ctx.fillStyle = color || '#fff2a0'; ctx.fill(); ctx.restore();
}
// P6 bleachers golden: campus routine, cheering with a little flag
PARAS[5] = function (t, p) {
  const c = camKeys(t, [[p.start, 535, 975, 1.05], [p.start + 20, 560, 962, 1.10], [p.end, 540, 955, 1.06]]);
  bg('ep1_06_campus_bleachers_golden', c);
  const cheer = 8 * Math.abs(Math.sin(t * 4.2)) * (0.5 + 0.5 * pulse(t, p.start + 8, p.end - 2, 1.2, 1.2));
  drawEli(ctx, t, { x: 388, y: 1770 - cheer, s: 1.03, face: 'happy', blink: false, armL: -0.5, armR: 0.7 + 0.25 * Math.sin(t * 8) });
  drawMia(ctx, t, { x: 692, y: 1770 - cheer * 0.8, s: 1.0, face: 'happy', blink: false, armR: 1.15 + 0.2 * Math.sin(t * 8 + 1) });
  const ax = 692 + 118 + 60 * 1.15, ay = 1770 - cheer * 0.8 - 220;
  drawFlag(ctx, ax + 14, ay - 74, 1.0, t);
  for (let i = 0; i < 5; i++) {
    const u = ((t * 0.35 + i * 0.2) % 1);
    if (u < 0.25) drawSparkle(340 + (i * 97) % 420, 980 + (i * 71) % 300, 18 + 8 * Math.sin(i), Math.sin(Math.PI * u / 0.25) * 0.9, i % 2 ? '#ffe37a' : '#fff2b0');
  }
  scrim(0.8); vignette(0.25);
};
// P7 overpass dusk: dizzy, "vitamins ko lang"
PARAS[6] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 970, 1.04], [p.start + 9, 548, 1012, 1.15], [p.end, 556, 1010, 1.10]]);
  bg('ep1_07_overpass_dusk', c);
  const tE = actorTalk(p, 'Eli', t), tM = actorTalk(p, 'Mia', t);
  const qM = p.quotes[1];
  const dizzy = easeInOut(seg(t, p.start + 5.2, p.start + 6.8)) * (1 - 0.6 * seg(t, p.end - 6, p.end));
  const vit = wTime(p, 'vitamins');
  drawEli(ctx, t, { x: 372 + 26 * dizzy, y: 1774, s: 1.04, face: dizzy > 0.3 ? 'worried' : 'smile', talk: tE, blink: blinkAt(t, 0.3) > 0.5, armR: 0.1 + 0.85 * dizzy, armL: 0.1 });
  drawMia(ctx, t, { x: 700 - 14 * dizzy, y: 1774 + 6 * dizzy, s: 1.0, face: t >= vit - 0.2 ? 'worried' : (qM && t >= qM.a - 0.1 && t <= qM.b + 0.2 ? 'tired' : 'worried'), talk: tM, blink: blinkAt(t, 0.62) > 0.5, rot: -0.10 * dizzy, hold: t >= vit - 0.2 ? 'bottle' : null, sweat: dizzy > 0.25 ? 0.9 : 0, sweatT: t * 0.6, armR: 0.1 });
  if (dizzy > 0.3) { ctx.save(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = t * 4.5 + i * TAU / 3; ctx.beginPath(); ctx.arc(760, 1010, 88 + 6 * Math.sin(t * 6 + i), a, a + 0.7); ctx.stroke(); } ctx.restore(); }
  scrim(0.8); vignette(0.34);
};
// P8 Eli apartment night: night work, rejects job abroad, "Pitong taon nga... Hihintayin kita."
PARAS[7] = function (t, p) {
  const c = camKeys(t, [[p.start, 530, 975, 1.04], [p.end, 580, 992, 1.12]]);
  bg('ep1_08_eli_apartment_night', c);
  const tE = actorTalk(p, 'Eli', t);
  const tOffer = wTime(p, 'offer'), tRef = wTime(p, 'tinanggihan'), q0 = p.quotes[0];
  const b1 = seg(t, tOffer - 0.2, tOffer + 0.4) * (1 - seg(t, tRef + 0.25, tRef + 0.7));
  const b2 = seg(t, wTime(p, 'pitong', 0) - 0.25, wTime(p, 'pitong', 0) + 0.3);
  drawEli(ctx, t, { x: 610, y: 1772 + 3 * Math.sin(t * 1.7), s: 1.06, face: (q0 && t >= q0.a - 0.2) ? 'smile' : (t < tOffer ? 'tired' : (t < tRef ? 'worried' : 'tender')), talk: tE, blink: blinkAt(t, 0.3) > 0.5, armL: 0.1, armR: 0.1, headDx: b2 > 0.4 ? 6 : 0 });
  if (b1 > 0.02) drawBubble(ctx, 300, 760, 168, b1, (c2, r) => {
    drawPlane(c2, -20, 0, 1.7, 0.25);
    c2.beginPath(); c2.moveTo(0, 30); c2.lineTo(0, 62); c2.strokeStyle = '#d8323c'; c2.lineWidth = 10; c2.lineCap = 'round'; c2.stroke();
    drawHeart(c2, 0, 0, 2.6, '#d8323c', 0, 1);
    c2.beginPath(); c2.moveTo(-8, -16); c2.lineTo(8, 18); c2.strokeStyle = '#fbfcff'; c2.lineWidth = 8; c2.stroke();
  }, [380, 1080]);
  if (b2 > 0.02) drawBubble(ctx, 300, 750, 172, b2, (c2, r) => {
    for (let i = 0; i < 3; i++) drawHeart(c2, -62 + i * 62, (i === 1 ? -22 : 16), 3.6, i === 1 ? '#e33a4a' : '#ff7d92', i === 1 ? 0 : (i ? 0.2 : -0.2), 1);
  }, [430, 1100]);
  scrim(0.8); vignette(0.36);
};
// P9 Mia dorm night: alone, pills, "Sana... gumaling pa ako."
PARAS[8] = function (t, p) {
  const c = camKeys(t, [[p.start, 530, 990, 1.04], [p.end, 560, 1030, 1.16]]);
  bg('ep1_09_mia_dorm_night', c);
  const tM = actorTalk(p, 'Mia', t);
  const q0 = p.quotes[0];
  const pain = 0.5 + 0.5 * Math.sin(t * 1.9);
  drawMia(ctx, t, { x: 440, y: 1774 + 4 * pain, s: 1.04, face: (q0 && t >= q0.a - 0.15) ? (tM > 0.05 ? 'crying' : 'sad') : (pain > 0.7 ? 'worried' : 'sad'), talk: tM, tears: true, tearFall: (t * 0.55) % 1, tearFall2: (t * 0.55 + 0.4) % 1, blink: blinkAt(t, 0.62) > 0.5, hold: 'bottle', armL: 0.72, armR: 0.35, headDx: -6 });
  scrim(0.8); vignette(0.40);
};
// P10 clinic day: doctor + Mia
PARAS[9] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 965, 1.05], [p.end, 545, 975, 1.12]]);
  bg('ep1_10_clinic_room_day', c);
  const tD = actorTalk(p, 'Doc', t), tM = actorTalk(p, 'Mia', t);
  const q0 = p.quotes[0], q1 = p.quotes[1];
  drawDoc(ctx, t, { x: 340, y: 1774 + 2 * Math.sin(t * 1.6), s: 1.03, face: t >= q0.b ? 'sad' : 'tired', talk: tD, blink: blinkAt(t, 0.47) > 0.5, hold: 'chart', armL: 0.35, armR: 0.1 });
  drawMia(ctx, t, { x: 742, y: 1774 + 2 * Math.sin(t * 1.6 + 1), s: 1.0, face: q1 && t <= q1.b + 0.4 ? 'worried' : 'sad', talk: tM, blink: blinkAt(t, 0.62) > 0.5, tears: t >= q0.b + 0.2, tearFall: (t * 0.4) % 1, headDx: -6 });
  scrim(0.8); vignette(0.24);
};
// P11 hospital ER night: Eli sees Mia & Bea; she lies
PARAS[10] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 980, 1.05], [p.end, 540, 1005, 1.12]]);
  bg('ep1_11_hospital_er_night', c);
  const tE = actorTalk(p, 'Eli', t), tM = actorTalk(p, 'Mia', t);
  const q0 = p.quotes[0], q1 = p.quotes[1], q2 = p.quotes[2];
  const ein = easeOut(seg(t, p.start, p.start + 2.4));
  drawEli(ctx, t, { x: lerp(-120, 190, ein), y: 1772 + 2 * Math.sin(t * 1.8), s: 1.04, face: q2 && t >= q2.a ? 'sad' : (q0 && t >= q0.a - 0.2 ? 'worried' : 'neutral'), talk: tE, blink: blinkAt(t, 0.3) > 0.5, armR: q0 && t >= q0.a - 0.1 ? 0.75 : 0.1 });
  drawBea(ctx, t, { x: 848, y: 1776 + 2 * Math.sin(t * 1.7 + 1), s: 0.95, face: 'sad', blink: blinkAt(t, 0.81) > 0.5 });
  drawMia(ctx, t, { x: 588, y: 1774 + 2 * Math.sin(t * 1.7 + 2), s: 1.0, face: q1 && t <= q1.b + 0.25 ? 'tired' : (q2 && t >= q2.a ? 'sad' : 'worried'), talk: tM, blink: blinkAt(t, 0.62) > 0.5, armL: 0.25 });
  drawRain(ctx, t, 0.42, false);
  scrim(0.8); vignette(0.38);
};
// P12 hospital corridor night: Mia alone, thinking of Eli
PARAS[11] = function (t, p) {
  const c = camKeys(t, [[p.start, 510, 980, 1.04], [p.end, 556, 1005, 1.16]]);
  bg('ep1_12_hospital_corridor_night', c);
  const q0 = p.quotes[0];
  const tM = actorTalk(p, 'Mia', t);
  const b = seg(t, q0.a - 0.35, q0.a + 0.25);
  drawMia(ctx, t, { x: 540, y: 1772 + 3 * Math.sin(t * 1.9), s: 1.04, face: 'crying', talk: tM, tears: true, tearFall: (t * 0.6) % 1, tearFall2: (t * 0.6 + 0.45) % 1, blink: false, armL: 0.62, armR: 0.62, bob: 2 * Math.sin(t * 1.8) });
  if (b > 0.02) drawBubble(ctx, 770, 780, 176, b, (c2, r) => {
    // mini Eli icon
    circle(c2, 0, -8, 86, '#ffe6c2', INK, 10);
    c2.beginPath(); c2.moveTo(-84, -20); c2.quadraticCurveTo(-92, -98, -30, -108); c2.lineTo(-34, -136); c2.lineTo(-4, -112); c2.lineTo(12, -140); c2.lineTo(32, -108); c2.lineTo(62, -124); c2.lineTo(56, -94); c2.quadraticCurveTo(92, -76, 84, -20); c2.quadraticCurveTo(48, -62, 14, -56); c2.quadraticCurveTo(-32, -66, -84, -20); c2.closePath(); fs(c2, '#15141c', INK, 8);
    circle(c2, -30, -8, 8, '#1d1620'); circle(c2, 30, -8, 8, '#1d1620');
    c2.beginPath(); c2.moveTo(-20, 28); c2.quadraticCurveTo(0, 42, 20, 28); c2.strokeStyle = INK; c2.lineWidth = 8; c2.lineCap = 'round'; c2.stroke();
    drawHeart(c2, -84, 92, 2.4, '#e33a4a', -0.25, 1);
    drawHeart(c2, -30, 108, 1.6, '#ff7d92', 0.1, 1);
  }, [590, 1130]);
  scrim(0.8); vignette(0.42);
};
// P13 hospital garden dawn: "dito tayo ikakasal. Pangako?"
PARAS[12] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 962, 1.04], [p.end, 540, 988, 1.12]]);
  bg('ep1_16_hospital_garden_dawn', c);
  drawPetals(ctx, t, 0.85);
  const tE = actorTalk(p, 'Eli', t), tM = actorTalk(p, 'Mia', t);
  const q2 = p.quotes[2], q3 = p.quotes[3];
  const warm = seg(t, q2.a, q2.a + 0.8);
  const kiss = pulse(t, wTime(p, 'hinalikan') - 0.05, wTime(p, 'hinalikan') + 0.85, 0.3, 0.35);
  drawEli(ctx, t, { x: 352 + 150 * kiss, y: 1772 + 3 * Math.sin(t * 1.7), s: 1.04, face: kiss > 0.6 ? 'happy' : ((q3 && t <= q3.b + 0.5) || t >= q2.a ? 'tender' : 'smile'), talk: tE, blink: blinkAt(t, 0.3) > 0.5, armR: 0.35 + 0.25 * warm + 0.5 * kiss });
  if (kiss > 0.3) drawHeart(ctx, 560, 1105 - 30 * kiss, 1.5 + 0.5 * kiss, '#ff7d92', 0.1, Math.min(1, (kiss - 0.3) * 2));
  drawMia(ctx, t, { x: 706, y: 1772 + 3 * Math.sin(t * 1.7 + 1), s: 1.0, face: t >= q2.a ? (t <= q2.b + 0.2 ? 'smile' : 'tender') : 'smile', talk: tM, blink: blinkAt(t, 0.62) > 0.5, tears: t >= q2.a, tearFall: (t * 0.3) % 1, armL: 0.35 + 0.25 * warm });
  if (t > q2.a) floatHearts(t, q2.a + 0.2, 6, 545, 1180, 84, '#ff8fa6');
  const sp = pulse(t, q3.a, q3.b + 1.0, 0.2, 0.5);
  if (sp > 0.03) { drawSparkle(260, 1120, 26 * sp, sp, '#fff2a0'); drawSparkle(830, 1150, 22 * sp, sp, '#ffe37a'); drawSparkle(560, 950, 20 * sp, sp, '#ffffff'); }
  scrim(0.8); vignette(0.2);
};
// P14 Mia's bed, tears: hugs the 7-heart paper, "kailangan kitang pakawalan."
PARAS[13] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 985, 1.06], [p.end, 556, 995, 1.16]]);
  bg('ep1_17_mia_bed_tears', c);
  const tM = actorTalk(p, 'Mia', t);
  const q0 = p.quotes[0];
  const cryMove = 2.5 * Math.sin(t * 4.2) * (tM > 0.05 ? 1 : 0);
  drawMia(ctx, t, { x: 420 + cryMove, y: 1770 + 3 * Math.sin(t * 1.8), s: 1.02, face: (tM > 0.05 || (q0 && t >= q0.a)) ? 'crying' : 'cryclosed', talk: tM, tears: true, tearFall: (t * 0.65) % 1, tearFall2: (t * 0.65 + 0.4) % 1, blink: false, hold: 'paper', armL: 0.55, armR: 0.55 });
  scrim(0.8); vignette(0.40);
};
// P15 milk tea shop rainy night: the breakup
PARAS[14] = function (t, p) {
  const q = p.quotes; // q0 Mia basted, q1 Eli Ano, q2 Mia Ayoko na..., q3 Eli outburst, q4 Mia Oo
  const c = camKeys(t, [[p.start, 540, 992, 1.08], [q[2].a, 640, 1010, 1.18], [q[2].b, 650, 1012, 1.2], [q[3].a + 0.2, 470, 1008, 1.24], [q[3].b, 600, 1006, 1.16], [p.end, 640, 1014, 1.16]]);
  bg('ep1_05_milktea_shop_rainy_night', c);
  const tE = actorTalk(p, 'Eli', t), tM = actorTalk(p, 'Mia', t);
  let mFace = 'cold', eFace = 'neutral';
  if (t >= q[0].a - 0.1) { mFace = 'cold'; eFace = 'neutral'; }
  if (t >= q[1].a - 0.1) { eFace = 'surprised'; }
  if (t >= q[2].a - 0.1) { mFace = (t >= q[2].a + (q[2].b - q[2].a) * 0.72) ? 'sad' : 'cold'; eFace = 'worried'; }
  if (t >= q[3].a - 0.1) { eFace = 'angry'; mFace = 'sad'; }
  if (t >= q[3].b + 0.15) { eFace = 'sad'; }
  if (t >= q[4].a - 0.1) { mFace = 'crying'; eFace = 'sad'; }
  if (t >= q[4].b + 0.35) { eFace = 'angry'; }
  drawPaper7(ctx, 540, 1618, 0.82, 0.05, 0.5 + 0.2 * Math.sin(t * 2));
  const shakeE = (t >= q[3].a && t <= q[3].b) ? 2.5 * Math.sin(t * 24) : 0;
  drawEli(ctx, t, { x: 306 + shakeE, y: 1774 + 3 * Math.sin(t * 1.8), s: 1.04, face: eFace, talk: tE, blink: blinkAt(t, 0.3) > 0.5, armL: eFace === 'angry' ? 0.55 + 0.15 * Math.sin(t * 16) : 0.1, armR: eFace === 'angry' ? 0.55 - 0.15 * Math.sin(t * 16) : 0.1, tears: t >= q[4].b + 0.35, tearFall: (t * 0.4) % 1 });
  drawMia(ctx, t, { x: 760, y: 1774 + 3 * Math.sin(t * 1.8 + 1), s: 1.0, face: mFace, talk: tM, blink: blinkAt(t, 0.62) > 0.5, tears: t >= q[2].a + (q[2].b - q[2].a) * 0.72, tearFall: (t * 0.45) % 1, tearFall2: (t * 0.45 + 0.5) % 1, headDx: mFace === 'cold' ? -4 : 4 });
  drawRain(ctx, t, 0.72, true);
  scrim(0.8); vignette(0.38);
};
// P16 rainy street: Eli walks out in the rain
PARAS[15] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 982, 1.05], [p.end, 566, 1000, 1.13]]);
  bg('ep1_14_rainy_street_cafe_night', c);
  const tE = actorTalk(p, 'Eli', t);
  const q0 = p.quotes[0];
  const walk = easeInOut(seg(t, p.start, p.end));
  const x = lerp(250, 590, walk);
  const face = (q0 && t <= q0.b) ? 'angry' : 'crying';
  drawEli(ctx, t, { x: x, y: 1774 + 4 * Math.abs(Math.sin(t * 5.2)), s: 1.06, face: face, talk: tE, tears: true, tearFall: (t * 0.8) % 1, tearFall2: (t * 0.8 + 0.35) % 1, blink: false, rot: 0.05, headDx: 6, headRot: 0.06, armL: 0.05, armR: 0.05 });
  drawRain(ctx, t, 1.0, true);
  scrim(0.75); vignette(0.46);
};
// P17 university corridor night: CLIFFHANGER collapse
PARAS[16] = function (t, p) {
  const tFall = wTime(p, 'bumagsak');
  const tPills = wTime(p, 'kumalat');
  const tPhone = wTime(p, 'cellphone');
  const q0 = p.quotes[0];
  const fall = easeInOut(seg(t, tFall - 0.3, tFall + 0.95));
  const c = camKeys(t, [[p.start, 530, 1000, 1.04], [tFall, 530, 1020, 1.05], [tFall + 1.5, 540, 1100, 1.10], [p.end, 540, 1140, 1.14]]);
  const shake = (t >= tFall && t <= tFall + 0.9) ? 6 * Math.sin((t - tFall) * 38) * Math.exp(-(t - tFall) * 4) : 0;
  bg('ep1_13_university_corridor_night', { x: c.x, y: c.y + shake, z: c.z });
  // Mia: standing trembling at right -> collapses leftward onto the floor (bg has spilled pills on the floor)
  const standX = 884 - 26 * fall, standY = lerp(1742, 1660, fall);
  const rot = -1.38 * fall;
  const talk = actorTalk(p, 'Mia', t);
  const face = t < q0.a - 0.1 ? (t >= tFall - 0.3 ? 'crying' : 'worried') : (talk > 0.05 ? 'crying' : 'cryclosed');
  drawMia(ctx, t, { x: standX, y: standY, s: 1.06, rot: rot, face: face, talk: talk, tears: true, tearFall: (t * 0.6) % 1, tearFall2: (t * 0.6 + 0.4) % 1, blink: false, armL: lerp(0.15, 0.9, fall), armR: 0.55 + 0.2 * fall, bob: t < tFall ? 2 * Math.sin(t * 7) : 0 });
  // extra pills scatter from her hand & the phone rings above the caption zone
  if (t >= tPills - 0.2) drawPills(ctx, 770, 1612, t, clamp01((t - (tPills - 0.2)) / 0.7));
  if (t >= tPhone - 0.3) {
    const ring = pulse(t, tPhone - 0.3, p.end + 0.4, 0.15, 0.3);
    const px = 912, py = 1560;
    circle(ctx, px, py, 72 + 10 * Math.sin(t * 9), `rgba(255,225,120,${(0.28 * ring).toFixed(3)})`, null);
    circle(ctx, px, py, 108 + 8 * Math.sin(t * 9 + 1), `rgba(255,225,120,${(0.13 * ring).toFixed(3)})`, null);
    drawPhone(ctx, px, py, 1.3, 1.25, ring, t);
  }
  scrim(0.85); vignette(0.5);
};
// P18 rain window title: EP2 tease
PARAS[17] = function (t, p) {
  const c = camKeys(t, [[p.start, 540, 960, 1.0], [p.end, 540, 968, 1.09]]);
  bg('ep1_18_rain_window_title', c);
  drawRain(ctx, t, 0.8, true);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(6,8,22,0.42)'; ctx.fillRect(0, 0, 1080, 1920);
  const a1 = smooth(seg(t, p.start, p.start + 0.8));
  ctx.save(); ctx.globalAlpha = a1;
  titleText('PITONG TAON', 540, 300, 136, { maxW: 900, fill: '#ffd84a', stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
  titleText('EPISODE 1', 540, 440, 58, { maxW: 600, fill: '#ffffff', stroke: '#12101e', lw: 11 });
  ctx.restore();
  const tTease = wTime(p, 'episode', 0);
  const a2 = smooth(seg(t, tTease - 0.2, tTease + 0.5));
  if (a2 > 0.01) {
    ctx.save(); ctx.globalAlpha = a2;
    const sc = 0.9 + 0.1 * backOut(clamp01((t - (tTease - 0.2)) / 0.6));
    titleText('ABANGAN', 540, 1010, 66, { scale: sc, maxW: 700, fill: '#ffffff', stroke: '#12101e', lw: 12 });
    titleText('EPISODE 2', 540, 1165, 128, { scale: sc, maxW: 900, fill: '#ffd84a', stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
    titleText('ANG SEKRETO NIYA', 540, 1310, 88, { scale: sc, maxW: 920, fill: '#ffffff', stroke: '#12101e', lw: 14 });
    ctx.restore();
  }
  vignette(0.4);
  // fade out at very end
  const out = seg(t, EP.total - 1.1, EP.total - 0.05);
  if (out > 0) { ctx.fillStyle = `rgba(2,3,10,${(0.92 * out).toFixed(3)})`; ctx.fillRect(0, 0, 1080, 1920); }
};

// ---------------- main render ----------------
function renderAt(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1080, 1920);
  if (t < EP.intro) { drawIntro(t); return; }
  const paras = EP.paras;
  let pi = paras.length - 1;
  for (let i = 0; i < paras.length; i++) if (t >= paras[i].start) pi = i;
  const p = paras[pi];
  ctx.save();
  PARAS[pi](t, p);
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawCaptions(t);
}
window.setFrame = function (f, fps) {
  fps = fps || 30;
  renderAt(Math.max(0, Math.min(EP.frames - 1, Math.round(f))) / fps);
  return true;
};
window.TOTAL_FRAMES = EP.frames; window.FPS = 30; window.DURATION = EP.total;
