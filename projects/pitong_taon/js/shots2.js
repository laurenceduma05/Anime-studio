// Pitong Taon Ep1 v2 - shots: P7..P12 (overpass, Eli apartment, Mia dorm, clinic, ER, hospital corridor)
import { SHOTS, W, We, Q, P, TD, talk, speaking } from '/engine/js/timing.js';
import { poseStand, poseWalk, poseSit, mixPose, blinkAt } from '/engine/js/rig.js';
import { clamp, clamp01, lerp, seg, smooth, easeInOut, easeOut, easeIn, backOut, pulse, hash } from '/engine/js/util.js';
import { floatHearts, drawHeart, sparkle, bubble, offerContent, heartsContent, miniEli, drawZzz, titleText, ringGlow } from '/engine/js/fx.js';

function face(a, expr, pi, sp, t, seed, o = {}) {
  a.face(expr, sp ? talk(pi, sp, t) : 0, blinkAt(t, seed), !!o.tears, o.tf === undefined ? (t * 0.55 % 1) : o.tf);
}
function studioContent(g) {
  // little dream design studio
  g.save();
  g.fillStyle = '#fff3d6'; g.fillRect(-58, -36, 116, 82); g.strokeStyle = '#121016'; g.lineWidth = 7; g.strokeRect(-58, -36, 116, 82);
  g.fillStyle = '#e8623a'; g.beginPath(); g.moveTo(-72, -36); g.lineTo(0, -84); g.lineTo(72, -36); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#3a78c8'; g.fillRect(-16, -6, 32, 52); g.strokeRect(-16, -6, 32, 52);
  g.fillStyle = '#2aa89a'; g.fillRect(-48, -20, 24, 26); g.strokeRect(-48, -20, 24, 26); g.fillRect(24, -20, 24, 26); g.strokeRect(24, -20, 24, 26);
  g.fillStyle = '#e8b23a'; for (let i = 0; i < 4; i++) g.fillRect(-58 + i * 30, -52, 30, 14);
  drawHeart(g, 40, -62, 1.6, '#e33a4a', 0.2, 1);
  g.restore();
}

