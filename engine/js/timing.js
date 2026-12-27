// timing data + shot registry shared by shots files
export const TD = { data: null };
export const SHOTS = [];
const nm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export function P(pi) { return TD.data.paras[pi]; }
export function W(pi, word, occ = 0) {
  const p = TD.data.paras[pi]; const target = nm(word); let n = 0;
  for (const w of p.words) { if (nm(w.w) === target) { if (n === occ) return w.t0; n++; } }
  return p.start;
}
export function We(pi, word, occ = 0) {
  const p = TD.data.paras[pi]; const target = nm(word); let n = 0;
  for (const w of p.words) { if (nm(w.w) === target) { if (n === occ) return w.t1; n++; } }
  return p.end;
}
export function Q(pi, i) { return TD.data.paras[pi].quotes[i]; }
export function captions() { return TD.data.captions; }
export function talk(pi, sp, t) {
  for (const q of TD.data.paras[pi].quotes) if (q.speaker === sp && t >= q.a - 0.04 && t <= q.b + 0.06) {
    const ph = Math.abs(Math.sin((t - q.a) * Math.PI * 4.6));
    const env = Math.min(1, (t - q.a) / 0.1, (q.b + 0.06 - t) / 0.1);
    return Math.max(0, Math.min(1, (0.32 + 0.68 * ph) * env));
  }
  return 0;
}
export function speaking(pi, sp, t) {
  for (const q of TD.data.paras[pi].quotes) if (q.speaker === sp && t >= q.a - 0.05 && t <= q.b + 0.08) return q;
  return null;
}
