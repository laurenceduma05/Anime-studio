// 20s camera showcase for "Kape at Buwan" Ep1: 7 shots, orbit rig + impact zoom & trauma shake.
// Times must stay contiguous and end at timing.json total.
import { SHOTS } from '/engine/js/timing.js';
import { PROJECT } from '/engine/js/project.js';
import { poseStand, poseWalk, mixPose, blinkAt } from '/engine/js/rig.js';
import { clamp01, lerp, seg, smooth, backOut } from '/engine/js/util.js';
import { titleText, floatHearts, sparkle, ringGlow } from '/engine/js/fx.js';

const TITLE = () => String(PROJECT.series || 'NEW SERIES').toUpperCase();
const FILL = () => PROJECT.titleFill || '#ffd84a';
function face(a, expr, t, seed = 0.3) { a.face(expr, 0, blinkAt(t, seed)); }

function fireflies(g, t, n, alpha) {
  for (let i = 0; i < n; i++) {
    const x = ((i * 173 + 40) % 1080) + Math.sin(t * 0.7 + i * 1.7) * 60 + Math.sin(t * 0.23 + i) * 30;
    const y = 360 + ((i * 97) % 900) + Math.cos(t * 0.5 + i * 2.3) * 45;
    const tw = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.3);
    sparkle(g, x, y, 10 + 9 * tw, alpha * (0.25 + 0.7 * tw), i % 3 ? '#fff2a0' : '#ffd6e6');
  }
}

// ---- 1. title card: crane down from high wide into the sun (0 - 2.8s) ----
SHOTS.push({
  t0: 0, t1: 2.8, set: 'stage_dawn', name: 'title crane',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, 0.35, 1.7, 0.15, -0.48, 0.36, 7.8, 42, 0.03],
      [2.8, 0.0, 1.14, 0.3, 0.03, 0.10, 5.2, 35, 0],
    ]);
    A.fade(1 - smooth(seg(lt, 0, 0.5)));
    A.ov((g) => {
      const a = smooth(seg(lt, 0.15, 0.6)) * (1 - smooth(seg(lt, 2.35, 2.75)));
      const sc = 0.86 + 0.14 * backOut(clamp01((lt - 0.05) / 0.55));
      g.globalAlpha = a;
      titleText(g, TITLE(), 540, 780, 150, { scale: sc, maxW: 920, fill: FILL(), stroke: '#161320', lw: 22, shadow: 'rgba(0,0,0,0.55)', shY: 14 });
      titleText(g, 'EPISODE ' + (PROJECT.episode || 1), 540, 960, 66, { maxW: 720, fill: '#ffffff', stroke: '#161320', lw: 12, shadow: 'rgba(0,0,0,0.5)', shY: 8 });
    });
  }
});

// ---- 2. dawn tracking walk: low-angle orbit follows both heroes across, hair + clothes in the wind (2.8 - 6.4s) ----
const walkX = (lt) => lerp(-1.75, 0.25, smooth(seg(lt, 0.25, 3.0)));
const miaWalkX = (lt) => walkX(lt) - 0.72;
SHOTS.push({
  t0: 2.8, t1: 6.4, set: 'stage_dawn', name: 'dawn tracking walk',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, walkX(0) - 0.36, 0.98, 0.35, -0.26, -0.06, 6.6, 38.5, -0.015],
      [1.4, walkX(1.4) - 0.36, 0.92, 0.35, -0.12, -0.03, 6.2, 37, -0.008],
      [2.9, walkX(2.9) - 0.36, 0.90, 0.35, 0.05, 0.01, 5.8, 36, 0],
      [3.6, -0.04, 0.92, 0.35, 0.12, 0.03, 5.6, 36, 0],
    ]);
    const wa = 1 - smooth(seg(lt, 2.95, 3.45));
    const eli = A.show('eli', walkX(lt), 0, 0.4);
    eli.setPose(mixPose(poseStand(t, 0.3), poseWalk(t, { speed: 1.12, legAmp: 0.38, bob: 12, lean: -0.025, wind: 1.1, windSeed: 0.3 }), wa));
    face(eli, lt < 1.7 ? 'smile' : 'happy', t, 0.3);
    const mia = A.show('mia', miaWalkX(lt), 0, 0.55);
    mia.setPose(mixPose(poseStand(t, 1.1), poseWalk(t, { speed: 1.12, phase: 1.0, legAmp: 0.34, bob: 10, lean: -0.018, wind: 1.15, windSeed: 1.1 }), wa));
    face(mia, lt < 1.9 ? 'smile' : 'happy', t, 0.62);
    A.ov((g) => fireflies(g, t, 14, 0.5));
    A.fade(1 - smooth(seg(lt, 0, 0.4)));
  }
});

