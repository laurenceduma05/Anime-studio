// Pitong Taon Ep1 v2 - shots: intro + P1..P6 (gate, corridor, library, teashop day, desk, bleachers)
import { SHOTS, W, We, Q, P, TD, talk, speaking } from '/engine/js/timing.js';
import { poseStand, poseWalk, poseSit, mixPose, blinkAt } from '/engine/js/rig.js';
import { clamp, clamp01, lerp, seg, smooth, easeInOut, easeOut, easeIn, backOut, pulse, hash } from '/engine/js/util.js';
import { floatHearts, drawHeart, sparkle, bubble, offerContent, heartsContent, miniEli, drawZzz, titleText, ringGlow } from '/engine/js/fx.js';
import { PROJECT } from '/engine/js/project.js';

function face(a, expr, pi, sp, t, seed, o = {}) {
  a.face(expr, sp ? talk(pi, sp, t) : 0, blinkAt(t, seed), !!o.tears, o.tf === undefined ? (t * 0.55 % 1) : o.tf);
}

// ===================== INTRO =====================
SHOTS.push({
  t0: 0, t1: 2.2, set: 'gate', name: 'intro',
  run(lt, t, u, dur, A) {
    A.key(lt, [[0, 1.6, 4.0, 8.6, 0.0, 3.2, -2.0, 44], [2.2, 1.2, 2.0, 6.0, 0.0, 1.5, -1.0, 39]]);
    A.fade(1 - smooth(seg(lt, 0, 0.45)));
    A.ov((g) => {
      const a = smooth(seg(lt, 0.1, 0.55)) * (1 - smooth(seg(lt, 1.75, 2.12)));
      const sc = 0.86 + 0.14 * backOut(clamp01((lt - 0.05) / 0.55));
      g.globalAlpha = a;
      titleText(g, String(PROJECT.series || '').toUpperCase(), 540, 780, 150, { scale: sc, maxW: 920, fill: PROJECT.titleFill || '#ffd84a', stroke: '#161320', lw: 22, shadow: 'rgba(0,0,0,0.55)', shY: 14 });
      titleText(g, 'EPISODE ' + (PROJECT.episode || 1), 540, 960, 66, { maxW: 720, fill: '#ffffff', stroke: '#161320', lw: 12, shadow: 'rgba(0,0,0,0.5)', shY: 8 });
    });
  }
});

