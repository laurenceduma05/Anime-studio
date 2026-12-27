// Pitong Taon Ep1 v2 - shots: P13..P18 (garden dawn, Mia bed, breakup, rainy street, cliffhanger, end card)
import { SHOTS, W, We, Q, P, TD, talk, speaking } from '/engine/js/timing.js';
import { poseStand, poseWalk, poseSit, mixPose, blinkAt } from '/engine/js/rig.js';
import { clamp, clamp01, lerp, seg, smooth, easeInOut, easeOut, easeIn, backOut, pulse, hash } from '/engine/js/util.js';
import { floatHearts, drawHeart, sparkle, bubble, offerContent, heartsContent, miniEli, drawZzz, titleText, ringGlow } from '/engine/js/fx.js';
import { PROJECT } from '/engine/js/project.js';

function face(a, expr, pi, sp, t, seed, o = {}) {
  a.face(expr, sp ? talk(pi, sp, t) : 0, blinkAt(t, seed), !!o.tears, o.tf === undefined ? (t * 0.55 % 1) : o.tf);
}

// ===================== P13 HOSPITAL GARDEN DAWN (293.83-320.28) =====================
{
  const pi = 12, p0 = P(12).start, p1 = P(12).end;
  const tKiss = W(pi, 'hinalikan');
  SHOTS.push({
    t0: p0, t1: 299.5, set: 'garden', name: 'P13a garden walk',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.8, 2.3, 5.6, 0.1, 1.55, -1.8, 40], [5.67, 0.24, 1.34, 4.7, 0.04, 1.16, -0.2, 38]]);
      A.petals(0.85);
      const st = 1 - smooth(seg(lt, 3.8, 4.7));
      const eli = A.show('eli', lerp(-0.5, -0.34, smooth(seg(lt, 0, 4.6))), 0, lerp(-0.3, 0.3, smooth(seg(lt, 0, 4.6))));
      eli.setPose(mixPose(poseStand(t, 0.3), poseWalk(t, { speed: 1.1, bob: 6, phase: 0.3, armAmp: 0.16, legAmp: 0.24 }), st));
      face(eli, 'smile', pi, null, t, 0.3);
      const mia = A.show('mia', lerp(0.52, 0.4, smooth(seg(lt, 0, 4.6))), 0, lerp(-0.3, 0.3, smooth(seg(lt, 0, 4.6))));
      mia.setPose(mixPose(poseStand(t, 1.1), poseWalk(t, { speed: 1.1, bob: 6, phase: 2.3, armAmp: 0.14, legAmp: 0.24 }), st));
      face(mia, 'smile', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 299.5, t1: 305.5, set: 'garden', name: 'P13b ang ganda dito',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.05, 1.35, 3.65, 0.03, 1.2, 0.3, 35.5], [6.0, 0.03, 1.34, 3.3, 0.03, 1.22, 0.3, 34.5]]);
      A.petals(0.85);
      const eli = A.show('eli', -0.34, 0, 0.3);
      eli.setPose(poseStand(t, 0.3, { pose: { armL: [0.12, 0.4], armR: [0.22 + 0.08 * Math.sin(t * 1.8), 0.8], head: -0.05, torso: 0.02 * Math.sin(t * 1.5) } }));
      face(eli, speaking(pi, 'Eli', t) ? 'smile' : 'tender', pi, 'Eli', t, 0.3);
      const gest = speaking(pi, 'Mia', t) ? 1 : 0;
      const mia = A.show('mia', 0.4, 0, 0.3);
      mia.setPose(poseStand(t, 1.1, { pose: { armL: [0.55 + 0.25 * gest + 0.1 * Math.sin(t * 2.4), 0.45], armR: [0.14, 0.4], head: 0.05 + 0.03 * gest, torso: 0.02 * Math.sin(t * 1.6) } }));
      face(mia, 'happy', pi, 'Mia', t, 0.62);
    }
  });
  SHOTS.push({
    t0: 305.5, t1: 313.8, set: 'garden', name: 'P13c kapag gumaling ako',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.56, 1.46, 2.55, 0.4, 1.44, 0.3, 30], [8.3, 0.46, 1.46, 2.1, 0.4, 1.44, 0.3, 28]]);
      A.petals(0.8);
      A.hide('eli');
      const mia = A.show('mia', 0.4, 0, 0.3);
      const tq = Q(pi, 2).a;
      mia.setPose(poseStand(t, 1.1, { pose: { armL: [0.36, 1.62], armR: [0.36, 1.62], head: 0.03 + 0.02 * Math.sin(t * 1.2), torso: 0.02 * Math.sin(t * 1.5) } }));
      face(mia, t >= tq ? 'tender' : 'smile', pi, 'Mia', t, 0.62, { tears: t >= tq + 1.5 });
    }
  });
  SHOTS.push({
    t0: 313.8, t1: 316.3, set: 'garden', name: 'P13d forehead kiss',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.08, 1.47, 2.45, 0.06, 1.43, 0.3, 32], [2.5, 0.08, 1.47, 2.25, 0.06, 1.43, 0.3, 31]]);
      A.petals(0.8);
      const kiss = pulse(t, tKiss - 0.2, tKiss + 1.0, 0.4, 0.45);
      const eli = A.show('eli', -0.34 + 0.2 * kiss, 0, 0.3);
      eli.setPose(poseStand(t, 0.3, { pose: { armR: [0.25 + 0.55 * kiss, 0.8 + 0.2 * kiss], armL: [0.12, 0.4], lean: -0.12 * kiss, head: -0.16 * kiss, bobY: -8 * kiss } }));
      face(eli, kiss > 0.55 ? 'happy' : 'tender', pi, null, t, 0.3);
      const mia = A.show('mia', 0.4, 0, 0.3);
      mia.setPose(poseStand(t, 1.1, { pose: { armL: [0.2 + 0.12 * kiss, 0.9 + 0.4 * kiss], armR: [0.2 + 0.12 * kiss, 0.9 + 0.4 * kiss], head: 0.05 + 0.08 * kiss, bobY: -6 * kiss } }));
      face(mia, kiss > 0.5 ? 'sleep' : 'tender', pi, null, t, 0.62);
      A.ov((g) => floatHearts(g, t, tKiss + 0.1, 4, 540, 820, 74, '#ff7d92', 2.2));
    }
  });
  SHOTS.push({
    t0: 316.3, t1: p1, set: 'garden', name: 'P13e pangako',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.4, 1.46, 2.62, -0.34, 1.44, 0.3, 30], [3.98, -0.36, 1.46, 2.2, -0.34, 1.44, 0.3, 28.5]]);
      A.petals(0.8);
      A.hide('mia');
      const eli = A.show('eli', -0.34, 0, 0.3);
      const nod = speaking(pi, 'Eli', t) ? 0.05 * Math.sin((t - Q(pi, 3).a) * 4.2) : 0;
      eli.setPose(poseStand(t, 0.3, { pose: { armR: [0.46, 1.76], armL: [0.14, 0.4], head: -0.03 - nod, torso: 0.015 * Math.sin(t * 1.5) } }));
      face(eli, 'tender', pi, 'Eli', t, 0.3);
      A.fade(smooth(seg(lt, dur - 0.4, dur - 0.06)) * 0.85);
    }
  });
}

