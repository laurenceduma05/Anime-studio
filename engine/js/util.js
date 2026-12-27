// Anim Studio engine - shared math + three.js helpers
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const clamp01 = (x) => clamp(x, 0, 1);
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp01((t - a) / Math.max(1e-6, b - a));
export const smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
export const easeInOut = (u) => { u = clamp01(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
export const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);
export const easeIn = (u) => Math.pow(clamp01(u), 3);
export const backOut = (u) => { u = clamp01(u); const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export const pulse = (t, a, b, fi, fo) => smooth(seg(t, a, a + fi)) * (1 - smooth(seg(t, b - fo, b)));
export const hash = (n, s = 0) => { const v = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
export const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// camera key interpolation: keys = [[f, x, y, z, lx, ly, lz, fov], ...]
export function camKeys(f, keys) {
  if (f <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], z: keys[0][3], lx: keys[0][4], ly: keys[0][5], lz: keys[0][6], fov: keys[0][7] || 40 };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f <= b[0]) {
      const e = easeInOut(seg(f, a[0], b[0]));
      return {
        x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], e), z: lerp(a[3], b[3], e),
        lx: lerp(a[4], b[4], e), ly: lerp(a[5], b[5], e), lz: lerp(a[6], b[6], e),
        fov: lerp(a[7] || 40, b[7] || 40, e)
      };
    }
  }
  const k = keys[keys.length - 1];
  return { x: k[1], y: k[2], z: k[3], lx: k[4], ly: k[5], lz: k[6], fov: k[7] || 40 };
}

// ---------------- three.js helpers ----------------
export function M(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.rough === undefined ? 0.82 : o.rough, metalness: o.metal || 0,
    emissive: o.emissive === undefined ? 0x000000 : o.emissive, emissiveIntensity: o.ei === undefined ? 1 : o.ei,
    transparent: o.opacity !== undefined && o.opacity < 1, opacity: o.opacity === undefined ? 1 : o.opacity,
    side: o.side === undefined ? THREE.FrontSide : o.side, flatShading: !!o.flat, depthWrite: o.depthWrite !== false,
  });
  if (o.map) { m.map = o.map; }
  return m;
}
export function MB(color, o = {}) { // basic unlit
  return new THREE.MeshBasicMaterial({ color, transparent: o.opacity !== undefined && o.opacity < 1, opacity: o.opacity === undefined ? 1 : o.opacity, side: o.side === undefined ? THREE.FrontSide : o.side, depthWrite: o.depthWrite !== false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: o.fog !== false, map: o.map || null, toneMapped: o.toneMapped === undefined ? true : o.toneMapped });
}

let _glowTex = null;
export function glowTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.65)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}
export function glowSprite(color, size, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1);
  return s;
}
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  t._canvas = c;
  return t;
}

// gradient sky dome
export function makeSky(top, mid, bot) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cTop: { value: new THREE.Color(top) }, cMid: { value: new THREE.Color(mid) }, cBot: { value: new THREE.Color(bot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; uniform vec3 cTop, cMid, cBot; void main(){ float h = normalize(vP).y; vec3 c = mix(cBot, cMid, smoothstep(-0.05, 0.22, h)); c = mix(c, cTop, smoothstep(0.22, 0.8, h)); gl_FragColor = vec4(c, 1.0); }'
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 14), mat);
  m.renderOrder = -10;
  return m;
}

// builder kit bound to a THREE.Group
export class Kit {
  constructor(group) { this.g = group; }
  add(m, shadow) { if (shadow === undefined) shadow = true; if (m.isMesh) { m.castShadow = shadow; m.receiveShadow = shadow; } this.g.add(m); return m; }
  box(w, h, d, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || M(color, o));
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    return this.add(m, o.shadow);
  }
  cyl(rt, rb, h, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 20, 1, !!o.open), o.mat || M(color, o));
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    return this.add(m, o.shadow);
  }
  sph(r, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 18, o.seg2 || 14), o.mat || M(color, o));
    m.position.set(x, y, z); if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    return this.add(m, o.shadow);
  }
  plane(w, h, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.mat || M(color, { side: THREE.DoubleSide, ...o }));
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    return this.add(m, o.shadow === undefined ? false : o.shadow);
  }
  torus(R, r, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, o.tseg || 10, o.rseg || 24, o.arc || TAU), o.mat || M(color, o));
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    return this.add(m, o.shadow);
  }
  glow(x, y, z, size, color, opacity = 0.7) { const s = glowSprite(color, size, opacity); s.position.set(x, y, z); this.g.add(s); return s; }
  light(color, intensity, x, y, z, o = {}) {
    const l = new THREE.PointLight(color, intensity, o.dist || 12, o.decay === undefined ? 1.6 : o.decay);
    l.position.set(x, y, z); this.g.add(l); return l;
  }
  // leaf/blob tree
  tree(x, z, s, leaf = '#3f8f4f', trunk = '#6b4a2a', leaf2 = null) {
    this.cyl(0.16 * s, 0.26 * s, 2.4 * s, trunk, x, 1.2 * s, z, { rough: 0.9 });
    const blobs = [[0, 2.9, 0, 1.25], [-0.85, 2.5, 0.2, 0.92], [0.9, 2.55, -0.1, 0.95], [0.1, 3.6, 0.1, 0.9], [-0.35, 3.2, -0.5, 0.8], [0.5, 3.15, 0.45, 0.78]];
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      this.sph(b[3] * s, (leaf2 && i % 3 === 1) ? leaf2 : leaf, x + b[0] * s, b[1] * s, z + b[2] * s, { rough: 1, flat: true, seg: 8, seg2: 6, sx: 1, sy: 0.82, sz: 1 });
    }
  }
  // leafy potted plant
  plant(x, y, z, s = 1, pot = '#c96f4a', leaf = '#3f9a52') {
    this.cyl(0.16 * s, 0.12 * s, 0.26 * s, pot, x, y + 0.13 * s, z);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      this.sph(0.16 * s, leaf, x + Math.cos(a) * 0.14 * s, y + (0.42 + 0.06 * (i % 2)) * s, z + Math.sin(a) * 0.12 * s, { rough: 0.9, flat: true, seg: 7, seg2: 5, sy: 0.7 });
    }
    this.sph(0.17 * s, leaf, x, y + 0.56 * s, z, { rough: 0.9, flat: true, seg: 7, seg2: 5 });
  }
}

export function rrectPath(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