// ===================== P1 GATE (2.20-27.44) =====================
{
  const p0 = P(0).start, p1 = P(0).end, pi = 0;
  SHOTS.push({
    t0: p0, t1: 8.2, set: 'gate', name: 'P1a walk in',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.55, 2.5, 7.2, 0.3, 1.9, -1.4, 42], [3.4, 0.15, 1.38, 5.5, 0.05, 1.05, 0.3, 38], [6.0, 0.08, 1.26, 5.0, -0.1, 1.0, 0.36, 37]]);
      const wx = lerp(-1.75, -0.3, easeOut(seg(lt, 0.25, 5.4))), wz = lerp(1.5, 0.38, easeOut(seg(lt, 0.25, 5.4)));
      const wa = 1 - smooth(seg(lt, 5.0, 5.9));
      const eli = A.show('eli', wx, 0, wz);
      eli.setPose(mixPose(poseStand(t, 0.3), poseWalk(t, { carry: true, speed: 1.4, bob: 9, legAmp: 0.28 }), wa));
      eli.setProp('R', { name: 'books', dy: 46, dx: 4, rot: 0.05 });
      face(eli, 'smile', pi, null, t, 0.3);
      A.fade(1 - smooth(seg(lt, 0, 0.35)));
    }
  });
  SHOTS.push({
    t0: 8.2, t1: 15.6, set: 'gate', name: 'P1b meet Mia',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.05, 1.32, 5.45, 0.12, 1.0, 0.5, 37.5], [7.4, -0.04, 1.27, 4.75, 0.1, 1.02, 0.5, 36]]);
      const eli = A.show('eli', -0.3, 0, 0.38);
      eli.setPose(poseStand(t, 0.3, { pose: { head: -0.05 * seg(t, W(pi, 'napansin') + 0.2, W(pi, 'napansin') + 0.8) } }));
      eli.setProp('R', { name: 'books', dy: 46, dx: 4, rot: 0.05 });
      const recognized = t >= W(pi, 'napansin') + 0.1;
      face(eli, recognized ? 'smile' : 'neutral', pi, null, t, 0.3);
      const wa = 1 - smooth(seg(lt, 3.3, 4.1));
      const mx = lerp(1.8, 0.52, easeOut(seg(lt, 0.35, 3.75)));
      const mia = A.show('mia', mx, 0, 0.62);
      mia.setPose(mixPose(poseStand(t, 1.1), poseWalk(t, { speed: 1.4, phase: 1.3, armAmp: 0.2, bob: 8 }), wa));
      mia.setProp('L', { name: 'bag', dy: -8, dx: 6, rot: 0.04 });
      face(mia, 'smile', pi, null, t, 0.62);
      const tNap = W(pi, 'napansin');
      if (t > tNap) { const pr = A.proj(-0.3, 1.72, 0.38); A.ov((g) => floatHearts(g, t, tNap + 0.15, 3, pr.x + 20, pr.y, 46, '#ff6a84', 1.9)); }
    }
  });
  SHOTS.push({
    t0: 15.6, t1: 21.5, set: 'gate', name: 'P1c Mia close',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.62, 1.44, 2.78, 0.52, 1.42, 0.62, 30], [5.9, 0.52, 1.45, 2.22, 0.52, 1.43, 0.62, 28]]);
      const mia = A.show('mia', 0.52, 0, 0.62);
      const tHome = W(pi, 'tahanan');
      const glow = smooth(seg(t, tHome - 0.5, tHome)) * (1 - smooth(seg(t, tHome + 1.6, tHome + 2.6)));
      mia.setPose(poseStand(t, 1.1, { pose: { head: 0.05 * Math.sin(t * 1.1) + 0.05 * glow, torso: 0.03 * Math.sin(t * 1.3), armL: [0.14, 0.6], armR: [0.14, 0.6] } }));
      mia.setProp('L', { name: 'bag', dy: -8, dx: 6, rot: 0.04 });
      face(mia, (glow > 0.35 || t > tHome + 0.5) ? 'happy' : 'smile', pi, null, t, 0.62);
      if (glow > 0.03) A.ov((g) => { const pr = A.proj(0.52, 1.72, 0.62); sparkle(g, pr.x - 130, pr.y - 40, 24 * glow, glow, '#fff2a0'); sparkle(g, pr.x + 150, pr.y + 30, 18 * glow, glow, '#ffe37a'); });
    }
  });
  SHOTS.push({
    t0: 21.5, t1: p1, set: 'gate', name: 'P1d Eli close',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.24, 1.44, 2.65, -0.3, 1.42, 0.38, 30], [5.94, -0.3, 1.44, 2.08, -0.3, 1.43, 0.38, 27.5]]);
      const eli = A.show('eli', -0.3, 0, 0.38);
      eli.setPose(poseStand(t, 0.3, { pose: { armL: [0.14, 0.6], armR: [0.14, 0.6], head: -0.03 * Math.sin(t * 1.0) } }));
      eli.setProp('R', { name: 'books', dy: 30, dx: 0, rot: 0.04 });
      const tSakit = W(pi, 'sakit');
      const sad = t >= tSakit - 1.4;
      face(eli, sad ? 'sad' : 'tender', pi, null, t, 0.3, { tears: sad && t > tSakit + 1.0 });
      const tP = W(pi, 'puso');
      if (t > tP && t < tP + 3.4) A.ov((g) => floatHearts(g, t, tP, 5, 540, 760, 92, '#ff5a76', 2.6));
      A.fade(smooth(seg(lt, dur - 0.5, dur - 0.06)) * 0.9);
    }
  });
}