// ===================== P14 MIA BED TEARS (320.28-339.12) =====================
{
  const pi = 13, p0 = P(13).start, p1 = P(13).end;
  const MX = -0.55;
  SHOTS.push({
    t0: p0, t1: 325.6, set: 'dorm', name: 'P14a decision wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.5, 1.32, 3.1, -0.35, 1.02, -1.15, 37], [5.32, 0.34, 1.24, 2.75, -0.35, 1.04, -1.15, 36]]);
      const mia = A.show('mia', MX, 0, -0.84);
      mia.setPose(poseSit(t, 1.1, { bobY: -67, pose: { armL: [0.3, 1.0], armR: [0.3, 1.0], head: 0.06, torso: 0.02 * Math.sin(t * 1.3) } }));
      face(mia, t > W(pi, 'napagpasyahan') - 0.3 ? 'worried' : 'sad', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 325.6, t1: 332.6, set: 'dorm', name: 'P14b hug the paper',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.1, 1.34, 1.85, -0.42, 1.16, -1.0, 34], [7.0, -0.2, 1.36, 1.5, -0.45, 1.2, -1.0, 32]]);
      const tTake = W(pi, 'kinuha');
      const hold = smooth(seg(t, tTake + 0.3, tTake + 1.4));
      const mia = A.show('mia', MX, 0, -0.84);
      mia.setPose(poseSit(t, 1.1, { bobY: -67, pose: { armL: [lerp(0.3, 0.44, hold), lerp(1.0, 1.84, hold)], armR: [lerp(0.3, 0.44, hold), lerp(1.0, 1.84, hold)], head: -0.05 * hold, torso: 0.025 * Math.sin(t * 1.5) * hold } }));
      if (hold > 0.25) mia.setProp('L', { name: 'paper7', dy: 62, dx: 22, scale: 0.92, rot: -0.05 });
      const tCry = W(pi, 'niyakap') + 0.2;
      face(mia, t > tCry ? 'crying' : 'sad', pi, null, t, 0.62, { tears: true, tf: (t * 0.5) % 1 });
    }
  });
  SHOTS.push({
    t0: 332.6, t1: p1, set: 'dorm', name: 'P14c patawad Eli',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.36, 1.46, 1.15, -0.52, 1.44, -1.0, 30], [6.52, -0.46, 1.46, 0.82, -0.52, 1.44, -1.0, 28.5]]);
      const mia = A.show('mia', MX, 0, -0.84);
      const sob = Math.sin(t * 3.4);
      mia.setPose(poseSit(t, 1.1, { bobY: -67 + 1.5 * sob, pose: { armL: [0.44, 1.84 + 0.02 * sob], armR: [0.44, 1.84 - 0.02 * sob], head: -0.06 + 0.025 * sob, torso: 0.03 * sob } }));
      mia.setProp('L', { name: 'paper7', dy: 62, dx: 22, scale: 0.92, rot: -0.05 });
      face(mia, 'crying', pi, 'Mia', t, 0.62, { tears: true, tf: (t * 0.6) % 1 });
      A.fade(smooth(seg(lt, dur - 0.45, dur - 0.06)) * 0.9);
    }
  });
}