// ===================== P7 OVERPASS DUSK (146.63-167.23) =====================
{
  const pi = 6, p0 = P(6).start, p1 = P(6).end;
  const tStumble = W(pi, 'nanghina');
  SHOTS.push({
    t0: p0, t1: 151.6, set: 'overpass', name: 'P7a overpass stumble',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.3, 1.45, 4.9, 0.0, 1.28, -1.2, 40], [4.97, 0.05, 1.32, 4.2, 0.03, 1.1, 0.3, 38]]);
      const dz = easeInOut(seg(t, tStumble - 0.45, tStumble + 0.5));
      const wx = lerp(-0.55, -0.36, seg(lt, 0, 5));
      const eli = A.show('eli', wx, 0, 0.3);
      const ep = poseWalk(t, { speed: 1.0, bob: 6, phase: 0.3, armAmp: 0.16, legAmp: 0.22 });
      ep.armR = [lerp(0.14, 0.95, dz), lerp(0.3, 0.35, dz)]; ep.head = 0.05 * dz; ep.torso = 0.03 * dz;
      eli.setPose(mixPose(ep, ep, 1));
      face(eli, dz > 0.3 ? 'worried' : 'smile', pi, null, t, 0.3);
      const mia = A.show('mia', 0.42, 0, 0.3);
      const mp = poseWalk(t, { speed: 1.0, bob: 6, phase: 2.2, armAmp: 0.14, legAmp: 0.22 });
      const st = { bobY: -34 * dz, lean: 0.22 * dz, head: -0.16 * dz, torso: 0.06 * dz, armL: [0.4 * dz + 0.1, 0.5 * dz + 0.16], armR: [0.25 * dz + 0.1, 0.6 * dz + 0.16], legL: [0.05, 0.06], legR: [lerp(0.1, 0.3, dz), lerp(0.1, 0.95, dz)] };
      mia.setPose(mixPose(mp, st, dz));
      mia.setProp('L', { name: 'bag', dy: -10, dx: 4, rot: 0.04 });
      face(mia, dz > 0.2 ? 'worried' : 'smile', pi, null, t, 0.62, { sweat: dz });
      A.fade(1 - smooth(seg(lt, 0, 0.3)));
    }
  });
  SHOTS.push({
    t0: 151.6, t1: 156.6, set: 'overpass', name: 'P7b are you okay',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.05, 1.36, 3.55, 0.03, 1.2, 0.3, 36], [5.0, 0.02, 1.34, 3.2, 0.03, 1.22, 0.3, 35]]);
      const eli = A.show('eli', -0.36, 0, 0.3);
      eli.setPose(Object.assign(poseStand(t, 0.3), { armR: [0.95, 1.35], armL: [0.85, 1.3], head: 0.08, torso: 0.05 }));
      face(eli, 'worried', pi, 'Eli', t, 0.3);
      const rec = smooth(seg(t, 153.4, 155.2));
      const mia = A.show('mia', 0.42, 0, 0.3);
      mia.setPose(Object.assign(poseStand(t, 1.1), { lean: lerp(0.1, -0.05, rec), head: lerp(-0.12, 0.04, rec), bobY: -10 * (1 - rec), armL: [0.12, 0.3], armR: [lerp(0.3, 0.45, rec), lerp(0.9, 1.15, rec)], legL: [0.04, 0.06], legR: [0.1, 0.2] }));
      mia.setProp('L', { name: 'bag', dy: -10, dx: 4, rot: 0.04 });
      face(mia, 'tired', pi, 'Mia', t, 0.62);
    }
  });
  SHOTS.push({
    t0: 156.6, t1: 162.4, set: 'overpass', name: 'P7c bag medicine',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.82, 1.18, 2.75, 0.36, 1.06, 0.35, 34], [5.8, 0.7, 1.16, 2.35, 0.36, 1.06, 0.35, 32.5]]);
      const eli = A.show('eli', -0.5, 0, 0.3);
      eli.setPose(Object.assign(poseStand(t, 0.3), { armR: [0.8, 0.4], armL: [0.2, 0.5], head: 0.06, torso: 0.04 }));
      face(eli, 'worried', pi, null, t, 0.3);
      const tMed = W(pi, 'gamot');
      const bot = smooth(seg(t, tMed - 0.5, tMed));
      const mia = A.show('mia', 0.42, 0, 0.3);
      mia.setPose(Object.assign(poseStand(t, 1.1), { armL: [0.46, 1.32], armR: [lerp(0.2, 0.38, bot), lerp(0.7, 1.15, bot)], head: -0.05, torso: 0.02 }));
      mia.setProp('L', { name: 'bag', dy: 6, dx: 26, rot: -0.08 });
      if (bot > 0.35) mia.setProp('R', { name: 'bottle', dy: 10, dx: 4, rot: 0.06 });
      face(mia, 'worried', pi, null, t, 0.62);
    }
  });
  SHOTS.push({
    t0: 162.4, t1: p1, set: 'overpass', name: 'P7d vitamins close',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.46, 1.45, 2.55, 0.42, 1.43, 0.3, 30], [4.83, 0.42, 1.45, 2.1, 0.42, 1.43, 0.3, 28]]);
      A.hide('eli');
      const mia = A.show('mia', 0.42, 0, 0.3);
      mia.setPose(Object.assign(poseStand(t, 1.1), { armR: [0.32, 1.05], armL: [0.14, 0.4], head: 0.05, torso: 0.02 }));
      mia.setProp('L', { name: 'bag', dy: -12, dx: 0, rot: 0.04 });
      mia.setProp('R', { name: 'bottle', dy: 8, dx: 0, rot: 0.05 });
      face(mia, 'tired', pi, 'Mia', t, 0.62);
      A.fade(smooth(seg(lt, dur - 0.4, dur - 0.06)) * 0.85);
    }
  });
}