// ===================== P2 CAMPUS CORRIDOR (27.44-52.94) =====================
{
  const pi = 1, p0 = P(1).start, p1 = P(1).end;
  const walkers = (A, pi, t, t0, o = {}) => {
    const az = 0.35 + 0.15 * (t - t0);
    const eli = A.show('eli', -0.36, 0, az);
    eli.setPose(poseWalk(t, { carry: true, speed: 1.36, bob: 9, legAmp: 0.28, head: o.eliHead || 0 }));
    eli.setProp('R', { name: 'books', dy: 46, dx: 4, rot: 0.05 });
    const mia = A.show('mia', 0.48, 0, az);
    const mp = poseWalk(t, { speed: 1.36, phase: 1.9, armAmp: 0.2, bob: 8, legAmp: 0.23, head: o.miaHead || 0 });
    if (o.miaGesture) { const g = o.miaGesture; mp.armL = [lerp(mp.armL[0], 0.5 + 0.18 * Math.sin(t * 9), g), lerp(mp.armL[1], 1.15, g)]; }
    mia.setPose(mp);
    mia.setProp('L', { name: 'bag', dy: -8, dx: 6, rot: 0.04 });
    return { az, eli, mia };
  };
  SHOTS.push({
    t0: p0, t1: 35.0, set: 'corridor', name: 'P2a walk wide',
    run(lt, t, u, dur, A) {
      const t0 = p0; const az = 0.35 + 0.36 * (t - p0);
      A.cam(0.06, 1.26, az + 4.55, 0.06, 1.02, az, 38);
      const w = walkers(A, pi, t, t0);
      face(w.eli, 'smile', pi, null, t, 0.3); face(w.mia, t > 31.6 ? 'happy' : 'smile', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.3)));
    }
  });
  SHOTS.push({
    t0: 35.0, t1: 41.8, set: 'corridor', name: 'P2b two mid',
    run(lt, t, u, dur, A) {
      const t0 = p0; const az = 0.35 + 0.36 * (t - p0);
      A.cam(0.06, 1.32, az + 3.15, 0.06, 1.16, az, 36);
      const q = speaking(pi, 'Mia', t);
      const w = walkers(A, pi, t, t0, { miaGesture: q ? 1 : 0, miaHead: q ? 0.08 : 0.02 });
      face(w.mia, q ? 'smile' : 'smile', pi, 'Mia', t, 0.62);
      face(w.eli, 'smile', pi, null, t, 0.3);
    }
  });
  SHOTS.push({
    t0: 41.8, t1: 46.6, set: 'corridor', name: 'P2c Eli close',
    run(lt, t, u, dur, A) {
      const t0 = p0; const az = 0.35 + 0.36 * (t - p0);
      A.cam(-0.36, 1.48, az + 2.25, -0.36, 1.45, az, 30.5);
      const w = walkers(A, pi, t, t0, { eliHead: 0.04 * Math.sin(t * 2.2) });
      A.hide('mia');
      face(w.eli, 'smile', pi, 'Eli', t, 0.3);
    }
  });
  SHOTS.push({
    t0: 46.6, t1: p1, set: 'corridor', name: 'P2d two close',
    run(lt, t, u, dur, A) {
      const t0 = p0; const az = 0.35 + 0.36 * (t - p0);
      A.cam(0.06, 1.34, az + 3.7 - 0.3 * u, 0.06, 1.16, az, 35.5);
      const w = walkers(A, pi, t, t0, { eliHead: -0.07, miaHead: 0.07 });
      face(w.eli, 'tender', pi, null, t, 0.3); face(w.mia, 'happy', pi, null, t, 0.62);
      A.fade(smooth(seg(lt, dur - 0.35, dur - 0.05)) * 0.85);
    }
  });
}