// ===================== P15 BREAKUP TEASHOP NIGHT (339.12-375.23) =====================
{
  const pi = 14, p0 = P(14).start, p1 = P(14).end;
  const seat = (A, t, o = {}) => {
    const eli = A.show('eli', -0.5, 0, 0.52);
    eli.setPose(poseSit(t, 0.3, { pose: Object.assign({ armL: [0.3, 1.05], armR: [0.34, 1.2], head: 0.02 }, o.eli || {}) }));
    face(eli, o.eliFace || 'smile', pi, o.eliTalk ? 'Eli' : null, t, 0.3, { tears: !!o.eliTears, tf: (t * 0.5) % 1 });
    const mia = A.show('mia', 0.4, 0, 0.52);
    mia.setPose(poseSit(t, 1.1, { pose: Object.assign({ armL: [0.3, 1.15], armR: [0.3, 1.15], head: 0.05 }, o.mia || {}) }));
    face(mia, o.miaFace || 'cold', pi, o.miaTalk ? 'Mia' : null, t, 0.62, { tears: !!o.miaTears, tf: (t * 0.5) % 1 });
    return { eli, mia };
  };
  SHOTS.push({
    t0: p0, t1: 348.8, set: 'teashop_night', name: 'P15a rainy cafe wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.0, 1.48, 5.6, 0.0, 1.2, -0.6, 39], [3.6, -0.02, 1.32, 5.1, -0.05, 1.04, 0.52, 38], [9.7, -0.06, 1.26, 4.6, -0.05, 1.06, 0.52, 37.5]]);
      A.rain(0.55, true);
      seat(A, t, {
        eliFace: t > 345.4 ? 'worried' : 'smile',
        mia: { head: 0.06 + 0.02 * Math.sin(t * 0.9) },
        miaFace: 'cold',
      });
      A.fade(1 - smooth(seg(lt, 0, 0.35)));
    }
  });
  SHOTS.push({
    t0: 348.8, t1: 352.05, set: 'teashop_night', name: 'P15b basted ka na',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.62, 1.4, 2.9, 0.4, 1.32, 0.52, 32], [3.25, 0.5, 1.42, 2.5, 0.4, 1.36, 0.52, 30.5]]);
      A.rain(0.55, true);
      A.hide('eli');
      const mia = A.show('mia', 0.4, 0, 0.52);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.3, 1.15], armR: [0.3, 1.15], head: 0.05, torso: 0.01 * Math.sin(t * 1.4) } }));
      face(mia, 'cold', pi, 'Mia', t, 0.62);
    }
  });
  SHOTS.push({
    t0: 352.05, t1: 353.3, set: 'teashop_night', name: 'P15c ano',
    run(lt, t, u, dur, A) {
      A.cam(-0.38, 1.45, 2.55, -0.5, 1.43, 0.52, 29.5);
      A.rain(0.55, true);
      A.hide('mia');
      const eli = A.show('eli', -0.5, 0, 0.52);
      eli.setPose(poseSit(t, 0.3, { pose: { armL: [0.28, 1.05], armR: [0.3, 1.1], head: 0.03 } }));
      face(eli, 'surprised', pi, 'Eli', t, 0.3);
    }
  });
  SHOTS.push({
    t0: 353.3, t1: 361.6, set: 'teashop_night', name: 'P15d ayoko na',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.64, 1.4, 2.95, 0.4, 1.32, 0.52, 32.5], [8.3, 0.48, 1.42, 2.4, 0.4, 1.38, 0.52, 30]]);
      A.rain(0.55, true);
      A.hide('eli');
      const tHurt = W(pi, 'mahal', 1) - 0.1;
      const cracked = t > tHurt;
      const mia = A.show('mia', 0.4, 0, 0.52);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.3, 1.15], armR: [0.3, 1.15], head: lerp(0.06, -0.08, smooth(seg(t, tHurt, tHurt + 1.5))), torso: 0.015 * Math.sin(t * 1.5) } }));
      face(mia, cracked ? 'sad' : 'cold', pi, 'Mia', t, 0.62, { tears: t > tHurt + 1.6, tf: (t * 0.45) % 1 });
    }
  });
  SHOTS.push({
    t0: 361.6, t1: 369.7, set: 'teashop_night', name: 'P15e Pitong taon Mia',
    run(lt, t, u, dur, A) {
      const q3 = Q(pi, 3);
      const slam = q3.a + 0.25;
      const sh = shakeVal(t, slam);
      A.key(lt, [[0, -0.34 + sh * 0.02, 1.4 + sh * 0.012, 3.0, -0.5 + sh * 0.008, 1.32, 0.52, 33], [8.1, -0.42 + sh * 0.02, 1.42 + sh * 0.012, 2.5, -0.5 + sh * 0.008, 1.38, 0.52, 31]]);
      A.rain(0.55, true);
      A.hide('mia');
      const sl = smooth(seg(t, slam - 0.18, slam + 0.08));
      const eli = A.show('eli', -0.5, 0, 0.52);
      eli.setPose(poseSit(t, 0.3, { bobY: -4 * pulse(t, slam, slam + 0.35, 0.05, 0.25), pose: { armL: [lerp(0.28, 0.62, sl), lerp(1.05, 0.85, sl)], armR: [lerp(0.3, 0.62, sl), lerp(1.1, 0.85, sl)], head: 0.04 + 0.03 * Math.sin(t * 2.2), torso: 0.07 * sl, lean: -0.03 * sl } }));
      face(eli, t > q3.b - 1.1 ? 'crying' : 'angry', pi, 'Eli', t, 0.3, { tears: t > q3.b - 0.9, tf: (t * 0.6) % 1 });
      A.flash(0.16 * pulse(t, slam, slam + 0.2, 0.03, 0.15));
    }
  });
  SHOTS.push({
    t0: 369.7, t1: p1, set: 'teashop_night', name: 'P15f oo',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.54, 1.45, 2.4, 0.4, 1.43, 0.52, 30], [5.53, 0.44, 1.45, 2.02, 0.4, 1.43, 0.52, 28.5]]);
      A.rain(0.55, true);
      A.hide('eli');
      const q4 = Q(pi, 4);
      const sob = t > q4.b + 0.1 ? Math.sin(t * 3.2) : 0;
      const mia = A.show('mia', 0.4, 0, 0.52);
      mia.setPose(poseSit(t, 1.1, { bobY: -67 * 0 - 100 + 1.5 * Math.abs(sob), pose: { armL: [0.34, 1.32], armR: [0.34, 1.32], head: -0.08 + 0.025 * sob, torso: 0.02 * sob } }));
      face(mia, t > q4.b + 0.05 ? 'cryclosed' : 'sad', pi, 'Mia', t, 0.62, { tears: true, tf: (t * 0.6) % 1 });
      A.fade(smooth(seg(lt, dur - 0.45, dur - 0.06)) * 0.9);
    }
  });
}
function shakeVal(t, t0) { const a = t - t0; return (a >= 0 && a < 0.7) ? Math.sin(a * 42) * Math.exp(-a * 7) : 0; }

