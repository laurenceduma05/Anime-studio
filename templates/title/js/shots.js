// Starter shots for a new Anim Studio title: title card -> dawn walk -> night two-shot -> end card (12s).
// Times must stay contiguous and end at timing.json total. Add your own SHOTS.push({...}) entries freely.
import { SHOTS } from '/engine/js/timing.js';
import { PROJECT } from '/engine/js/project.js';
import { poseStand, poseWalk, mixPose, blinkAt } from '/engine/js/rig.js';
import { clamp01, lerp, seg, smooth, backOut } from '/engine/js/util.js';
import { titleText, floatHearts, sparkle } from '/engine/js/fx.js';

const TITLE = () => String(PROJECT.series || 'NEW SERIES').toUpperCase();
const FILL = () => PROJECT.titleFill || '#ffd84a';

function face(a, expr, t, seed = 0.3) { a.face(expr, 0, blinkAt(t, seed)); }

// ---- 1. title card (0 - 2.8s) ----
SHOTS.push({
  t0: 0, t1: 2.8, set: 'stage_dawn', name: 'title',
  run(lt, t, u, dur, A) {
    A.key(lt, [[0, 0.9, 2.2, 7.8, 0, 1.6, -1.0, 42], [2.8, 0.0, 1.35, 6.2, 0, 1.05, 0.3, 38]]);
    A.fade(1 - smooth(seg(lt, 0, 0.45)));
    A.ov((g) => {
      const a = smooth(seg(lt, 0.1, 0.55)) * (1 - smooth(seg(lt, 2.35, 2.75)));
      const sc = 0.86 + 0.14 * backOut(clamp01((lt - 0.05) / 0.55));
      g.globalAlpha = a;
      titleText(g, TITLE(), 540, 780, 150, { scale: sc, maxW: 920, fill: FILL(), stroke: '#161320', lw: 22, shadow: 'rgba(0,0,0,0.55)', shY: 14 });
      titleText(g, 'EPISODE ' + (PROJECT.episode || 1), 540, 960, 66, { maxW: 720, fill: '#ffffff', stroke: '#161320', lw: 12, shadow: 'rgba(0,0,0,0.5)', shY: 8 });
    });
  }
});

// ---- 2. dawn: hero walks in (2.8 - 6.4s) ----
SHOTS.push({
  t0: 2.8, t1: 6.4, set: 'stage_dawn', name: 'walk in',
  run(lt, t, u, dur, A) {
    A.key(lt, [[0, 0.0, 1.3, 6.5, 0, 1.05, 0.3, 38], [3.6, 0.15, 1.25, 5.9, -0.05, 1.0, 0.3, 37]]);
    const wx = lerp(-1.75, 0.15, smooth(seg(lt, 0.25, 2.6)));
    const wa = 1 - smooth(seg(lt, 2.5, 3.05));
    const eli = A.show('eli', wx, 0, 0.4);
    eli.setPose(mixPose(poseStand(t, 0.3), poseWalk(t, { speed: 1.12, legAmp: 0.38, bob: 12, lean: -0.025 }), wa));
    face(eli, lt < 1.4 ? 'smile' : 'happy', t, 0.3);
    A.fade(1 - smooth(seg(lt, 0, 0.35)));
  }
});

// ---- 3. night: two characters + hearts (6.4 - 9.4s) ----
SHOTS.push({
  t0: 6.4, t1: 9.4, set: 'stage_night', name: 'two shot',
  run(lt, t, u, dur, A) {
    A.key(lt, [[0, 0.0, 1.3, 6.3, 0, 1.05, 0.3, 38], [3.0, 0.0, 1.2, 5.6, 0, 1.05, 0.3, 36]]);
    const eli = A.show('eli', -0.36, 0, 0.45);
    eli.setPose(poseStand(t, 0.3, { pose: { head: 0.04 * Math.sin(t * 1.1) } }));
    face(eli, 'tender', t, 0.3);
    const mia = A.show('mia', 0.44, 0, 0.55);
    mia.setPose(poseStand(t, 1.1, { pose: { head: -0.04 * Math.sin(t * 1.1), armL: [0.14, 0.6], armR: [0.14, 0.6] } }));
    face(mia, 'happy', t, 0.62);
    A.ov((g) => {
      floatHearts(g, t, 6.8, 8, 540, 980, 34, '#ff6a8a', 2.4);
      const sp = 0.5 + 0.5 * Math.sin(t * 3);
      sparkle(g, 790, 880, 34 + 10 * sp, 0.9, '#fff2a0');
      sparkle(g, 250, 760, 26 + 8 * (1 - sp), 0.8, '#fff2a0');
    });
    A.fade(1 - smooth(seg(lt, 0, 0.35)));
  }
});

// ---- 4. end card / next episode tease (9.4 - 12.0s) ----
SHOTS.push({
  t0: 9.4, t1: 12.0, set: 'stage_night', name: 'end card',
  run(lt, t, u, dur, A) {
    A.key(lt, [[0, 0.0, 1.5, 6.6, 0, 1.5, -1.0, 40], [2.6, 0.0, 1.5, 6.0, 0, 1.5, -1.0, 38]]);
    A.ov((g) => {
      const a1 = smooth(seg(lt, 0.1, 0.7));
      g.globalAlpha = a1;
      titleText(g, TITLE(), 540, 300, 136, { maxW: 900, fill: FILL(), stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
      titleText(g, 'EPISODE ' + (PROJECT.episode || 1), 540, 440, 58, { maxW: 600, fill: '#ffffff', stroke: '#12101e', lw: 11 });
      g.globalAlpha = 1;
      const a2 = smooth(seg(lt, 0.7, 1.25));
      if (a2 > 0.01) {
        g.globalAlpha = a2;
        const sc = 0.9 + 0.1 * backOut(clamp01((lt - 0.7) / 0.6));
        titleText(g, 'ABANGAN', 540, 1010, 66, { scale: sc, maxW: 700, fill: '#ffffff', stroke: '#12101e', lw: 12 });
        titleText(g, 'EPISODE ' + (PROJECT.nextEpisode || ((PROJECT.episode || 1) + 1)), 540, 1165, 128, { scale: sc, maxW: 900, fill: FILL(), stroke: '#12101e', lw: 20, shadow: 'rgba(0,0,0,0.6)', shY: 12 });
        titleText(g, String(PROJECT.nextTitle || '').toUpperCase(), 540, 1310, 88, { scale: sc, maxW: 920, fill: '#ffffff', stroke: '#12101e', lw: 14 });
      }
      g.globalAlpha = 1;
    });
    A.fade(1 - smooth(seg(lt, 0, 0.35)));
    A.fade(smooth(seg(lt, dur - 0.6, dur - 0.05)) * 0.96);
  }
});
