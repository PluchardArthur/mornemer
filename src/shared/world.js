// Géographie de Cordefosse, partagée par le serveur et le client.
export const DISCS = [
  { id: 'palan', n: 'Le Palan', x: 0, z: 0, r: 36, y: 0, a: 0, lv: 'Ville', safe: 1 },
  { id: 'quai', n: 'Le Quai Bas', x: 54, z: -48, r: 21, y: -3, a: 0, lv: 'Niv. 1–2' },
  { id: 'jardins', n: 'Les Jardins de Sel', x: -90, z: -8, r: 39, y: 5, a: .9, lv: 'Niv. 2–5' },
  { id: 'marche', n: 'Le Marché Renversé', x: 86, z: 28, r: 31, y: -5, a: 0, lv: 'Niv. 4–7' },
  { id: 'foret', n: 'La Forêt Haletante', x: 6, z: 122, r: 57, y: -14, a: 1.3, lv: 'Niv. 7–11' },
  { id: 'beffroi', n: 'Le Beffroi Englouti', x: 104, z: 158, r: 35, y: -9, a: 0, lv: 'Niv. 12–15' },
];
const D = Object.fromEntries(DISCS.map(d => [d.id, d]));
export const BRIDGES = [['palan', 'quai', 5], ['palan', 'jardins', 6], ['palan', 'marche', 6], ['palan', 'foret', 7], ['marche', 'foret', 5], ['foret', 'beffroi', 6]].map(([a, b, w]) => {
  const A = D[a], B = D[b], dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
  const p = { ax: A.x + ux * (A.r - 3), az: A.z + uz * (A.r - 3), ay: A.y, bx: B.x - ux * (B.r - 3), bz: B.z - uz * (B.r - 3), by: B.y, w, ux, uz, a, b };
  p.len = Math.hypot(p.bx - p.ax, p.bz - p.az); return p;
});
export const TIDE = { low: 210, high: 90, T: 300, yLow: -34, yHigh: -11.3 };
export const AIR = [{ x: -28, z: 118, r: 4.5 }, { x: 26, z: 142, r: 4.5 }, { x: 14, z: 96, r: 4.5 }];
export const tide = t => { // phase, temps restant, niveau de l'eau
  const p = t % TIDE.T, s = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const low = p < TIDE.low, up = low ? s((p - TIDE.low + 14) / 14) : 1 - s((p - TIDE.T + 12) / 12);
  return { low, left: low ? TIDE.low - p : TIDE.T - p, y: TIDE.yLow + (TIDE.yHigh - TIDE.yLow) * up, n: Math.floor(t / TIDE.T) };
};
const noise = (x, z) => Math.sin(x * .13 + 1.3) * Math.cos(z * .11 + .4) + .5 * Math.sin(x * .27 - z * .21) + .25 * Math.cos(x * .4 + z * .5);
export function discAt(x, z) { for (const d of DISCS) if (Math.hypot(x - d.x, z - d.z) < d.r) return d; return null; }
export function ground(x, z) {
  let h = null;
  for (const d of DISCS) { const q = Math.hypot(x - d.x, z - d.z); if (q < d.r) { const f = Math.min(1, (d.r - q) / 9); h = d.y + (d.a ? noise(x, z) * d.a * f * f : 0); } }
  for (const b of BRIDGES) {
    const px = x - b.ax, pz = z - b.az, t = px * b.ux + pz * b.uz, s = Math.abs(px * b.uz - pz * b.ux);
    if (t >= 0 && t <= b.len && s < b.w / 2) { const k = b.ay + (b.by - b.ay) * t / b.len; if (h === null || k > h) h = k; }
  }
  return h;
}
export const rngOf = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Décor : k = modèle, r = rayon de collision (0 = traversable), s = échelle
export const PROPS = [];
const put = (k, x, z, r, s = 1, a = 0, c = 0) => PROPS.push({ k, x, z, r, s, a, c });
{
  const R = rngOf(77), P = D.palan;
  put('grandtreuil', 0, 0, 5);
  const face = (x, z, d) => Math.atan2(d.x - x, d.z - z);
  const gates = d => BRIDGES.filter(b => b.a === d.id || b.b === d.id).map(b => { const o = D[b.a === d.id ? b.b : b.a]; return Math.atan2(o.z - d.z, o.x - d.x); });
  const clearGate = (d, a, m) => gates(d).every(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) > m);
  const ring = (d, q, n, off, m, fn) => { for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; if (!clearGate(d, a, m)) continue; const x = d.x + Math.cos(a) * q, z = d.z + Math.sin(a) * q; fn(x, z, face(x, z, d), i, a); } };
  ring(P, 28, 13, .2, .27, (x, z, a, i) => put('maison', x, z, 3.7, .9 + R() * .35, a, i));
  ring(P, 34, 9, .1, .2, (x, z, a) => put('mat', x, z, .6, 1, a));
  put('forge', -18, 11, 2.6, 1, 1.9); put('etal', 17.5, 6.5, 2, 1, -1.9, 1); put('etal', 11, -15, 2, 1, -.6, 2); put('caisses', -11, -16, 1.6); put('caisses', 7, 19.5, 1.6);
  const Q = D.quai; ring(Q, 17, 7, .5, .4, (x, z, a, i) => put(i % 2 ? 'caisses' : 'grue', x, z, 1.7, 1, a));
  put('epave', 50, -44, 3, 1, .7);
  const M = D.marche; ring(M, 25, 9, .3, .3, (x, z, a, i) => put(i % 3 ? 'etal' : 'maison', x, z, i % 3 ? 2 : 3.7, 1, a, i + 3));
  ring(M, 12, 5, 1, 0, (x, z, a, i) => put('etal', x, z, 2, 1, a, i)); ring(M, 29.5, 8, 0, .25, (x, z, a) => put('mat', x, z, .6, 1.1, a));
  const free = (x, z, m) => PROPS.every(p => Math.hypot(p.x - x, p.z - z) > p.r + m) && Object.values(KEEP).every(([a, b, r]) => Math.hypot(a - x, b - z) > r + m);
  const KEEP = [[71, 24, 3], [98, 41, 3], [-16, 142, 4], [-104, 10, 4], [44, 108, 4], [92, 8, 3], [118, 172, 5], [2, 164, 14], [104, 158, 24], [47, -55, 3], [63, -43, 3], ...AIR.map(a => [a.x, a.z, 5])];
  const scatter = (d, n, fn, m = 1) => { for (let i = 0, k = 0; k < n && i < n * 20; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * (d.r - 4); if (q > d.r - 14 && !clearGate(d, a, .22)) continue; const x = d.x + Math.cos(a) * q, z = d.z + Math.sin(a) * q, o = fn(k); if (free(x, z, o[1] + m)) { put(o[0], x, z, o[1], o[2], R() * 6.28, k); k++; } } };
  scatter(D.jardins, 5, () => ['serre', 3.6, 1], 3); scatter(D.jardins, 13, () => ['bassin', 2.8, .8 + R() * .4], 2); scatter(D.jardins, 24, () => ['sel', 1.1, .7 + R() * .8]);
  scatter(D.foret, 26, () => { const s = .8 + R() * .9; return ['corail', 1.1 * s, s]; }, 2.5); scatter(D.foret, 16, () => ['eventail', .8, .8 + R()], 1.5); scatter(D.foret, 18, () => ['rocher', 1.3, .7 + R() * .8]);
  for (const a of AIR) put('air', a.x, a.z, 0);
  ring(D.beffroi, 27, 12, .13, .25, (x, z, a, i) => put('pilier', x, z, 1.5, 1, a, i)); ring(D.beffroi, 32, 7, .4, .25, (x, z, a) => put('clochebrisee', x, z, 1.6, 1, a));
}
const GRID = new Map(), gk = (x, z) => (Math.floor(x / 10) + 50) * 1000 + Math.floor(z / 10) + 50;
for (const p of PROPS) if (p.r) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = gk(p.x + i * 10, p.z + j * 10); GRID.has(k) ? GRID.get(k).push(p) : GRID.set(k, [p]); }
export const near = (x, z) => GRID.get(gk(x, z)) || [];
const okAt = (x, z) => ground(x, z) !== null && near(x, z).every(p => Math.hypot(p.x - x, p.z - z) >= p.r + .35);
/** Déplace de (x,z) vers (x+dx,z+dz) en glissant contre bords et obstacles. */
export function walk(x, z, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .5)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) {
    let nx = x + dx, nz = z + dz;
    for (const p of near(nx, nz)) { const q = Math.hypot(nx - p.x, nz - p.z), m = p.r + .4; if (q < m && q > .001) { nx = p.x + (nx - p.x) / q * m; nz = p.z + (nz - p.z) / q * m; } }
    if (okAt(nx, nz)) { x = nx; z = nz; } else if (okAt(nx, z)) x = nx; else if (okAt(x, nz)) z = nz; else break;
  }
  return [x, z];
}
export const SPAWNS = [ // zone, type, nombre, niveaux, [centre x, z, rayon]
  ['quai', 'crabe', 7, 1, 2], ['jardins', 'crabe', 15, 2, 5], ['jardins', 'pilleur', 5, 3, 5], ['marche', 'pilleur', 14, 4, 7], ['marche', 'anguille', 4, 5, 7],
  ['foret', 'anguille', 13, 7, 10], ['foret', 'crabe', 8, 7, 9], ['foret', 'pilleur', 7, 8, 11], ['foret', 'jardinier', 5, 8, 11], ['foret', 'mere', 1, 11, 11, [2, 164, 1]],
  ['beffroi', 'automate', 6, 12, 14, null, 15], ['beffroi', 'anguille', 5, 12, 13, null, 15], ['beffroi', 'carillonneur', 1, 15, 15, [104, 158, 1]]];