// ===================== P3 LIBRARY (52.94-70.83) =====================
{
  const pi = 2, p0 = P(2).start, p1 = P(2).end;
  const sitEli = (A, t, sketch = true) => {
    const eli = A.show('eli', -0.5, 0, -0.3);
    eli.setPose(poseSit(t, 0.3, { pose: { armR: sketch ? [0.55, 1.72 + 0.05 * Math.sin(t * 5)] : [0.2, 0.8], armL: [0.32, 1.1], head: 0.04 + 0.02 * Math.sin(t * 1.1) } }));
    if (sketch) eli.setProp('R', { name: 'pencil', dy: 16, dx: -6, rot: 0.25 });
    return eli;
  };
  const sitMia = (A, t, x, o = {}) => {
    const mia = A.show('mia', x, 0, -0.3);
    mia.setPose(poseSit(t, 1.1, { pose: Object.assign({ armL: [0.62, 1.45], armR: [0.22, 0.8], head: 0.03 * Math.sin(t * 0.9) }, o.pose || {}) }));
    if (o.book !== false) mia.setProp('L', { name: 'book1', dy: 44, dx: 14, rot: 0.1 });
    return mia;
  };
  SHOTS.push({
    t0: p0, t1: 58.6, set: 'library', name: 'P3a library wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.12, 1.6, 4.05, 0.0, 1.12, 0.05, 39], [5.66, 0.02, 1.44, 3.55, 0.0, 1.12, 0.0, 37.5]]);
      const eli = sitEli(A, t, true); face(eli, 'smile', pi, null, t, 0.3);
      const mia = sitMia(A, t, 0.5); face(mia, t > 56 ? 'smile' : 'neutral', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.28)));
    }
  });
  SHOTS.push({
    t0: 58.6, t1: 62.2, set: 'library', name: 'P3b Mia sleepy',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.72, 1.36, 2.6, 0.38, 1.2, -0.3, 34], [5.6, 0.3, 1.32, 2.32, 0.1, 1.2, -0.3, 33]]);
      const d = easeInOut(seg(t, W(pi, 'nakakatulog') - 0.8, W(pi, 'nakakatulog') + 1.3));
      const eli = sitEli(A, t, true); face(eli, 'smile', pi, null, t, 0.3);
      const mia = sitMia(A, t, lerp(0.5, 0.18, d), { book: d < 0.55, pose: { lean: 0.30 * d, head: 0.28 * d + 0.05 * Math.sin(t * 1.4) * d, armL: [lerp(0.62, 0.16, d), lerp(1.45, 0.5, d)] } });
      face(mia, d > 0.55 ? 'sleep' : 'tired', pi, null, t, 0.62);
      if (d > 0.7) A.ov((g) => { const pr = A.proj(0.1, 1.62, -0.3); drawZzz(g, pr.x + 70, pr.y - 40, t); });
    }
  });
  SHOTS.push({
    t0: 62.2, t1: p1, set: 'library', name: 'P3c shoulder close',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.2, 1.46, 2.5, -0.2, 1.38, -0.3, 33.5], [8.63, -0.14, 1.46, 2.9, -0.16, 1.36, -0.3, 34.5]]);
      const eli = A.show('eli', -0.5, 0, -0.3);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.44, 1.15], armL: [0.3, 1.0], head: -0.1, lean: 0.02 } }));
      eli.setProp('R', { name: 'pencil', dy: 16, dx: -6, rot: 0.25 });
      face(eli, 'tender', pi, null, t, 0.3);
      const mia = A.show('mia', 0.18, 0, -0.3);
      mia.setPose(poseSit(t, 1.1, { pose: { lean: 0.30, head: 0.28, armL: [0.16, 0.5], armR: [0.2, 0.8] } }));
      face(mia, 'sleep', pi, null, t, 0.62);
      A.ov((g) => { const pr = A.proj(0.0, 1.62, -0.3); drawZzz(g, pr.x + 70, pr.y - 50, t); });
    }
  });
}

