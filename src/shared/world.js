// La carte : un ensemble de capsules (couloirs praticables). Tout le reste est du bâtiment ou du vide.
export const R = 62, BASE = [-50, 50], COEUR = [50, -50];
const C = (k, a, b, w, lane) => ({ k, a, b, w, lane });
export const CAPS = [
  C('base', [-50, 50], [-49, 49], 11), C('coeur', [50, -50], [49, -49], 13.5),
  C('toits', [-49, 44], [-49, -49], 4.6, 'toits'), C('toits', [-49, -49], [44, -49], 4.6, 'toits'),
  C('blvd', [-44, 44], [44, -44], 6.4, 'blvd'),
  C('metro', [-44, 49], [49, 49], 5.4, 'metro'), C('metro', [49, 49], [49, -44], 5, 'metro'),
  C('periph', [-49, -49], [49, 49], 4.2),
  C('ruelle', [-12, -49], [-12, -34], 2.8), C('ruelle', [-12, -34], [-26, -26], 3), C('brume', [-12, -34], [-10, -33], 6.5), C('ruelle', [-10, -33], [16, -16], 2.8),
  C('ruelle', [-49, 4], [-34, 4], 2.8), C('panne', [-34, 4], [-33, 5], 6.5), C('ruelle', [-34, 4], [-28, -28], 2.8), C('ruelle', [-33, 5], [-18, 18], 2.8),
  C('ruelle', [12, 49], [12, 34], 2.8), C('foule', [12, 34], [10, 33], 6.8), C('ruelle', [12, 34], [26, 26], 3), C('ruelle', [10, 33], [-14, 14], 2.8),
  C('ruelle', [49, -2], [34, -4], 2.8), C('marche', [34, -4], [33, -5], 6), C('ruelle', [34, -4], [28, 28], 2.8), C('ruelle', [33, -5], [20, -20], 2.8),
  C('arene', [-26, -26], [-26.1, -26.1], 9), C('arene', [26, 26], [26.1, 26.1], 9), C('arene', [0, 0], [.1, .1], 10),
];
// Passages ouverts par le Titan quand il défonce la route
export const BRECHES = [C('breche', [-10, -33], [18, -49], 3), C('breche', [33, -5], [49, 22], 3), C('breche', [-33, 5], [-49, -22], 3)];
export const DISTRIB = [[34, -4], [-41, -41], [41, 41]]; // distributeurs de soin
export const RELAIS = { toits: [[-49, 14], [-49, -40], [10, -49]], blvd: [[-24, 24], [13, -13], [30, -30]], metro: [[-12, 49], [40, 49], [49, -14]] };
export const VOIES = { toits: [[44, -49], [-49, -49], [-49, 44]], blvd: [[43, -43], [-43, 43]], metro: [[49, -44], [49, 49], [-44, 49]] };
export const RAIL = { z: 52, w: 1.5, x0: -36, x1: 53 };

