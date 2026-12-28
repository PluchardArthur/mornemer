import { RAR, TYPES, STATS, SUFF, PREF, FX, CLASSES, SLOTS } from './data.js';
const pick = (r, a) => a[Math.floor(r() * a.length)];
const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '').slice(0, 16);
export const r1 = v => Math.round(v * 10) / 10;
export const budget = (l, r) => (10 + 2 * l) * RAR[r].m;
/** boost > 1 : meilleurs tirages (élites, boss, coffres) */
export function rollRarity(rng, boost = 1, min = 0) {
  let x = rng(), a = 0;
  for (let i = 4; i > 0; i--) { a += RAR[i].p * boost; if (x < a) return Math.max(min, i); }
  return min;
}
export function makeItem(rng, l, r, cls, t) {
  t ||= pick(rng, Object.keys(TYPES)); const T = TYPES[t], main = CLASSES[cls]?.stat || 'pui';
  const pool = [...new Set(T.ok.split(' '))], bon = [], part = budget(l, r) / RAR[r].b;
  while (bon.length < RAR[r].b) { // tirage pondéré, sans doublon
    const w = pool.map(s => s === main ? 3 : ['pui', 'agi', 'esp'].includes(s) ? .5 : s === 'soin' && cls !== 'chantemaree' ? .4 : 1.4);
    let x = rng() * w.reduce((a, b) => a + b), i = 0; while ((x -= w[i]) > 0 && i < w.length - 1) i++;
    bon.push(rollBonus(rng, pool.splice(i, 1)[0], part));
  }
  const f = T.fix === 'main' ? main : T.fix, fv = r1((4 + l * 1.25) * (t === 'arme' ? 1.7 : 1) * STATS[f].v);
  const name = pick(rng, T.names) + (PREF[r] ? ' ' + PREF[r] : '') + (r < 3 ? ' ' + SUFF[bon[0][0]] : '');
  const it = { id: uid(), t, n: name, l, r, f: [f, fv], b: bon, v: Math.round((4 + l * 2.2) * RAR[r].m ** 2) };
  if (r === 4) it.fx = pick(rng, Object.keys(FX));
  return it;
}
export function rollBonus(rng, s, part) { const q = .8 + rng() * .4; return [s, Math.max(.1, r1(part * q * STATS[s].v)), Math.round(q / 1.2 * 100)]; }
/** Relance UN bonus. L'objet ne peut plus changer que ce bonus-là. */
export function reforge(rng, it, i) {
  const have = it.b.map(b => b[0]), pool = [...new Set(TYPES[it.t].ok.split(' '))].filter(s => !have.includes(s) || s === have[i]);
  it.b[i] = rollBonus(rng, pick(rng, pool), budget(it.l, it.r) / RAR[it.r].b); it.rf = i; it.rc = (it.rc || 0) + 1;
}
export const forgeCost = it => Math.round((10 + it.l * 4) * (1 + it.r * .5) * 1.6 ** (it.rc || 0));
export function derive(p) { // statistiques finales du personnage
  const C = CLASSES[p.cls], s = {}; for (const k in STATS) s[k] = 0;
  const base = 5 + p.lvl * 2; s.pui = s.agi = s.esp = base * .5; s[C.stat] = base; s.vit = base * .8;
  const fx = {};
  for (const [k] of SLOTS) { const it = p.eq[k]; if (!it) continue; s[it.f[0]] += it.f[1]; for (const b of it.b) s[b[0]] += b[1]; if (it.fx) fx[it.fx] = 1; }
  const sp = C.spec[p.spec] || {};
  s.crit += 5 + (sp.crit || 0) + s.agi * .05; s.hate += s.agi * .03;
  for (const k in STATS) { if (STATS[k].cap) s[k] = Math.min(s[k], STATS[k].cap); s[k] = r1(s[k]); }
  return { s, fx, hp: Math.round((90 + p.lvl * 16 + s.vit * 5) * C.hp * (sp.hp || 1) * (p.camp === 'sourds' ? 1.08 : 1)),
    atk: (7 + p.lvl * 2 + s[C.stat] * .85) * C.dmg * (sp.dmg || 1) * (p.camp === 'haleurs' ? 1.08 : 1),
    red: s.arm / (s.arm + 60 + p.lvl * 14), spd: 6.6 * (1 + s.vit2 / 100) * (sp.spd || 1), cdr: (sp.cd || 1) * (1 - s.hate / 100), heal: (1 + s.soin / 100) * (sp.heal || 1), sh: sp.shield || 1 };
}
export const score = it => Math.round((it.f[1] / STATS[it.f[0]].v + it.b.reduce((a, b) => a + b[1] / STATS[b[0]].v, 0)) * 1);