// ===================== P4 MILK TEA DAY (70.83-97.42) =====================
{
  const pi = 3, p0 = P(3).start, p1 = P(3).end;
  const seatMia = (A, t, o = {}) => {
    const mia = A.show('mia', 0.4, 0, 0.52);
    mia.setPose(poseSit(t, 1.1, { pose: Object.assign({ armL: [0.3, 1.3], armR: [0.3, 1.3], head: -0.04 }, o.pose || {}) }));
    return mia;
  };
  SHOTS.push({
    t0: p0, t1: 76.0, set: 'teashop_day', name: 'P4a tea two wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.04, 1.28, 5.0, -0.05, 1.02, 0.52, 38.5], [5.17, -0.08, 1.22, 4.6, -0.05, 1.04, 0.52, 37]]);
      const sip = pulse(t, 71.0, 74.4, 0.5, 0.6);
      const eli = A.show('eli', -0.5, 0, 0.52);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.55 + 0.1 * sip, 1.75 + 0.4 * sip], armL: [0.3, 1.15], head: 0.03 } }));
      eli.setProp('R', { name: 'cup', dy: 28 + 8 * sip, dx: -6, rot: 0.05 });
      face(eli, sip > 0.4 ? 'neutral' : 'smile', pi, null, t, 0.3);
      const mia = seatMia(A, t); face(mia, t > 74.2 ? 'worried' : 'smile', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.25)));
    }
  });
  SHOTS.push({
    t0: 76.0, t1: 78.85, set: 'teashop_day', name: 'P4b Mia asks',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.48, 1.44, 2.55, 0.4, 1.42, 0.52, 30], [2.85, 0.44, 1.44, 2.25, 0.4, 1.42, 0.52, 28.5]]);
      A.hide('eli');
      const mia = seatMia(A, t, { pose: { armL: [0.24, 1.05], armR: [0.24, 1.05], head: -0.06 + 0.02 * Math.sin(t * 2) } });
      face(mia, 'worried', pi, 'Mia', t, 0.62);
    }
  });
  SHOTS.push({
    t0: 78.85, t1: 79.95, set: 'teashop_day', name: 'P4c Eli Ano',
    run(lt, t, u, dur, A) {
      A.cam(-0.42, 1.44, 2.55, -0.5, 1.43, 0.52, 29.5);
      A.hide('mia');
      const eli = A.show('eli', -0.5, 0, 0.52);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.28, 1.05], armL: [0.28, 1.05], head: 0.04 } }));
      eli.setProp('R', { name: 'cup', dy: 18, dx: -4, rot: 0.04 });
      face(eli, 'surprised', pi, 'Eli', t, 0.3);
    }
  });
  SHOTS.push({
    t0: 79.95, t1: 86.0, set: 'teashop_day', name: 'P4d Mia promise',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.58, 1.36, 2.95, 0.4, 1.26, 0.52, 33], [6.05, 0.48, 1.38, 2.5, 0.4, 1.32, 0.52, 31]]);
      A.hide('eli');
      const mia = seatMia(A, t, { pose: { armL: [0.18, 0.7], armR: [0.18, 0.7], head: -0.05 + 0.03 * Math.sin(t * 1.2) } });
      const tPitong = W(pi, 'pitong', 0);
      face(mia, t > tPitong ? 'sad' : 'worried', pi, 'Mia', t, 0.62, { tears: t > 84.2 });
    }
  });
  SHOTS.push({
    t0: 86.0, t1: 91.9, set: 'teashop_day', name: 'P4e two listen',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.03, 1.28, 4.2, -0.04, 1.08, 0.52, 38], [5.9, -0.04, 1.24, 3.85, -0.04, 1.1, 0.52, 37]]);
      const eli = A.show('eli', -0.5, 0, 0.52);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.3, 1.1], armL: [0.3, 1.05], head: 0.02 - 0.05 * smooth(seg(t, 87, 88.5)) } }));
      face(eli, t > 87.2 ? 'tender' : 'worried', pi, null, t, 0.3);
      const mia = seatMia(A, t, { pose: { armL: [0.18, 0.7], armR: [0.18, 0.7], head: -0.07 } });
      face(mia, 'sad', pi, 'Mia', t, 0.62, { tears: t > 84.2 });
    }
  });
  SHOTS.push({
    t0: 91.9, t1: p1, set: 'teashop_day', name: 'P4f Eli close',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.38, 1.44, 2.62, -0.5, 1.42, 0.52, 30], [5.52, -0.44, 1.44, 2.08, -0.5, 1.42, 0.52, 27.5]]);
      A.hide('mia');
      const eli = A.show('eli', -0.5, 0, 0.52);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.26, 1.0], armL: [0.26, 1.0], head: 0.03 } }));
      face(eli, t > W(pi, 'mabigat') - 1.2 ? 'sad' : 'tender', pi, null, t, 0.3, { tears: t > W(pi, 'mata') });
      A.fade(smooth(seg(lt, dur - 0.4, dur - 0.06)) * 0.8);
    }
  });
}