// ---- 3. hero close-up: 3/4 orbit in, cup raise (6.4 - 8.8s) ----
SHOTS.push({
  t0: 6.4, t1: 8.8, set: 'stage_dawn', name: 'hero close-up orbit',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, 0.24, 1.42, 0.42, 0.40, 0.05, 3.95, 33, -0.02],
      [2.4, 0.27, 1.38, 0.42, 0.12, 0.03, 3.55, 32, 0],
    ]);
    A.shake(0.15);
    const r = smooth(seg(lt, 0.7, 1.6)) * (1 - 0.1 * smooth(seg(lt, 1.9, 2.4)));
    const eli = A.show('eli', 0.22, 0, 0.42);
    eli.setPose(poseStand(t, 0.3, { pose: {
      head: 0.05 * Math.sin(t * 1.1) - 0.05 * (1 - smooth(seg(lt, 0.2, 0.9))),
      armR: [0.1 + 0.42 * r, 0.16 - 2.25 * r],
    } }));
    eli.setProp('R', { name: 'cup', dy: 10, dx: 4, rot: -2.3 * r });
    face(eli, lt < 0.8 ? 'smile' : 'happy', t, 0.3);
    A.ov((g) => {
      fireflies(g, t, 10, 0.5);
      if (lt > 0.8) {
        const pr = A.proj(0.66, 1.52, 0.42);
        sparkle(g, pr.x + 70, pr.y - 40, 28 * smooth(seg(lt, 0.8, 1.3)), 0.95, '#fff2a0');
        sparkle(g, pr.x - 40, pr.y - 70, 18 * smooth(seg(lt, 0.8, 1.3)), 0.85, '#ffe37a');
      }
    });
    A.fade(1 - smooth(seg(lt, 0, 0.3)));
  }
});

// ---- 4. night reveal: crane down from the moon to the wide two-shot (8.8 - 11.6s) ----
SHOTS.push({
  t0: 8.8, t1: 11.6, set: 'stage_night', name: 'night reveal crane',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, 0.55, 3.2, -2.4, 0.32, -0.14, 4.6, 40, 0.025],
      [0.7, 0.22, 2.1, -0.5, 0.16, -0.01, 5.7, 38, 0.01],
      [1.35, 0.02, 1.10, 0.45, 0.0, 0.07, 6.5, 36, 0],
      [2.8, 0.02, 1.08, 0.45, -0.03, 0.08, 6.4, 36, 0],
    ]);
    const eli = A.show('eli', -0.36, 0, 0.45);
    const wave = smooth(seg(lt, 1.5, 2.1));
    eli.setPose(poseStand(t, 0.3, { pose: { head: 0.04 * Math.sin(t * 1.1), armR: [0.12 + 1.5 * wave + 0.12 * Math.sin(t * 7) * wave, 0.2 + 0.2 * wave] } }));
    face(eli, 'tender', t, 0.3);
    const mia = A.show('mia', 0.44, 0, 0.55);
    mia.setPose(poseStand(t, 1.1, { pose: { head: -0.04 * Math.sin(t * 1.1), armL: [0.14, 0.6], armR: [0.14, 0.6] } }));
    face(mia, 'happy', t, 0.62);
    A.ov((g) => {
      fireflies(g, t, 18, 0.8);
      floatHearts(g, t, 10.4, 6, 540, 1020, 36, '#ff6a8a', 2.4);
    });
    A.fade(1 - smooth(seg(lt, 0, 0.25)));
  }
});