// ===================== P8 ELI APARTMENT NIGHT (167.23-196.15) =====================
{
  const pi = 7, p0 = P(7).start, p1 = P(7).end;
  const tOffer = W(pi, 'offer'), tRef = W(pi, 'tinanggihan');
  const deskEli = (A, t, o = {}) => {
    const eli = A.show('eli', -0.3, 0, -1.08);
    eli.setPose(poseSit(t, 0.3, { pose: Object.assign({ armR: [0.5, 1.68 + 0.04 * Math.sin(t * 5)], armL: [0.36, 1.2], head: 0.05 + 0.02 * Math.sin(t * 1.1) }, o.pose || {}) }));
    if (o.pencil !== false) eli.setProp('R', { name: 'pencil', dy: 16, dx: -6, rot: 0.25 });
    return eli;
  };
  SHOTS.push({
    t0: p0, t1: 173.6, set: 'apt', name: 'P8a apartment wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.35, 1.5, 2.95, -0.1, 1.08, -1.0, 39], [6.37, 0.15, 1.36, 2.4, -0.15, 1.1, -1.0, 36]]);
      const eli = deskEli(A, t);
      face(eli, 'tired', pi, null, t, 0.3);
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 173.6, t1: 180.4, set: 'apt', name: 'P8b studio dream',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.95, 1.55, 0.95, -0.25, 0.86, -0.8, 38], [6.8, 0.72, 1.42, 0.8, -0.3, 0.88, -0.85, 36]]);
      // Eli sits behind the desk, drawing (hands visible over desk)
      const eli = deskEli(A, t);
      face(eli, 'smile', pi, null, t, 0.3);
      A.ov((g) => {
        const grow = smooth(seg(t, 174.0, 174.6)) * (1 - smooth(seg(t, 180.0, 180.35)));
        bubble(g, 300, 430, 150, grow, studioContent, null, '#fbfcff');
      });
    }
  });
  SHOTS.push({
    t0: 180.4, t1: 186.5, set: 'apt', name: 'P8c offer abroad',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.2, 1.36, 1.75, -0.15, 1.26, -1.0, 35], [6.1, 0.08, 1.36, 1.45, -0.2, 1.28, -1.0, 33]]);
      const pick = smooth(seg(t, tOffer - 0.9, tOffer - 0.2));
      const eli = A.show('eli', -0.3, 0, -1.08);
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [lerp(0.5, 0.62, pick), lerp(1.68, 1.95, pick)], armL: [0.36, 1.2], head: 0.05 + 0.06 * pick } }));
      if (pick > 0.4) eli.setProp('R', { name: 'phone', dy: 12, dx: -10, rot: 0.15 });
      face(eli, t > tOffer - 0.3 ? 'surprised' : 'tired', pi, null, t, 0.3);
      A.ov((g) => {
        const grow = smooth(seg(t, tOffer - 0.15, tOffer + 0.45)) * (1 - smooth(seg(t, tRef + 0.15, tRef + 0.55)));
        if (grow > 0.01) bubble(g, 770, 460, 150, grow, offerContent, [480, 660]);
      });
    }
  });
  SHOTS.push({
    t0: 186.5, t1: 191.2, set: 'apt', name: 'P8d hihintayin kita',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.24, 1.45, 0.98, -0.3, 1.43, -1.0, 30], [4.7, -0.28, 1.45, 0.82, -0.3, 1.44, -1.0, 28.5]]);
      const eli = A.show('eli', -0.3, 0, -1.08);
      const shake = t < 190.3 ? 0.055 * Math.sin((t - 186.5) * 5.2) : 0;
      eli.setPose(poseSit(t, 0.3, { pose: { armR: [0.34, 1.2], armL: [0.34, 1.2], head: -0.02 + shake } }));
      face(eli, 'tender', pi, 'Eli', t, 0.3);
      A.ov((g) => {
        const grow = smooth(seg(t, 186.9, 187.4)) * (1 - smooth(seg(t, 190.0, 190.4)));
        if (grow > 0.01) bubble(g, 800, 470, 140, grow, heartsContent, [640, 740]);
      });
    }
  });
  SHOTS.push({
    t0: 191.2, t1: p1, set: 'apt', name: 'P8e quiet pull back',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.1, 1.32, 1.8, -0.2, 1.06, -1.0, 36], [4.95, 0.2, 1.62, 3.0, -0.25, 1.12, -1.0, 39]]);
      const eli = deskEli(A, t, { pencil: false, pose: { armR: [0.3, 1.15], armL: [0.3, 1.15], head: 0.06 } });
      face(eli, t > 192.3 ? 'sad' : 'tender', pi, null, t, 0.3);
      A.ov((g) => { const a = smooth(seg(lt, 2.2, dur - 0.25)) * 0.35; g.fillStyle = `rgba(4,6,16,${a.toFixed(3)})`; g.fillRect(0, 0, 1080, 1920); });
      A.fade(smooth(seg(lt, dur - 0.55, dur - 0.08)) * 0.9);
    }
  });
}