// ===================== P5 SEVEN-HEART DESK (97.42-122.47) =====================
{
  const pi = 4, p0 = P(4).start, p1 = P(4).end;
  const deskAnim = (A, t) => {
    const ud = A.setUser(); if (!ud) return;
    const tDraw = W(pi, 'kumuha');
    const n = clamp(Math.floor((t - tDraw - 0.3) / 0.22) + 1, 0, 7);
    ud.setHearts(t >= tDraw + 0.3 ? n : 0);
    // pencil slide-in
    const s = easeOut(seg(t, tDraw - 1.5, tDraw - 0.1));
    ud.pencil.position.set(lerp(1.15, 0.62, s), 0.95, lerp(1.0, 0.62, s));
    ud.pencil.rotation.y = lerp(1.25, 0.55, s);
    // floating 3D hearts
    for (let i = 0; i < 7; i++) {
      const hs = ud.hearts[i], tPop = tDraw + 0.36 + i * 0.22, age = t - tPop;
      if (age < 0 || age > 2.7) { hs.visible = false; continue; }
      const u = age / 2.7;
      hs.visible = true;
      hs.position.set(0.08 + (i - 3) * 0.16 + 0.04 * Math.sin(age * 4 + i), 0.98 + easeOut(u) * 0.55, 0.2 + (i - 3) * 0.045);
      const sc = (0.12 + 0.1 * backOut(clamp01(age / 0.25))) * (1 + 0.1 * Math.sin(age * 6 + i));
      hs.scale.set(sc, sc, 1); hs.material.opacity = Math.sin(Math.PI * Math.min(1, u * 1.12)) * 0.96 + 0.04;
    }
  };
  SHOTS.push({
    t0: p0, t1: 103.4, set: 'desk', name: 'P5a draw hearts',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.55, 3.4, 3.6, 0.05, 0.9, 0.15, 42], [5.98, 0.3, 3.05, 3.15, 0.05, 0.9, 0.12, 41]]);
      deskAnim(A, t);
      A.fade(1 - smooth(seg(lt, 0, 0.3)));
    }
  });
  SHOTS.push({
    t0: 103.4, t1: 110.4, set: 'desk', name: 'P5b pitumpu',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 1.55, 2.85, 2.9, 0.06, 0.9, 0.1, 40], [7.0, 0.95, 2.55, 2.45, 0.06, 0.9, 0.1, 38]]);
      deskAnim(A, t);
      const tQ = W(pi, 'pitumpu');
      if (t > tQ - 0.2) A.ov((g) => { const pr = A.proj(0.08, 0.96, 0.15); floatHearts(g, t, tQ, 7, pr.x, pr.y - 20, 66, '#ff5a76', 2.5); });
    }
  });
  SHOTS.push({
    t0: 110.4, t1: 116.4, set: 'desk', name: 'P5c pangako',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.05, 3.6, 2.2, 0.06, 0.9, 0.14, 38], [6.0, 0.05, 3.2, 2.0, 0.06, 0.9, 0.14, 36]]);
      deskAnim(A, t);
      const tA = W(pi, 'pangako', 0) + 0.2, tB = W(pi, 'pangako', 1);
      const sp = pulse(t, tA, tB + 0.8, 0.25, 0.6);
      if (sp > 0.03) A.ov((g) => { const pr = A.proj(0.08, 0.93, 0.14); sparkle(g, pr.x - 190, pr.y - 60, 30 * sp, sp); sparkle(g, pr.x + 200, pr.y - 30, 24 * sp, sp, '#ffe37a'); sparkle(g, pr.x + 30, pr.y + 90, 20 * sp, sp, '#ffffff'); });
    }
  });
  SHOTS.push({
    t0: 116.4, t1: p1, set: 'desk', name: 'P5d pull out',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.45, 2.95, 3.3, 0.05, 0.9, 0.14, 41], [6.07, 0.0, 3.8, 4.25, 0.05, 0.9, 0.1, 43]]);
      deskAnim(A, t);
      const ud = A.setUser(); if (ud) { ud.pencil.position.set(0.62, 0.95, 0.62); ud.pencil.rotation.y = 0.55; }
      A.fade(smooth(seg(lt, dur - 0.5, dur - 0.06)) * 0.85);
    }
  });
}

