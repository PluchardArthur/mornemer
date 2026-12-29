// Cerveau des alliés pilotés par l'ordinateur. Appelé environ cinq fois par seconde et par héros.
import { HEROS } from './data.js';

import { RAIL } from './world.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const objectif = (s, h) => {
  const moi = s.moi; if (s.suivez > s.t && !moi.mort && moi !== h) return { x: moi.x, z: moi.z, r: 5, k: 'suit' };
  if (s.ouvert && h.lvl >= (s.q ? 6 : 9)) { const g = [...s.U.values()].find(u => u.k === 'guichets') || s.coeur; const pret = s.H.filter(o => !o.mort && D(o, s.coeur) < 26).length; if (pret >= 2 || h.hp > h.max * .8) return { x: g.x, z: g.z, r: 6, k: 'coeur', u: g }; }
  const boss = [...s.U.values()].filter(u => u.k === 'boss'); for (const b of boss) { const forts = s.H.filter(o => !o.mort && o.hp > o.max * .5).length, min = { huissier: 4, diva: 6, titan: 8 }[b.type]; if (forts >= 3 && h.lvl >= min && (h === s.H[3] || h === s.H[1] || D(h, b) < 26 || (!moi.mort && D(moi, b) < 16))) return { x: b.x, z: b.z, r: 5, k: 'boss', u: b }; }
  // Sa voie, ou une voie menacée si la sienne est terminée
  let v = h.voie; const nb = l => [...s.U.values()].filter(u => u.k === 'mob' && u.team === 1 && u.v === l && u.s > s.w.voies[l].L * .72).length; for (const l in s.front) if (nb(l) > 6 && !s.H.some(o => o !== h && !o.mort && o.vt === l)) v = l;
  if (s.front[v] === 3) v = Object.keys(s.front).filter(l => s.front[l] < 3).sort((a, b) => s.front[b] - s.front[a])[0] || v; h.vt = v; const V = s.w.voies[v], f = s.front[v];
  let av = V.L; for (const u of s.U.values()) if (u.k === 'mob' && u.team === 0 && u.v === v) av = Math.min(av, u.s ?? av); // se cale derrière les Dépanneurs
  const cible = f < 3 ? V.proj(s.relais[v][f].x, s.relais[v][f].z) : 8, p = V.at(Math.min(V.L - 2, Math.max(cible - 1, Math.min(av + 1.5, f ? V.proj(s.relais[v][f - 1].x, s.relais[v][f - 1].z) : V.L - 12)))); return { x: p[0], z: p[1], r: 3.5, k: 'voie', v };
};
const tente = (s, h, c, danger) => { // lance ce qui sert, sans tout gaspiller sur un seul petit mob
  const A = HEROS[h.cls].ab, ok = q => h.rang[q] && h.cdA[q] <= 0, n = s.autour(h.x, h.z, 10, 0).filter(u => u.k !== 'leurre').length, gros = c && (c.k === 'boss' || c.k === 'coeur' || c.k === 'guichets' || c.type === 'vigile'), d = c ? D(h, c) - c.r : 99, bas = h.hp < h.max * .4, X = c ? c.x : h.x, Z = c ? c.z : h.z, go = q => s.sort(h, q, X, Z), blesses = s.H.filter(o => !o.mort && o.hp < o.max * .7 && D(o, h) < 8).length;
  switch (h.cls) {
    case 'vesper': if (h.recast && bas && h.recast.s === 'Z') s.sort(h, 'Z', X, Z); if (c && gros && ok('R') && d < 7) return go('R'); if (c && ok('A') && d < 4) return go('A'); if (c && ok('E') && d < 5.5) return go('E'); if (c && ok('Z') && d < 8 && !h.recast) return go('Z'); break;
    case 'karu': if (ok('E') && (danger || blesses)) return go('E'); if (c && ok('R') && d < 11 && (n > 4 || gros)) return go('R'); if (c && ok('A') && d < 4) return go('A'); if (c && ok('Z') && bas && d < 7) return go('Z'); break;
    case 'oxane': if (ok('E') && bas && danger) return s.sort(h, 'E', 2 * h.x - X, 2 * h.z - Z); if (c && ok('R') && d < 10 && (n > 5 || gros)) return go('R'); if (c && ok('Z') && d < 9 && (n > 1 || gros)) return go('Z'); if (c && ok('A') && d < 9.5) return go('A'); break;
    case 'milo': if (c && ok('E') && d < 3.5) return go('E'); if (c && ok('R') && d < 9 && (n > 4 || gros)) return go('R'); if (c && ok('Z') && d < 9 && (n > 2 || gros)) return go('Z'); if (c && ok('A') && d < 14) return go('A'); break;
    case 'dj': if (ok('R') && ((blesses > 1) || (n > 5) || (gros && c.k === 'boss' && blesses))) return go('R'); if (ok('Z') && blesses) return go('Z'); if (c && ok('A') && d < 8) return go('A'); if (c && ok('E') && (gros || n > 3)) return go('E'); break;
    case 'essaim': if (ok('E') && s.autour(h.x, h.z, 4.6, 0).some(u => u.k === 'mob' && u.hp < u.max * .35)) { if (go('E')) return true; } if (c && ok('R') && d < 5 && (n > 5 || gros)) return go('R'); if (c && ok('A') && d < 3) return go('A'); if (ok('Z') && bas && danger) return s.sort(h, 'Z', 2 * h.x - X, 2 * h.z - Z); break;
  } void A; return false;
};
export function pense(s, h) {
  const base = D(h, s.planque) < 12, f = h.hp / h.max, danger = s.t - h.touche < 1.5; if (base) s.emplettes(h);
  // Esquive : zones annoncées et métro
  for (const z of s.Z) if (z.team === 1 && (z.k === 'alerte' || z.k === 'trou') && D(h, z) < z.r + .6) { if ((h.esq ??= {}).id !== z.id) h.esq = { id: z.id, ok: s.rnd() < .72 }; if (h.esq.ok) { const l = D(h, z) || 1, a = l < .3 ? s.rnd() * 6 : Math.atan2(h.x - z.x, h.z - z.z), [x, y] = s.w.clamp(z.x + Math.sin(a) * (z.r + 1.6), z.z + Math.cos(a) * (z.r + 1.6)); h.cible = null; s.va(h, x, y); return; } }
  if ((s.train.t < 3 || s.train.x !== null) && Math.abs(h.z - RAIL.z) < RAIL.w + 1.2 && h.x > RAIL.x0) { h.cible = null; s.va(h, h.x, 47.4); return; }
  if (h.fuite) { if (f > .92 && base) h.fuite = false; else { h.cible = null; const e = s.proche(h, 11); if (e && e.k !== 'relais') tente(s, h, e, danger); if (!e && s.t - h.touche > 2.5 && !h.rappel && !base) { h.path = []; h.rappel = s.t + 4; s.emit('rappel', { u: h.id }); } else if (!h.rappel && !base) { if (!h.path.length || s.rnd() < .05) s.va(h, s.planque.x + 3, s.planque.z - 3); } return; } }
  const o = objectif(s, h); if (f < (o.k === 'coeur' || o.k === 'boss' ? .22 : .3) || (base && f < .85)) { h.fuite = true; return; }
  // Repasse à la Planque quand une greffe est abordable et que la voie est calme
  if (!base && o.k === 'voie' && s.t - h.touche > 4 && !s.proche(h, 12) && !h.rappel) { const id = HEROS[h.cls].build.find(i => !Object.values(h.G).includes(i)); if (id && h.or >= s.prix(id) + 100 && D(h, s.planque) > 30) { h.path = []; h.cible = null; h.rappel = s.t + 4; s.emit('rappel', { u: h.id }); return; } } if (h.rappel) return;
  const vue = o.k === 'boss' || o.k === 'coeur' ? 9 : 11; let c = null, m = 1e9;
  for (const u of s.U.values()) {
    if (u.team === 0 || u.mort || s.intouchable(u) || u.k === 'leurre') continue; const d = D(h, u) - u.r; if (d > Math.max(vue, h.range + 2)) continue; if (o.k === 'boss' && u.k !== 'boss' && d > 5) continue;
    if (u.k === 'relais') { const tank = [...s.U.values()].some(v => v.team === 0 && v !== h && !v.mort && (v.k === 'mob' || v.k === 'heros') && D(v, u) < 9); if (!tank && !(h.cls === 'karu' && f > .7)) continue; if (u.cible === h.id && f < .55) continue; }
    let q = d + (u.k === 'relais' ? 5 : 0) + u.hp / u.max * 3 - (u === o.u ? 6 : 0); if (!s.moi.bot && !s.moi.mort && u.k === 'mob' && u.hp < u.max * .3 && D(s.moi, u) < 9 && !danger) q += 20; // laisse le coup final au joueur
    if (q < m) { m = q; c = u; }
  }
  if (c && m < 20) { tente(s, h, c, danger); h.cible = c.id; if (h.range > 5 && c.k === 'mob' && c.range < 4 && D(h, c) < 3.5 && h.atk > .3) { h.cible = null; const l = D(h, c) || 1; s.va(h, h.x + (h.x - c.x) / l * 3, h.z + (h.z - c.z) / l * 3); } return; }
  h.cible = null; const l = Math.hypot(o.x - h.x, o.z - h.z), sous = s.relais[o.v]?.[s.front[o.v]]; if (o.k === 'voie' && sous && D(h, sous) < sous.range + 1.5 && ![...s.U.values()].some(v => v.team === 0 && v.k === 'mob' && D(v, sous) < 9)) { const V = s.w.voies[o.v], p = V.at(Math.min(V.L - 3, V.proj(h.x, h.z) + 5)); s.va(h, p[0], p[1]); return; }
  if (l > o.r) { if (!h.path.length || Math.hypot(h.path.at(-1)[0] - o.x, h.path.at(-1)[1] - o.z) > 2.5) s.va(h, o.x, o.z); } else h.path = [];
}