// ===================== P16 RAINY STREET (375.23-399.43) =====================
{
  const pi = 15, p0 = P(15).start, p1 = P(15).end;
  SHOTS.push({
    t0: p0, t1: 382.6, set: 'rain_street', name: 'P16a walks out wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.65, 1.45, 4.9, 0.2, 1.25, 0.0, 39], [7.37, 0.5, 1.32, 4.3, 0.3, 1.12, 0.2, 37.5]]);
      A.rain(0.95, true);
      const p = smooth(seg(lt, 0.3, 7.4));
      const eli = A.show('eli', lerp(-0.55, 0.45, p), 0, lerp(0.15, 0.9, p));
      eli.setPose(poseWalk(t, { speed: 1.32, bob: 8, armAmp: 0.15 }));
      face(eli, 'angry', pi, null, t, 0.3);
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 382.6, t1: 388.0, set: 'rain_street', name: 'P16b walking medium',
    run(lt, t, u, dur, A) {
      const ex = lerp(0.45, 0.95, seg(lt, 0, dur));
      A.cam(ex + 0.12, 1.24, 0.9 + 2.65, ex, 1.14, 0.9, 34);
      A.rain(1.0, true);
      const eli = A.show('eli', ex, 0, 0.9);
      eli.setPose(poseWalk(t, { speed: 1.3, bob: 8, armAmp: 0.17 }));
      face(eli, 'angry', pi, 'Eli', t, 0.3);
    }
  });
  SHOTS.push({
    t0: 388.0, t1: 393.8, set: 'rain_street', name: 'P16c ang tanga ko',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.1, 1.46, 2.6, 0.05, 1.43, 0.9, 30], [5.8, 0.02, 1.46, 2.15, 0.05, 1.44, 0.9, 28.5]]);
      A.rain(1.0, true);
      const eli = A.show('eli', 0.05, 0, 0.9);
      const q = Q(pi, 0);
      const sob = t > q.b + 0.1 ? Math.sin(t * 3.4) : 0;
      eli.setPose(poseStand(t, 0.3, { pose: { armL: [0.12 + 0.02 * sob, 0.35], armR: [0.12 - 0.02 * sob, 0.35], head: -0.02 + 0.06 * smooth(seg(t, q.b - 0.6, q.b + 0.4)), torso: 0.025 * sob } }));
      face(eli, t > q.b - 0.7 ? 'crying' : 'angry', pi, t <= q.b + 0.2 ? 'Eli' : null, t, 0.3, { tears: true, tf: (t * 0.8) % 1 });
    }
  });
  SHOTS.push({
    t0: 393.8, t1: p1, set: 'rain_street', name: 'P16d basang-basa',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.2, 0.66, 2.85, 0.12, 1.2, 1.0, 34], [5.63, 0.12, 1.16, 2.45, 0.12, 1.34, 1.0, 36]]);
      A.rain(1.0, true);
      const p = smooth(seg(lt, 0, dur));
      const eli = A.show('eli', lerp(0.05, 0.12, p), 0, lerp(0.9, 1.45, p));
      eli.setPose(poseWalk(t, { speed: 1.22, bob: 8, armAmp: 0.1 }));
      face(eli, 'crying', pi, null, t, 0.3, { tears: true, tf: (t * 0.8) % 1 });
      A.fade(smooth(seg(lt, dur - 0.5, dur - 0.06)) * 0.92);
    }
  });
}

