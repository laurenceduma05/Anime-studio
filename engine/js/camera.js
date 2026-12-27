// Camera rig math: orbit driver (target + yaw/pitch/dist, like h3r2tic/dolly Arm+YawPitch+LookAt)
// and trauma-based shake (trauma^2 falloff, smooth noise, like johanhelsing/bevy_trauma_shake).
// Pure functions of time so every frame renders the same regardless of order.
import { clamp01, seg, smooth } from './util.js';

// smooth 1D value noise in [-1, 1]
export function snoise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  const h = (n) => { const v = Math.sin((n + seed * 37.7) * 12.9898) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  return h(i) + (h(i + 1) - h(i)) * u;
}

// keys: [[lt, tx, ty, tz, yaw, pitch, dist, fov, roll?], ...]
// camera = target + dist * [sin(yaw)cos(pitch), sin(pitch), cos(yaw)cos(pitch)]
// yaw 0 = straight in front, yaw > 0 = orbit to the right, pitch > 0 = crane above the target
export function orbit(keys, lt) {
  const evalKey = (a, b, u) => {
    const aim = [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * u);
    const yaw = a[4] + (b[4] - a[4]) * u, pitch = a[5] + (b[5] - a[5]) * u, dist = a[6] + (b[6] - a[6]) * u;
    const fov = (a[7] || 38) + ((b[7] || 38) - (a[7] || 38)) * u, roll = (a[8] || 0) + ((b[8] || 0) - (a[8] || 0)) * u;
    const cp = Math.cos(pitch);
    return {
      x: aim[0] + dist * Math.sin(yaw) * cp, y: Math.max(0.12, aim[1] + dist * Math.sin(pitch)), z: aim[2] + dist * Math.cos(yaw) * cp,
      tx: aim[0], ty: aim[1], tz: aim[2], fov, roll,
    };
  };
  if (lt <= keys[0][0]) return evalKey(keys[0], keys[0], 0);
  for (let i = 0; i < keys.length - 1; i++) {
    if (lt <= keys[i + 1][0]) return evalKey(keys[i], keys[i + 1], smooth(seg(lt, keys[i][0], keys[i + 1][0])));
  }
  const k = keys[keys.length - 1];
  return evalKey(k, k, 0);
}

// camera-space shake offsets for a 0..1 trauma value
export function traumaShake(t, trauma, seed = 0) {
  const s = clamp01(trauma) ** 2;
  return {
    x: 0.10 * s * snoise(t * 21.0, 1 + seed),
    y: 0.10 * s * snoise(t * 21.0 + 13.7, 2 + seed),
    yaw: 0.030 * s * snoise(t * 19.0 + 5.1, 3 + seed),
    pitch: 0.030 * s * snoise(t * 19.0 + 27.3, 4 + seed),
    roll: 0.045 * s * snoise(t * 15.0 + 41.9, 5 + seed),
  };
}