// ===================== P9 MIA DORM NIGHT (196.15-220.44) =====================
{
  const pi = 8, p0 = P(8).start, p1 = P(8).end;
  const MX = -0.55;
  SHOTS.push({
    t0: p0, t1: 202.0, set: 'dorm', name: 'P9a dorm wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.45, 1.55, 4.1, -0.25, 1.05, -1.3, 39], [5.85, 0.22, 1.38, 3.65, -0.3, 1.05, -1.3, 37.5]]);
      const mia = A.show('mia', MX, 0, -0.84);
      mia.setPose(poseSit(t, 1.1, { bobY: -67, pose: { armL: [0.42, 1.7], armR: [0.42, 1.7], head: -0.05 + 0.02 * Math.sin(t * 1.2) } }));
      face(mia, t > 199 ? 'worried' : 'sad', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 202.0, t1: 208.6, set: 'dorm', name: 'P9b chest pain',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.38, 1.34, 1.62, -0.5, 1.16, -1.0, 34], [6.6, -0.44, 1.36, 1.28, -0.5, 1.19, -1.0, 32]]);
      const pain = 0.5 + 0.5 * Math.sin(t * 2.1);
      const mia = A.show('mia', MX, 0, -0.84);
      const tr = 0.035 * Math.sin(t * 26);
      mia.setPose(poseSit(t, 1.1, { bobY: -67 + 2 * Math.sin(t * 2.4), pose: { armL: [0.46, 1.78 + tr], armR: [0.46, 1.78 - tr], head: -0.08 + 0.04 * Math.sin(t * 1.3), torso: 0.035 * Math.sin(t * 2.1), lean: -0.03 + 0.025 * Math.sin(t * 1.7) } }));
      face(mia, pain > 0.6 ? 'scared' : 'worried', pi, null, t, 0.62, { tf: t * 0.7 % 1 });
    }
  });
  SHOTS.push({
    t0: 208.6, t1: 214.3, set: 'dorm', name: 'P9c pills',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.16, 1.08, 0.82, -0.5, 1.0, -1.0, 33], [5.7, -0.28, 1.1, 0.66, -0.5, 1.02, -1.0, 31]]);
      const tTab = W(pi, 'tabletas'), tIn = W(pi, 'iniinom');
      const take = pulse(t, tIn - 0.1, tIn + 1.5, 0.45, 0.5);
      const tr = 0.03 * Math.sin(t * 30);
      const mia = A.show('mia', MX, 0, -0.84);
      mia.setPose(poseSit(t, 1.1, { bobY: -67, pose: { armL: [0.34, 1.42], armR: [lerp(0.36, 0.52, take) + tr, lerp(1.45, 2.16, take)], head: -0.04 + 0.1 * take } }));
      if (take > 0.55) mia.setProp('L', { name: 'bottle', dy: 10, dx: 6, rot: 0.1 });
      else if (t > tTab - 0.4) mia.setProp('L', { name: 'bottle', dy: 6, dx: 6, rot: 0.08 });
      face(mia, take > 0.5 ? 'tired' : 'sad', pi, null, t, 0.62);
    }
  });
  SHOTS.push({
    t0: 214.3, t1: p1, set: 'dorm', name: 'P9d sana gumaling',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.42, 1.46, 0.62, -0.5, 1.44, -1.0, 30], [6.14, -0.5, 1.46, 0.3, -0.5, 1.44, -1.0, 28]]);
      const mia = A.show('mia', MX, 0, -0.84);
      mia.setPose(poseSit(t, 1.1, { bobY: -67, pose: { armL: [0.44, 1.78], armR: [0.44, 1.78], head: -0.06 + 0.02 * Math.sin(t * 1.3), torso: 0.02 * Math.sin(t * 1.6) } }));
      face(mia, 'crying', pi, 'Mia', t, 0.62, { tears: true, tf: (t * 0.6) % 1 });
      A.fade(smooth(seg(lt, dur - 0.5, dur - 0.06)) * 0.9);
    }
  });
}

