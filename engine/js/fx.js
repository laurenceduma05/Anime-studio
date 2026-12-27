// Anim Studio engine - 2D overlay FX (canvas, screen space 1080x1920)
import { TAU, clamp, clamp01, lerp, seg, smooth, easeOut, easeInOut, backOut, hash } from './util.js';

export function titleText(g, txt, x, y, size, o = {}) {
  g.save();
  g.translate(x, y); if (o.rot) g.rotate(o.rot);
  g.font = `${o.weight || ''} ${size}px "Arial Black", "Arial Bold", Impact, sans-serif`;
  let sc = o.scale || 1;
  if (o.maxW) { const wNow = g.measureText(txt).width + (o.lw || 16) * 2; if (wNow > o.maxW) sc *= o.maxW / wNow; }
  if (sc !== 1) g.scale(sc, sc);
  g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
  if (o.shadow) { g.fillStyle = o.shadow; g.strokeStyle = o.shadow; g.lineWidth = o.lw || 16; g.strokeText(txt, 0, o.shY === undefined ? 9 : o.shY); g.fillText(txt, 0, o.shY === undefined ? 9 : o.shY); }
  g.strokeStyle = o.stroke || '#000'; g.lineWidth = (o.lw || 16) * 2; g.strokeText(txt, 0, 0);
  g.fillStyle = o.fill || '#fff'; g.fillText(txt, 0, 0);
  g.restore();
}
export function drawHeart(g, x, y, s, color = '#e33a4a', rot = 0, alpha = 1) {
  if (alpha <= 0.01) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.globalAlpha = clamp01(alpha);
  g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-24, -4, -15, -24, 0, -9); g.bezierCurveTo(15, -24, 24, -4, 0, 14); g.closePath();
  g.fillStyle = color; g.fill(); g.strokeStyle = '#121016'; g.lineWidth = 4.5; g.lineJoin = 'round'; g.stroke();
  g.restore();
}
export function floatHearts(g, t, t0, n, x0, y0, spread, color = '#ff5a76', life = 2.8) {
  for (let i = 0; i < n; i++) {
    const st = t0 + i * 0.26, age = t - st;
    if (age < 0 || age > life) continue;
    const u = age / life;
    const hx = x0 + (i - (n - 1) / 2) * spread + Math.sin(age * 2.2 + i) * 26;
    const hy = y0 - easeOut(u) * 300;
    drawHeart(g, hx, hy, 0.9 + 0.55 * Math.sin(Math.PI * u), color, Math.sin(age * 2 + i) * 0.25, Math.sin(Math.PI * u) * 0.95);
  }
}
export function sparkle(g, x, y, r, alpha = 1, color = '#fff2a0') {
  if (alpha <= 0.02 || r <= 0.2) return;
  g.save(); g.globalAlpha = clamp01(alpha); g.translate(x, y);
  g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0); g.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
  g.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0); g.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
  g.fillStyle = color; g.fill(); g.restore();
}
export function bubble(g, cx, cy, r, grow, contentFn, tail, fill = '#fbfcff') {
  const gr = clamp01(grow); if (gr <= 0.01) return;
  const k = backOut(gr);
  g.save(); g.translate(cx, cy); g.scale(k, k); g.globalAlpha = clamp01(gr * 3);
  if (tail) for (let i = 0; i < 3; i++) { const rr = 26 - i * 7; g.beginPath(); g.arc((tail[0] - cx) * (0.72 + i * 0.13), (tail[1] - cy) * (0.72 + i * 0.13), rr, 0, TAU); g.fillStyle = fill; g.fill(); g.strokeStyle = '#121016'; g.lineWidth = 8; g.stroke(); }
  const blobs = [[0, 0, r * 0.82]]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3; blobs.push([Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.60, r * 0.36]); }
  for (const [dx, dy, rr] of blobs) { g.beginPath(); g.arc(dx, dy, rr + 6, 0, TAU); g.fillStyle = '#121016'; g.fill(); }
  for (const [dx, dy, rr] of blobs) { g.beginPath(); g.arc(dx, dy, rr, 0, TAU); g.fillStyle = fill; g.fill(); }
  g.save(); g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.clip(); contentFn(g, r); g.restore();
  g.restore();
}
export function offerContent(g) {
  // globe + paper plane = job abroad
  g.save();
  g.beginPath(); g.arc(-6, 6, 58, 0, TAU); g.fillStyle = '#5aa8e8'; g.fill(); g.strokeStyle = '#121016'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#6fc06a';
  g.beginPath(); g.ellipse(-24, -12, 24, 15, -0.4, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(18, 18, 20, 12, 0.5, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(14, -28, 14, 9, 0.2, 0, TAU); g.fill();
  // dashed flight path
  g.strokeStyle = '#121016'; g.lineWidth = 5; g.setLineDash([8, 9]); g.beginPath(); g.moveTo(-58, -40); g.quadraticCurveTo(0, -70, 58, -26); g.stroke(); g.setLineDash([]);
  // paper plane
  g.save(); g.translate(52, -30); g.rotate(0.45);
  g.beginPath(); g.moveTo(34, 0); g.lineTo(-22, -18); g.lineTo(-8, 0); g.lineTo(-22, 18); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#121016'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  g.restore(); g.restore();
}
export function heartsContent(g) {
  drawHeart(g, -46, 2, 3.4, '#e33a4a', -0.2, 1); drawHeart(g, 4, -22, 4.2, '#ff6a84', 0, 1); drawHeart(g, 48, 8, 3.0, '#ff8fa6', 0.2, 1);
}
export function miniEli(g) {
  g.save();
  g.beginPath(); g.arc(0, 14, 62, 0, TAU); g.fillStyle = '#ffe3bd'; g.strokeStyle = '#121016'; g.lineWidth = 8; g.fill(); g.stroke();
  // hair
  g.beginPath(); g.moveTo(-62, 8); g.quadraticCurveTo(-70, -52, -26, -62); g.lineTo(-32, -86); g.lineTo(-6, -66); g.lineTo(8, -90); g.lineTo(24, -64); g.lineTo(46, -80); g.lineTo(42, -54); g.quadraticCurveTo(70, -42, 62, 6); g.quadraticCurveTo(36, -24, 8, -20); g.quadraticCurveTo(-24, -26, -62, 8); g.closePath();
  g.fillStyle = '#15141c'; g.fill(); g.strokeStyle = '#121016'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  // eyes + smile
  g.fillStyle = '#1d1620'; g.beginPath(); g.arc(-22, 18, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(22, 18, 7, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-16, 40); g.quadraticCurveTo(0, 54, 16, 40); g.strokeStyle = '#121016'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke();
  g.fillStyle = 'rgba(255,140,150,0.4)'; g.beginPath(); g.ellipse(-34, 34, 10, 6, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(34, 34, 10, 6, 0, 0, TAU); g.fill();
  drawHeart(g, -44, 76, 2.0, '#e33a4a', -0.2, 1); drawHeart(g, 10, 88, 1.5, '#ff7d92', 0.1, 1);
  g.restore();
}
export function drawZzz(g, x, y, t, alpha = 1) {
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.45 + i * 0.33) % 1);
    g.save(); g.globalAlpha = Math.sin(Math.PI * u) * 0.9 * alpha; g.font = `${44 + i * 10}px Arial`; g.lineWidth = 9; g.strokeStyle = '#3a4a7a'; g.lineJoin = 'round'; g.fillStyle = '#ffffff';
    const zx = x + u * 70 + i * 14, zy = y - u * 150;
    g.strokeText('z', zx, zy); g.fillText('z', zx, zy); g.restore();
  }
}
export function ringGlow(g, x, y, r, alpha, color = '#ffe14a') {
  if (alpha <= 0.02) return;
  g.save();
  const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r);
  gr.addColorStop(0, `rgba(255,235,140,${(0.45 * alpha).toFixed(3)})`); gr.addColorStop(0.6, `rgba(255,220,110,${(0.2 * alpha).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,220,110,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = 8; g.lineCap = 'round';
  for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x, y, r * (0.55 + i * 0.28), Math.PI * 1.1, Math.PI * 1.42); g.stroke(); g.beginPath(); g.arc(x, y, r * (0.55 + i * 0.28), -Math.PI * 0.42, -Math.PI * 0.1); g.stroke(); }
  g.restore();
}
export function rainOverlay(g, t, alpha, heavy) {
  if (alpha <= 0.01) return;
  g.save(); g.lineCap = 'round';
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? (heavy ? 120 : 70) : (heavy ? 75 : 40);
    const speed = layer === 0 ? 1900 : 2700, len = layer === 0 ? 60 : 100;
    g.strokeStyle = layer === 0 ? `rgba(205,228,255,${(0.30 * alpha).toFixed(3)})` : `rgba(235,243,255,${(0.24 * alpha).toFixed(3)})`;
    g.lineWidth = layer === 0 ? 3.2 : 4.8; g.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = hash(i, layer + 1) * 1180 - 60, sp = 0.8 + 0.4 * hash(i, layer + 7);
      const y0 = ((t * speed * sp + hash(i, layer + 3) * 2280) % 2280) - 180;
      g.moveTo(x0, y0); g.lineTo(x0 - len * 0.26, y0 + len);
    }
    g.stroke();
  }
  g.restore();
}
export function petalsOverlay(g, t, alpha) {
  if (alpha <= 0.01) return;
  g.save();
  for (let i = 0; i < 24; i++) {
    const seed = hash(i, 3);
    const x = ((seed * 1200 + t * (34 + seed * 30) + Math.sin(t * 1.3 + i) * 40) % 1180) - 50;
    const y = ((hash(i, 7) * 1900 + t * (70 + seed * 40)) % 2000) - 40;
    g.save(); g.translate(x, y); g.rotate(t * (0.8 + seed) + i); g.globalAlpha = alpha * (0.5 + 0.4 * Math.sin(t + i));
    g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, TAU); g.fillStyle = i % 2 ? '#ffb3c8' : '#ffd1dd'; g.fill(); g.strokeStyle = 'rgba(90,30,50,0.6)'; g.lineWidth = 2.5; g.stroke();
    g.restore();
  }
  g.restore();
}