// ===================== P17 UNIVERSITY CORRIDOR CLIFFHANGER (399.43-418.34) =====================
{
  const pi = 16, p0 = P(16).start, p1 = P(16).end;
  const tFall = W(pi, 'bumagsak'), tPills = W(pi, 'kumalat'), tPhone = W(pi, 'cellphone');
  const hideProps = (ud, phone, meds) => { if (!ud) return; ud.phone.visible = phone; ud.cur.visible = false; ud.pills.visible = meds; ud.bottle.visible = meds; };
  SHOTS.push({
    t0: p0, t1: 401.7, set: 'univ_corridor', name: 'P17a trembling',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.55, 0.78, 3.6, 0.42, 1.0, 0.2, 37], [2.27, 0.5, 0.95, 3.15, 0.42, 0.92, 0.25, 36]]);
      hideProps(A.setUser(), false, false);
      const tr = 1 + smooth(seg(t, p0 + 0.8, 401.4));
      const mia = A.show('mia', 0.55, 0, 0.35);
      mia.setPose(poseStand(t, 1.1, { pose: { bobX: 1.4 * tr * Math.sin(t * 26), armR: [0.44, 1.82], armL: [0.14, 0.4], head: 0.03 * tr * Math.sin(t * 17) + 0.04, torso: 0.02 * tr * Math.sin(t * 21), legR: [0.08, 0.2], legL: [0.06, 0.16] } }));
      face(mia, t > tFall - 0.55 ? 'crying' : 'worried', pi, null, t, 0.62, { tears: t > tFall - 0.55, tf: (t * 0.7) % 1 });
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 401.7, t1: 405.8, set: 'univ_corridor', name: 'P17b collapse',
    run(lt, t, u, dur, A) {
      const sh = shakeVal(t, tFall + 0.62);
      A.key(lt, [[0, 0.1, 1.0, 5.0, -0.1, 0.62, 0.3, 39], [4.1, -0.05 + sh * 0.02, 0.82, 4.55, -0.28 + sh * 0.01, 0.5, 0.36, 38.5]]);
      const ud = A.setUser();
      if (ud) { const meds = t >= tPills - 0.7; ud.pills.visible = meds; ud.bottle.visible = meds; ud.phone.visible = false; ud.cur.visible = false; }
      const fall = easeInOut(seg(t, tFall - 0.2, tFall + 0.85));
      const bounce = fall >= 1 ? 0 : 0;
      const mia = A.show('mia', 0.55 - 0.1 * fall, 0, 0.35);
      mia.setPose({
        bobY: lerp(0, -22, fall) + 2 * Math.sin(t * 26) * (1 - fall),
        lean: 1.45 * fall,
        bobX: 0,
        torso: 0.05 * Math.sin(fall * Math.PI),
        head: fall < 0.4 ? 0.04 - 0.2 * smooth(seg(fall, 0.1, 0.4)) : lerp(-0.2, -0.06, smooth(seg(fall, 0.4, 1))),
        armL: [lerp(0.14, 0.55, fall), lerp(0.4, 0.55, fall)],
        armR: [lerp(0.44, 0.58, fall), lerp(1.82, 1.7, fall)],
        legL: [lerp(0.06, 0.24, fall), lerp(0.16, 0.5, fall)],
        legR: [lerp(0.08, 0.44, fall), lerp(0.2, 0.78, fall)],
      });
      const talkV = talk(pi, 'Mia', t);
      face(mia, fall > 0.5 ? (talkV > 0.05 ? 'crying' : 'cryclosed') : 'crying', pi, null, t, 0.62, { tears: true, tf: (t * 0.6) % 1 });
      A.flash(0.22 * pulse(t, tFall + 0.55, tFall + 0.8, 0.04, 0.2));
    }
  });
  SHOTS.push({
    t0: 405.8, t1: 412.55, set: 'univ_corridor', name: 'P17c patawad',
    run(lt, t, u, dur, A) {
      const sh = shakeVal(t, tFall + 0.62);
      A.key(lt, [[0, -0.5, 1.15, 3.78, -0.62, 0.3, 0.4, 35], [6.75, -0.52, 0.98, 3.3, -0.64, 0.28, 0.42, 34]]);
      hideProps(A.setUser(), false, true);
      const sob = Math.sin(t * 3.1);
      const mia = A.show('mia', 0.45, 0, 0.35);
      mia.setPose({ bobY: -22 + 1.4 * sob, lean: 1.45, head: -0.06 + 0.02 * sob, armL: [0.55, 0.55 + 0.03 * sob], armR: [0.58, 1.7 - 0.03 * sob], legL: [0.24, 0.5], legR: [0.44, 0.78] });
      const tv = talk(pi, 'Mia', t);
      const q0 = Q(pi, 0);
      face(mia, tv > 0.05 ? 'crying' : 'cryclosed', pi, 'Mia', t, 0.62, { tears: true, tf: (t * 0.6) % 1 });
    }
  });
  SHOTS.push({
    t0: 412.55, t1: p1, set: 'univ_corridor', name: 'P17d phone rings',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.1, 0.76, 2.6, -0.05, 0.3, 0.62, 36], [5.79, 0.0, 0.58, 2.15, -0.08, 0.28, 0.64, 35]]);
      const ud = A.setUser();
      if (ud) {
        ud.pills.visible = true; ud.bottle.visible = true;
        ud.phone.visible = true;
        const ring = pulse(t, tPhone - 0.45, p1 + 0.3, 0.18, 0.3);
        const ph = ud.phone; ph.position.set(-0.05 + 0.008 * Math.sin(t * 60) * ring, 0.012, 0.72);
        ud.cur.visible = ring > 0.03;
        const s1 = 0.85 + 0.1 * Math.sin(t * 16); ud.cur.scale.set(s1, 1, s1);
        ud.cur.children[0].material.opacity = 0.55 * ring; ud.cur.children[1].material.opacity = 0.6 * ring;
      }
      // Mia lying on the floor in the back, camera low near the ringing phone
      const mia = A.show('mia', 0.45, 0, 0.35);
      mia.setPose({ bobY: -22, lean: 1.45, head: -0.06, armL: [0.55, 0.55], armR: [0.58, 1.7], legL: [0.24, 0.5], legR: [0.44, 0.78] });
      face(mia, 'cryclosed', pi, null, t, 0.62, { tears: true, tf: (t * 0.6) % 1 });
      A.ov((g) => {
        const ring = pulse(t, tPhone - 0.45, p1 + 0.3, 0.18, 0.3);
        const pr = A.proj(-0.05, 0.03, 0.72);
        ringGlow(g, pr.x, pr.y, 130 + 14 * Math.sin(t * 15), ring, '#ffe14a');
      });
      A.fade(smooth(seg(lt, dur - 0.42, dur - 0.06)) * 0.95);
    }
  });
}