// ===================== P10 CLINIC DAY (220.44-247.10) =====================
{
  const pi = 9, p0 = P(9).start, p1 = P(9).end;
  SHOTS.push({
    t0: p0, t1: 225.5, set: 'clinic', name: 'P10a clinic wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.25, 1.62, 4.25, -0.05, 1.12, -0.2, 39], [5.06, -0.15, 1.45, 3.75, -0.05, 1.12, -0.2, 37.5]]);
      const doc = A.show('doc', 0.45, 0, -1.2);
      doc.setPose(poseSit(t, 0.4, { pose: { armL: [0.52, 1.55], armR: [0.34, 1.15], head: 0.04 } }));
      doc.setProp('L', { name: 'testpaper', dy: 22, dx: 6, rot: 0.06 });
      face(doc, 'tired', pi, null, t, 0.47);
      const mia = A.show('mia', -0.45, 0, 0.55);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.26, 0.86], armR: [0.26, 0.86], head: -0.05 } }));
      face(mia, 'worried', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.3)));
    }
  });
  SHOTS.push({
    t0: 225.5, t1: 233.2, set: 'clinic', name: 'P10b doc speaks',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.76, 1.36, 1.95, 0.45, 1.22, -1.2, 33], [7.7, 0.56, 1.38, 1.6, 0.45, 1.25, -1.2, 31]]);
      const doc = A.show('doc', 0.45, 0, -1.2);
      doc.setPose(poseSit(t, 0.4, { pose: { armL: [0.52, 1.55], armR: [0.36 + 0.08 * Math.sin(t * 2.6), 1.2], head: 0.04 + 0.02 * Math.sin(t * 1.4) } }));
      doc.setProp('L', { name: 'testpaper', dy: 22, dx: 6, rot: 0.06 });
      face(doc, t > W(pi, 'operasyon') ? 'sad' : 'tired', pi, 'Doc', t, 0.47);
    }
  });
  SHOTS.push({
    t0: 233.2, t1: 236.6, set: 'clinic', name: 'P10c magkano po',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.3, 1.44, 2.45, -0.45, 1.42, 0.55, 30], [3.4, -0.34, 1.44, 2.12, -0.45, 1.42, 0.55, 28.5]]);
      A.hide('doc');
      const mia = A.show('mia', -0.45, 0, 0.55);
      const tr = 0.02 * Math.sin(t * 24);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.3 + tr, 1.06], armR: [0.3 - tr, 1.06], head: -0.05, torso: 0.01 * Math.sin(t * 1.6) } }));
      face(mia, 'worried', pi, 'Mia', t, 0.62);
    }
  });
  SHOTS.push({
    t0: 236.6, t1: 240.4, set: 'clinic', name: 'P10d doc silence',
    run(lt, t, u, dur, A) {
      A.cam(0.62, 1.44, 1.0, 0.45, 1.43, -1.2, 29.5);
      A.hide('mia');
      const doc = A.show('doc', 0.45, 0, -1.2);
      doc.setPose(poseSit(t, 0.4, { pose: { armL: [0.4, 1.15], armR: [0.34, 1.05], head: 0.07 } }));
      face(doc, 'sad', pi, null, t, 0.47);
    }
  });
  SHOTS.push({
    t0: 240.4, t1: p1, set: 'clinic', name: 'P10e mia understands',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.3, 1.44, 2.4, -0.45, 1.42, 0.55, 30], [6.7, -0.42, 1.44, 2.0, -0.45, 1.42, 0.55, 28]]);
      A.hide('doc');
      const mia = A.show('mia', -0.45, 0, 0.55);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.34, 1.16], armR: [0.34, 1.16], head: -0.07 + 0.02 * Math.sin(t * 1.1), torso: 0.015 * Math.sin(t * 1.5) } }));
      const closed = t > 243.0 && t < 244.4;
      face(mia, closed ? 'cryclosed' : 'sad', pi, null, t, 0.62, { tears: t > 242.6 });
      A.fade(smooth(seg(lt, dur - 0.5, dur - 0.06)) * 0.9);
    }
  });
}