const seg = (x, z, c) => { const dx = c.b[0] - c.a[0], dz = c.b[1] - c.a[1], t = Math.max(0, Math.min(1, ((x - c.a[0]) * dx + (z - c.a[1]) * dz) / (dx * dx + dz * dz))); return [c.a[0] + dx * t, c.a[1] + dz * t]; };
/** Longueur et position le long d'une voie (0 = Cœur, L = Planque). */
export class Voie {
  constructor(p) { this.p = p; this.l = [0]; for (let i = 1; i < p.length; i++) this.l.push(this.l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.L = this.l.at(-1); }
  at(s) { s = Math.max(0, Math.min(this.L, s)); let i = 1; while (i < this.l.length - 1 && this.l[i] < s) i++; const k = (s - this.l[i - 1]) / (this.l[i] - this.l[i - 1]), a = this.p[i - 1], b = this.p[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  proj(x, z) { let m = 1e9, s = 0; for (let i = 1; i < this.p.length; i++) { const q = seg(x, z, { a: this.p[i - 1], b: this.p[i] }), d = Math.hypot(x - q[0], z - q[1]); if (d < m) { m = d; s = this.l[i - 1] + Math.hypot(q[0] - this.p[i - 1][0], q[1] - this.p[i - 1][1]); } } return s; }
}
const N = 88, G = 1.45, O = -N * G / 2;
export class Monde {
  constructor() { this.caps = [...CAPS]; this.voies = Object.fromEntries(Object.entries(VOIES).map(([k, p]) => [k, new Voie(p)])); this.bake(); }
  /** Distance signée au bord praticable (négatif = dedans) et couloir le plus proche. */
  near(x, z) { let m = 1e9, c = null; for (const k of this.caps) { const q = seg(x, z, k), d = Math.hypot(x - q[0], z - q[1]) - k.w; if (d < m) { m = d; c = k; } } return { d: m, c }; }
  sdf(x, z) { return this.near(x, z).d; }
  zone(x, z) { for (const k of this.caps) if (k.k === 'brume' || k.k === 'panne' || k.k === 'foule') { const q = seg(x, z, k); if (Math.hypot(x - q[0], z - q[1]) < k.w) return k.k; } return null; }
  on(kind, x, z) { return this.caps.some(k => k.k === kind && (() => { const q = seg(x, z, k); return Math.hypot(x - q[0], z - q[1]) < k.w; })()); }
  clamp(x, z, m = .45) { let b = 1e9, r = [x, z]; for (const k of this.caps) { const q = seg(x, z, k), d = Math.hypot(x - q[0], z - q[1]), w = k.w - m; if (d <= w) return [x, z]; if (d - w < b) { b = d - w; r = [q[0] + (x - q[0]) / d * w, q[1] + (z - q[1]) / d * w]; } } return r; }
  ouvre() { this.caps.push(...BRECHES); this.bake(); }
  bake() { this.g = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.g[j * N + i] = this.sdf(O + (i + .5) * G, O + (j + .5) * G) < -.55 ? 1 : 0; }
  los(a, b, c, d) { const n = Math.ceil(Math.hypot(c - a, d - b) / .8); for (let i = 1; i < n; i++) if (this.sdf(a + (c - a) * i / n, b + (d - b) * i / n) > -.4) return false; return true; }
  cell(x, z) { let i = Math.floor((x - O) / G), j = Math.floor((z - O) / G); i = Math.max(0, Math.min(N - 1, i)); j = Math.max(0, Math.min(N - 1, j)); if (this.g[j * N + i]) return j * N + i; for (let r = 1; r < 6; r++) { let m = 1e9, w = -1; for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { const a = i + p, b = j + q; if (a < 0 || b < 0 || a >= N || b >= N || !this.g[b * N + a]) continue; const e = Math.hypot(O + (a + .5) * G - x, O + (b + .5) * G - z); if (e < m) { m = e; w = b * N + a; } } if (w >= 0) return w; } return -1; }
  /** Chemin praticable (A* sur grille, puis lissage à vue). */
  path(x, z, tx, tz) {
    [tx, tz] = this.clamp(tx, tz); if (this.los(x, z, tx, tz)) return [[tx, tz]];
    const s = this.cell(x, z), e = this.cell(tx, tz); if (s < 0 || e < 0) return [[tx, tz]];
    const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), ex = e % N, ez = (e / N) | 0, h = c => { const a = Math.abs(c % N - ex), b = Math.abs(((c / N) | 0) - ez); return Math.max(a, b) + .414 * Math.min(a, b); };
    const H = [[h(s), s]]; g[s] = 0;
    const push = n => { let i = H.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
    const pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let m = i, a = 2 * i + 1; if (a < H.length && H[a][0] < H[m][0]) m = a; if (a + 1 < H.length && H[a + 1][0] < H[m][0]) m = a + 1; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return r; };
    while (H.length) {
      const c = pop()[1]; if (c === e) break; if (done[c]) continue; done[c] = 1; const i = c % N, j = (c / N) | 0;
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { if (!p && !q) continue; const a = i + p, b = j + q; if (a < 0 || b < 0 || a >= N || b >= N) continue; const n = b * N + a; if (!this.g[n] || done[n] || (p && q && (!this.g[j * N + a] || !this.g[b * N + i]))) continue; const v = g[c] + (p && q ? 1.414 : 1); if (v < g[n]) { g[n] = v; from[n] = c; push([v + h(n), n]); } }
    }
    if (from[e] < 0) return [[tx, tz]];
    const pts = [[tx, tz]]; for (let c = from[e]; c >= 0 && c !== s; c = from[c]) pts.push([O + (c % N + .5) * G, O + (((c / N) | 0) + .5) * G]); pts.reverse();
    const out = []; let cx = x, cz = z, i = 0; while (i < pts.length) { let k = Math.min(pts.length - 1, i + 24); while (k > i && !this.los(cx, cz, pts[k][0], pts[k][1])) k--; out.push(pts[k]); [cx, cz] = pts[k]; i = k + 1; } return out;
  }
}