// ===================== P18 END CARD (418.34-426.657) =====================
{
  const pi = 17, p0 = P(17).start, p1 = P(17).end;
  SHOTS.push({
    t0: p0, t1: p1, set: 'rain_window', name: 'P18 end card',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.05, 1.78, 3.3, 0.0, 2.0, -2.0, 38], [8.32, 0.0, 1.9, 2.75, 0.0, 2.02, -2.0, 36]]);
      A.rain(0.7, true);
      const tTease = W(pi, 'episode', 0);
      A.ov((g) => {
        const a1 = smooth(seg(t, p0 + 0.1, p0 + 0.8));
        g.globalAlpha = a1;
        titleText(g, String(PROJECT.series || '').toUpperCase(), 540, 300, 136, { maxW: 900, fill: PROJECT.titleFill || '#ffd84a', stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
        titleText(g, 'EPISODE ' + (PROJECT.episode || 1), 540, 440, 58, { maxW: 600, fill: '#ffffff', stroke: '#12101e', lw: 11 });
        g.globalAlpha = 1;
        const a2 = smooth(seg(t, tTease - 0.15, tTease + 0.5));
        if (a2 > 0.01) {
          g.globalAlpha = a2;
          const sc = 0.9 + 0.1 * backOut(clamp01((t - (tTease - 0.15)) / 0.6));
          titleText(g, 'ABANGAN', 540, 1010, 66, { scale: sc, maxW: 700, fill: '#ffffff', stroke: '#12101e', lw: 12 });
          titleText(g, 'EPISODE ' + (PROJECT.nextEpisode || ((PROJECT.episode || 1) + 1)), 540, 1165, 128, { scale: sc, maxW: 900, fill: PROJECT.titleFill || '#ffd84a', stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
          titleText(g, String(PROJECT.nextTitle || '').toUpperCase(), 540, 1310, 88, { scale: sc, maxW: 920, fill: '#ffffff', stroke: '#12101e', lw: 14 });
        }
        g.globalAlpha = 1;
      });
      A.fade(1 - smooth(seg(lt, 0, 0.35)));
      A.fade(smooth(seg(t, p1 - 1.0, p1 - 0.05)) * 0.96);
    }
  });
}