// ===================== P11 ER OUTSIDE NIGHT RAIN (247.10-273.15) =====================
{
  const pi = 10, p0 = P(10).start, p1 = P(10).end;
  const erGirls = (A, t, o = {}) => {
    const mia = A.show('mia', 0.42, 0, -1.35);
    mia.setPose(poseStand(t, 1.1, { pose: Object.assign({ armL: [0.32, 1.4], armR: [0.32, 1.4], head: -0.05 + 0.02 * Math.sin(t * 1.1), lean: 0.02 }, o.mia || {}) }));
    face(mia, o.miaFace || 'sad', pi, o.miaTalk ? 'Mia' : null, t, 0.62, { tears: !!o.miaTears });
    const bea = A.show('bea', 1.12, 0, -1.62);
    bea.setPose(poseStand(t, 1.7, { pose: Object.assign({ armL: [0.72, 0.95], armR: [0.14, 0.3], head: -0.04, lean: 0.04 }, o.bea || {}) }));
    face(bea, 'sad', pi, null, t, 0.81);
    return { mia, bea };
  };
  SHOTS.push({
    t0: p0, t1: 253.6, set: 'er', name: 'P11a ER wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.45, 1.55, 5.5, 0.1, 1.45, -1.3, 40], [6.5, 0.3, 1.38, 4.6, 0.1, 1.3, -1.0, 37]]);
      A.rain(0.5, false);
      const wa = 1 - smooth(seg(lt, 2.6, 3.4));
      const ex = lerp(-1.45, -0.62, easeOut(seg(lt, 0.2, 3.2)));
      const eli = A.show('eli', ex, 0, 0.8);
      eli.setPose(mixPose(poseStand(t, 0.3), poseWalk(t, { speed: 1.3, bob: 8, armAmp: 0.18 }), wa));
      face(eli, t > W(pi, 'nakita') ? 'surprised' : 'neutral', pi, null, t, 0.3);
      erGirls(A, t, { miaFace: 'tired' });
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 253.6, t1: 258.2, set: 'er', name: 'P11b Eli asks',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.42, 1.45, 2.85, -0.62, 1.42, 0.8, 32], [4.6, -0.48, 1.45, 2.4, -0.62, 1.43, 0.8, 30]]);
      A.rain(0.5, false);
      const eli = A.show('eli', -0.62, 0, 0.8);
      eli.setPose(poseStand(t, 0.3, { pose: { armR: [0.55 + 0.08 * Math.sin(t * 2.6), 1.35], armL: [0.14, 0.4], head: 0.05 } }));
      face(eli, 'worried', pi, 'Eli', t, 0.3);
      erGirls(A, t, { miaFace: 'tired' });
    }
  });
  SHOTS.push({
    t0: 258.2, t1: 264.9, set: 'er', name: 'P11c Mia lies',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.62, 1.38, 1.5, 0.72, 1.3, -1.42, 35], [6.7, 0.5, 1.38, 1.25, 0.7, 1.32, -1.42, 33.5]]);
      A.rain(0.5, false);
      A.hide('eli');
      const fake = smooth(seg(t, W(pi, 'okay') - 0.2, W(pi, 'okay') + 0.4));
      const g = erGirls(A, t, { miaFace: fake > 0.4 ? 'smile' : 'worried', miaTalk: true, mia: { armL: [0.32, 1.4], armR: [lerp(0.32, 0.5, fake), lerp(1.4, 1.1, fake)], head: -0.04 } });
      g.bea.setPose(poseStand(t, 1.7, { pose: { armL: [0.72, 0.95], armR: [0.14, 0.3], head: 0.06 } }));
    }
  });
  SHOTS.push({
    t0: 264.9, t1: 269.4, set: 'er', name: 'P11d Eli conflicted',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.5, 1.45, 2.62, -0.62, 1.43, 0.8, 30], [4.5, -0.56, 1.45, 2.18, -0.62, 1.44, 0.8, 28.5]]);
      A.rain(0.5, false);
      const eli = A.show('eli', -0.62, 0, 0.8);
      eli.setPose(poseStand(t, 0.3, { pose: { armR: [0.26, 0.9], armL: [0.12, 0.35], head: -0.02 + 0.03 * Math.sin(t * 1.6) } }));
      face(eli, 'sad', pi, null, t, 0.3);
      A.hide('mia'); A.hide('bea');
    }
  });
  SHOTS.push({
    t0: 269.4, t1: p1, set: 'er', name: 'P11e mag-ingat ka',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.22, 1.38, 4.55, 0.16, 1.28, -0.35, 38], [3.75, 0.18, 1.34, 4.25, 0.16, 1.28, -0.35, 37]]);
      A.rain(0.55, false);
      const leave = smooth(seg(t, 272.35, 273.1));
      const eli = A.show('eli', -0.62, 0, 0.8);
      eli.setPose(mixPose(Object.assign(poseStand(t, 0.3), { armL: [0.12, 0.35], armR: [0.14, 0.4], head: -0.04 }), poseWalk(t, { speed: 1.3, bob: 8, armAmp: 0.15 }), leave));
      face(eli, leave > 0.2 ? 'sad' : 'tender', pi, 'Eli', t, 0.3);
      erGirls(A, t, { miaFace: 'sad', miaTears: true });
      A.fade(smooth(seg(lt, dur - 0.35, dur - 0.06)) * 0.8);
    }
  });
}