// ---- 5. cup clink close-up: 3/4 low two-shot, impact zoom + trauma shake (11.6 - 14.0s) ----
SHOTS.push({
  t0: 11.6, t1: 14.0, set: 'stage_night', name: 'cup clink impact',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, 0.06, 1.48, 0.5, 0.30, 0.03, 4.8, 36, 0.012],
      [1.1, 0.06, 1.50, 0.5, 0.06, 0.05, 4.6, 35, 0],
      [2.4, 0.06, 1.50, 0.5, -0.12, 0.07, 4.4, 35, 0],
    ]);
    const up = smooth(seg(lt, 0.15, 1.05)) * (1 - 0.4 * smooth(seg(lt, 1.6, 2.3)));
    const hit = smooth(seg(lt, 1.06, 1.14)) * (1 - smooth(seg(lt, 1.14, 1.9)));
    const eli = A.show('eli', -0.34, 0, 0.45);
    eli.setPose(poseStand(t, 0.3, { pose: {
      torso: 0.03 * up, head: 0.035 * Math.sin(t * 1.2) - 0.03 * up,
      armR: [0.1 + 0.8 * up + 0.05 * hit, 0.16 - 2.36 * up - 0.06 * hit],
    } }));
    eli.setProp('R', { name: 'cup', dy: 16, dx: 0, rot: -3.1 * up });
    face(eli, lt > 1.0 ? 'happy' : 'smile', t, 0.3);
    const mia = A.show('mia', 0.42, 0, 0.55);
    mia.setPose(poseStand(t, 1.1, { pose: {
      torso: -0.03 * up, head: -0.035 * Math.sin(t * 1.2) + 0.03 * up,
      armL: [0.1 + 0.8 * up + 0.05 * hit, 0.16 + 2.84 * up + 0.06 * hit],
    } }));
    mia.setProp('L', { name: 'cupGreen', dy: 16, dx: 0, rot: -3.1 * up });
    face(mia, lt > 1.0 ? 'happy' : 'smile', t, 0.62);
    // impact: quick punch-in on the cups, white flash, trauma shake decaying
    const pr = A.proj(0.04, 1.46, 0.5);
    const punch = smooth(seg(lt, 1.08, 1.2)) * (1 - smooth(seg(lt, 1.24, 1.95)));
    A.zoom(1 + 0.05 * punch, pr.x, pr.y);
    A.flash(0.24 * smooth(seg(lt, 1.08, 1.15)) * (1 - smooth(seg(lt, 1.15, 1.5))));
    A.shake(0.62 * hit);
    A.ov((g) => {
      fireflies(g, t, 14, 0.7);
      if (hit > 0.02) {
        ringGlow(g, pr.x, pr.y, 70 + 130 * smooth(seg(lt, 1.1, 1.6)), hit * 0.95, '#ffe9a0');
        sparkle(g, pr.x - 70, pr.y - 60, 30 * hit, hit, '#fff4b8');
        sparkle(g, pr.x + 90, pr.y - 30, 24 * hit, hit, '#fff4b8');
        floatHearts(g, t, 12.8, 4, 540, 1040, 44, '#ff8aa0', 2.0);
      }
    });
    A.fade(1 - smooth(seg(lt, 0, 0.25)));
  }
});