// ===================== P6 BLEACHERS (122.47-146.63) =====================
{
  const pi = 5, p0 = P(5).start, p1 = P(5).end;
  SHOTS.push({
    t0: p0, t1: 128.6, set: 'bleachers', name: 'P6a routine wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.45, 1.42, 3.65, 0.02, 1.05, -1.1, 38], [6.13, 0.3, 1.28, 3.35, 0.0, 1.05, -1.1, 37]]);
      const eli = A.show('eli', -0.34, 0, -1.1);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.5 + 0.1 * Math.sin(t * 1.8), 1.65], armL: [0.3, 1.1], head: t > 125.6 ? -0.07 : 0.02 } }));
      eli.setProp('R', { name: 'box', dy: 34, dx: 4, rot: 0.04 });
      face(eli, t > 126.2 && t < 127.6 ? 'happy' : 'smile', pi, null, t, 0.3);
      const mia = A.show('mia', 0.34, 0, -1.1);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.42, 1.62], armR: [0.22, 0.9], head: t > 125.6 ? 0.07 : 0.02 } }));
      mia.setProp('L', { name: 'cup', dy: 34, dx: 6, rot: -0.04 });
      face(mia, t > 124.0 && t < 126.4 ? 'happy' : 'smile', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.28)));
    }
  });
  SHOTS.push({
    t0: 128.6, t1: 134.6, set: 'bleachers', name: 'P6b lunch two',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.06, 1.28, 2.3, 0.0, 1.14, -1.1, 37], [6.0, 0.02, 1.27, 2.08, 0.0, 1.15, -1.1, 36]]);
      const eli = A.show('eli', -0.34, 0, -1.1);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.5 + 0.14 * pulse(t, 129.2, 130.4, 0.25, 0.3), 1.65 + 0.25 * pulse(t, 129.2, 130.4, 0.25, 0.3)], armL: [0.3, 1.1], head: -0.06 } }));
      eli.setProp('R', { name: 'box', dy: 34 + 8 * pulse(t, 129.2, 130.4, 0.25, 0.3), dx: 4, rot: 0.04 });
      face(eli, t > 129.6 && t < 131.6 ? 'happy' : 'smile', pi, null, t, 0.3);
      const mia = A.show('mia', 0.34, 0, -1.1);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.42 + 0.05 * Math.sin(t * 2), 1.62], armR: [0.22 + 0.04 * Math.sin(t * 2.4), 0.95], head: 0.06 * Math.sin(t * 1.2) } }));
      mia.setProp('L', { name: 'cup', dy: 34, dx: 6, rot: -0.04 });
      face(mia, t > 128.8 && t < 132.4 ? 'happy' : 'smile', pi, null, t, 0.62);
    }
  });
  SHOTS.push({
    t0: 134.6, t1: 141.2, set: 'bleachers', name: 'P6c flag',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.86, 1.38, 1.72, 0.68, 1.3, -1.1, 36], [6.6, 0.76, 1.38, 1.56, 0.68, 1.3, -1.1, 35]]);
      const bounce = 9 * Math.abs(Math.sin(t * 4.4));
      const mia = A.show('mia', 0.34, 0, -1.1);
      mia.setPose(poseSit(t, 1.1, { pose: { bobY: -100 + bounce, armR: [1.42 + 0.22 * Math.sin(t * 8), 0.32 + 0.1 * Math.sin(t * 8 + 1)], armL: [0.3, 1.0], head: 0.05 * Math.sin(t * 4.4), torso: 0.02 * Math.sin(t * 4.4) } }));
      mia.setProp('R', { name: 'flag', dy: 26, dx: -4, rot: 0.05 });
      face(mia, 'happy', pi, null, t, 0.62, { talk: 0 });
      A.ov((g) => { for (let i = 0; i < 4; i++) { const ph = ((t * 0.5 + i * 0.25) % 1); if (ph < 0.4) sparkle(g, 640 + i * 70 + 40 * Math.sin(i * 3 + t * 2), 660 + i * 60 - ph * 180, 22 * Math.sin(Math.PI * ph / 0.4), Math.sin(Math.PI * ph / 0.4), i % 2 ? '#ffe37a' : '#fff2b0'); } });
    }
  });
  SHOTS.push({
    t0: 141.2, t1: p1, set: 'bleachers', name: 'P6d doubt',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.08, 1.3, 2.5, 0.0, 1.14, -1.1, 37], [5.43, 0.05, 1.3, 2.24, 0.0, 1.16, -1.1, 36]]);
      const eli = A.show('eli', -0.34, 0, -1.1);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.36, 1.3], armL: [0.3, 1.1], head: -0.07 } }));
      eli.setProp('R', { name: 'box', dy: 30, dx: 4, rot: 0.04 });
      face(eli, t > W(pi, 'tinatago') - 0.9 ? 'worried' : 'tender', pi, null, t, 0.3);
      const mia = A.show('mia', 0.34, 0, -1.1);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.4, 1.5], armR: [0.24, 0.95], head: 0.05 } }));
      mia.setProp('L', { name: 'cup', dy: 32, dx: 6, rot: -0.04 });
      face(mia, 'smile', pi, null, t, 0.62);
      A.fade(smooth(seg(lt, dur - 0.4, dur - 0.06)) * 0.8);
    }
  });
}