// ===================== P12 HOSPITAL CORRIDOR NIGHT (273.15-293.83) =====================
{
  const pi = 11, p0 = P(11).start, p1 = P(11).end;
  const mx = 1.25, mz = 1.15;
  SHOTS.push({
    t0: p0, t1: 279.6, set: 'hosp_corridor', name: 'P12a alone wide',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, -0.6, 1.48, 4.0, 1.05, 1.05, 0.2, 40], [6.45, -0.25, 1.4, 3.55, 1.1, 1.05, 0.5, 38.5]]);
      const mia = A.show('mia', mx, 0, mz);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.5, 1.42 + 0.03 * Math.sin(t * 1.6)], armR: [0.42, 1.35], head: -0.05 + 0.02 * Math.sin(t * 1.1), torso: 0.02 * Math.sin(t * 1.3) } }));
      mia.setProp('L', { name: 'testpaper', dy: 34, dx: 10, rot: 0.12 });
      face(mia, 'sad', pi, null, t, 0.62);
      A.fade(1 - smooth(seg(lt, 0, 0.32)));
    }
  });
  SHOTS.push({
    t0: 279.6, t1: 285.6, set: 'hosp_corridor', name: 'P12b results',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 0.72, 1.34, 3.05, 1.22, 1.18, 1.15, 34], [6.0, 0.86, 1.34, 2.65, 1.25, 1.2, 1.15, 32.5]]);
      const mia = A.show('mia', mx, 0, mz);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.5, 1.42 + 0.03 * Math.sin(t * 1.6)], armR: [0.42, 1.35], head: -0.06 + 0.02 * Math.sin(t * 1.1), torso: 0.02 * Math.sin(t * 1.3) } }));
      mia.setProp('L', { name: 'testpaper', dy: 34, dx: 10, rot: 0.12 });
      const closed = t > 282.2 && t < 283.4;
      face(mia, closed ? 'cryclosed' : 'crying', pi, null, t, 0.62, { tears: true, tf: (t * 0.5) % 1 });
    }
  });
  SHOTS.push({
    t0: 285.6, t1: p1, set: 'hosp_corridor', name: 'P12c what if',
    run(lt, t, u, dur, A) {
      A.key(lt, [[0, 1.02, 1.45, 2.42, 1.25, 1.44, 1.15, 30], [8.23, 1.12, 1.46, 2.05, 1.25, 1.44, 1.15, 28.5]]);
      const mia = A.show('mia', mx, 0, mz);
      mia.setPose(poseSit(t, 1.1, { pose: { armL: [0.44, 1.5], armR: [0.44, 1.5], head: -0.06 + 0.02 * Math.sin(t * 1.2), torso: 0.02 * Math.sin(t * 1.5) } }));
      face(mia, 'crying', pi, 'Mia', t, 0.62, { tears: true, tf: (t * 0.55) % 1 });
      A.ov((g) => {
        const grow = smooth(seg(t, 286.4, 287.0)) * (1 - smooth(seg(t, 292.6, 293.3)));
        if (grow > 0.01) { const pr = A.proj(mx, 1.74, mz); bubble(g, 250, 440, 162, grow, (c) => miniEli(c), [Math.min(420, pr.x - 150), Math.min(700, pr.y - 10)]); }
      });
      A.fade(smooth(seg(lt, dur - 0.5, dur - 0.06)) * 0.9);
    }
  });
}