// ---- 6. night orbit: slow sweep around both, wave (14.0 - 16.8s) ----
SHOTS.push({
  t0: 14.0, t1: 16.8, set: 'stage_night', name: 'night orbit sweep',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, 0.0, 1.05, 0.5, -0.40, 0.04, 6.2, 38, 0],
      [2.8, 0.0, 1.00, 0.5, 0.28, 0.13, 5.7, 36, 0],
    ]);
    const eli = A.show('eli', -0.38, 0, 0.45);
    eli.setPose(poseStand(t, 0.3, { pose: { head: 0.04 * Math.sin(t * 1.1), armR: [1.75 + 0.16 * Math.sin(t * 7), 0.3] } }));
    face(eli, 'happy', t, 0.3);
    const mia = A.show('mia', 0.46, 0, 0.55);
    mia.setPose(poseStand(t, 1.1, { pose: { head: -0.04 * Math.sin(t * 1.1), armL: [0.14, 0.6], armR: [0.14, 0.6] } }));
    face(mia, 'happy', t, 0.62);
    A.ov((g) => {
      fireflies(g, t, 22, 0.85);
      floatHearts(g, t, 14.4, 5, 540, 1020, 44, '#ff6a8a', 2.2);
    });
    A.fade(1 - smooth(seg(lt, 0, 0.25)));
    A.fade(smooth(seg(lt, dur - 0.35, dur - 0.02)) * 0.85);
  }
});

// ---- 7. end card: slow orbit push-in with next episode tease (16.8 - 20.0s) ----
SHOTS.push({
  t0: 16.8, t1: 20.0, set: 'stage_night', name: 'end card orbit',
  run(lt, t, u, dur, A) {
    A.orbit(lt, [
      [0, 0.0, 2.02, 0.2, 0.24, 0.12, 6.75, 38, 0],
      [3.2, 0.0, 1.92, 0.2, -0.10, 0.16, 6.1, 36, 0],
    ]);
    const eli = A.show('eli', -0.42, 0, 0.4);
    eli.setPose(poseStand(t, 0.3, { pose: { head: 0.03 * Math.sin(t * 1.1), armR: [1.75 + 0.12 * Math.sin(t * 6), 0.3] } }));
    face(eli, 'happy', t, 0.3);
    const mia = A.show('mia', 0.48, 0, 0.5);
    mia.setPose(poseStand(t, 1.1, { pose: { head: -0.03 * Math.sin(t * 1.1), armL: [0.14, 0.6], armR: [0.14, 0.6] } }));
    face(mia, 'happy', t, 0.62);
    A.ov((g) => {
      fireflies(g, t, 16, 0.7);
      const a1 = smooth(seg(lt, 0.15, 0.75));
      g.globalAlpha = a1;
      titleText(g, TITLE(), 540, 250, 136, { maxW: 900, fill: FILL(), stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
      titleText(g, 'EPISODE ' + (PROJECT.episode || 1), 540, 385, 58, { maxW: 600, fill: '#ffffff', stroke: '#12101e', lw: 11 });
      g.globalAlpha = 1;
      const a2 = smooth(seg(lt, 0.75, 1.3));
      if (a2 > 0.01) {
        g.globalAlpha = a2;
        const sc = 0.9 + 0.1 * backOut(clamp01((lt - 0.75) / 0.6));
        titleText(g, 'ABANGAN', 540, 820, 66, { scale: sc, maxW: 700, fill: '#ffffff', stroke: '#12101e', lw: 12 });
        titleText(g, 'EPISODE ' + (PROJECT.nextEpisode || ((PROJECT.episode || 1) + 1)), 540, 970, 128, { scale: sc, maxW: 900, fill: FILL(), stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
        titleText(g, String(PROJECT.nextTitle || '').toUpperCase(), 540, 1110, 88, { scale: sc, maxW: 920, fill: '#ffffff', stroke: '#12101e', lw: 14 });
      }
      g.globalAlpha = 1;
    });
    A.fade(1 - smooth(seg(lt, 0, 0.4)));
    A.fade(smooth(seg(lt, dur - 0.7, dur - 0.05)) * 0.96);
  }
});
