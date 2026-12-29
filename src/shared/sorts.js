// Les 24 compétences. Chaque fonction reçoit (sim, héros, c) avec c = { x, z : point visé, dx, dz : direction, d : dégâts, n : rang - 1 }.
import { HEROS } from './data.js';
const col = h => HEROS[h.cls].col, D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cone = (s, h, c, r, cos) => s.autour(h.x, h.z, r, h.team).filter(u => { const l = D(u, h) || 1; return l < u.r + 1 || ((u.x - h.x) * c.dx + (u.z - h.z) * c.dz) / l > cos; });
const vise = (s, h, c, r, f = () => 1) => s.autour(h.x, h.z, r, h.team).filter(u => u.k !== 'leurre' && f(u)).sort((a, b) => D(a, c) - D(b, c))[0];

export const SORTS = {
  vesper: {
    A(s, h, c) { const g = Math.min(2.6, Math.hypot(c.x - h.x, c.z - h.z)); s.fonce(h, h.x + c.dx * g, h.z + c.dz * g, 26, () => { for (const u of cone(s, h, c, 3.6, .1)) { const b = s.dos(h, u); s.blesse(h, u, (c.d + h.ad * .8) * (b ? 1.5 : 1), { sort: true }); if (b) s.fx('étincelle', u.x, u.z, 1.4, 0xffffff); } s.fx('arc', h.x, h.z, 3.6, col(h), { a: Math.atan2(c.dx, c.dz) }); }); },
    Z(s, h, c) {
      const o = { k: 'double', src: h, team: 0, x: h.x, z: h.z, dx: c.dx, dz: c.dz, v: 20, port: 11, r: 1, perce: true, touche: u => s.blesse(h, u, c.d + h.ad * .3, { sort: true }) }; let q = null; o.mort = p => { const [x, z] = s.w.clamp(p.x, p.z); q = s.zone({ k: 'double', x, z, r: 1, dur: 3.4, team: 0, face: Math.atan2(c.dx, c.dz) }); }; s.proj(o); const p = s.P.at(-1);
      h.recast = { s: 'Z', t: s.t + 3.9, f: () => { const a = q || p, [x, z] = s.w.clamp(a.x, a.z), ax = h.x, az = h.z; s.fx('halo', ax, az, 1.6, col(h)); s.fx('halo', x, z, 1.6, col(h)); h.x = x; h.z = z; h.path = []; h.dash = null; a.x = ax; a.z = az; s.emit('swap', { u: h.id }); } };
    },
    E(s, h, c) { const u = vise(s, h, c, 6); if (!u) return false; s.blesse(h, u, c.d + h.ad * .4, { sort: true }); s.buff(u, 'lent', 3, .4); s.buff(h, 'vite', 3, .4); u.vol = { t: s.t + 4, h }; s.fx('lien', h.x, h.z, 1, col(h), { x2: u.x, z2: u.z }); },
    R(s, h, c) {
      s.buff(h, 'invis', 3); s.buff(h, 'vite', 3, .3); const bx = c.x, bz = c.z; s.fx('fumée', h.x, h.z, 2.5, col(h));
      s.after(3, () => { if (h.mort) return; const u = s.autour(h.x, h.z, 10, 0).filter(u => u.k !== 'leurre').sort((a, b) => ((b.k === 'boss') - (a.k === 'boss')) || b.hp - a.hp || D(a, { x: bx, z: bz }) - D(b, { x: bx, z: bz }))[0]; if (!u) return; const [x, z] = s.w.clamp(u.x - Math.sin(u.face) * (u.r + 1), u.z - Math.cos(u.face) * (u.r + 1)); h.x = x; h.z = z; h.cible = u.id; h.path = []; for (let i = 0; i < 4; i++) s.after(i * .13, () => { if (u.mort) return; s.blesse(h, u, c.d + h.ad * .5, { sort: true, x: h.x, z: h.z }); s.fx('arc', u.x + Math.sin(i * 1.6), u.z + Math.cos(i * 1.6), 2.6, col(h), { a: i * 1.6 + 3.14 }); }); });
    },
  },
  karu: {
    A(s, h, c) { s.after(.1, () => { for (const u of cone(s, h, c, 4.6, .2)) { s.blesse(h, u, c.d + h.ad * .6, { sort: true }); s.pousse(u, u.x - h.x + c.dx, u.z - h.z + c.dz, 4.2); } s.fx('arc', h.x, h.z, 4.6, col(h), { a: Math.atan2(c.dx, c.dz) }); }); },
    Z(s, h, c) { s.zone({ k: 'mur', x: c.x, z: c.z, nx: c.dx, nz: c.dz, l: 4.2, r: 4.2, dur: 4, team: 0 }); s.fx('impact', c.x, c.z, 3, col(h)); },
    E(s, h, c) { const v = c.d + h.max * .08, a = s.H.filter(o => o !== h && !o.mort && D(o, h) < 11).sort((a, b) => D(a, h) - D(b, h))[0]; for (const o of [h, a]) if (o) { s.bouclier(o, v, 4.5); s.fx('halo', o.x, o.z, 1.8, col(h)); } },
    R(s, h, c) { s.zone({ k: 'immeuble', x: c.x, z: c.z, r: 5.2, dur: 1, team: 0 }); s.after(.95, () => { s.zoneDmg(h, c.x, c.z, 5.2, c.d + h.ad * .5, u => s.buff(u, 'stun', 1.6)); s.fx('boom', c.x, c.z, 5.2, col(h), { fort: 1 }); }); },
  },
  oxane: {
    A(s, h, c) { const u = vise(s, h, c, 10.5); if (!u) return false; const vus = new Set(); const va = (de, u, n) => s.proj({ k: 'particule', src: h, team: 0, x: de.x, z: de.z, but: u, v: 24, f: () => { vus.add(u.id); s.blesse(h, u, c.d * (1 - n * .12) + h.ad * .3, { sort: true, x: de.x, z: de.z }); if (n < 3) { const v = s.autour(u.x, u.z, 6.5, 0).filter(v => !vus.has(v.id) && v.k !== 'leurre').sort((a, b) => D(a, u) - D(b, u))[0]; if (v) va(u, v, n + 1); } } }); va(h, u, 0); },
    Z(s, h, c) { s.zone({ k: 'trou', x: c.x, z: c.z, r: 4.6, dur: 1.4, team: 0, tire: 5.5, pas: .35, f: z => s.zoneDmg(h, z.x, z.z, 4.6, c.d * .3, u => s.buff(u, 'lent', .8, .35)) }); },
    E(s, h, c) { s.buff(h, 'inv', 1); s.fonce(h, c.x, c.z, 16, null, true); s.fx('fumée', h.x, h.z, 1.5, col(h)); },
    R(s, h, c) { s.zone({ k: 'trou', gros: 1, x: c.x, z: c.z, r: 8, dur: 2.2, team: 0, tire: 6.5, pas: .5, f: z => s.zoneDmg(h, z.x, z.z, 8, c.d * .1), fin: z => { const n = Math.min(8, s.autour(z.x, z.z, 7, 0).length); s.zoneDmg(h, z.x, z.z, 7.5, c.d * (1 + n * .1)); s.fx('boom', z.x, z.z, 7.5, col(h), { fort: 1 }); } }); },
  },
  milo: {
    A(s, h, c) { const b = p => { s.zoneDmg(h, p.x, p.z, 2.4, c.d + h.ad * .7); s.fx('boom', p.x, p.z, 2.4, col(h)); }; s.proj({ k: 'missile', src: h, team: 0, x: h.x, z: h.z, dx: c.dx, dz: c.dz, v: 24, port: 18, r: .8, touche: () => 0, mort: b }); },
    Z(s, h, c) { s.zone({ k: 'sauce', x: c.x, z: c.z, r: 3.4, dur: 4, team: 0, pas: .5, f: z => s.zoneDmg(h, z.x, z.z, 3.4, c.d * .5 + h.ad * .06, u => s.buff(u, 'lent', .7, .35)) }); },
    E(s, h, c) { s.fonce(h, h.x - c.dx * 6 * s.elan(), h.z - c.dz * 6 * s.elan(), 20); for (let i = 0; i < 4; i++) s.after(i * .08, () => { const u = s.proche(h, 11, u => u.k !== 'leurre'); if (u) s.proj({ k: 'tir-milo', src: h, team: 0, x: h.x, z: h.z, but: u, v: 28, f: () => s.blesse(h, u, c.d + h.ad * .3, { sort: true }) }); }); },
    R(s, h, c) { s.buff(h, 'boom', 6); s.zone({ k: 'rage', suit: h, x: h.x, z: h.z, r: 2, dur: 6, team: 0, pas: .2, f: () => { const l = s.autour(h.x, h.z, 11, 0).filter(u => u.k !== 'leurre'); const u = l[Math.floor(s.rnd() * l.length)]; if (u) s.proj({ k: 'mini', src: h, team: 0, x: h.x + Math.sin(s.t * 3) * 1.4, z: h.z + Math.cos(s.t * 3) * 1.4, but: u, v: 24, y: 2.6, f: () => { s.blesse(h, u, c.d + h.ad * .25, { sort: true }); s.fx('étincelle', u.x, u.z, 1, col(h)); } }); } }); },
  },
  dj: {
    A(s, h, c) { s.proj({ k: 'onde', src: h, team: 0, x: h.x, z: h.z, dx: c.dx, dz: c.dz, v: 17, port: 10, r: 2.4, perce: true, touche: u => { s.blesse(h, u, c.d + h.ad * .4, { sort: true }); s.pousse(u, c.dx, c.dz, 3); s.buff(u, 'lent', 2, .4); } }); },
    Z(s, h, c) { s.zone({ k: 'refrain', suit: h, x: h.x, z: h.z, r: 7.5, dur: 1.9, team: 0, pas: .8, f: () => { s.fx('onde', h.x, h.z, 7.5, col(h)); for (const a of s.H) if (!a.mort && D(a, h) < 7.5) s.soigne(h, a, c.d + h.lvl * 3); } }); },
    E(s, h, c) { const a = s.H.filter(o => !o.mort && o !== h && D(o, h) < 13).sort((a, b) => D(a, c) - D(b, c))[0]; for (const o of [h, a]) if (o) { s.buff(o, 'vite', 4, .3 + c.n * .05); s.buff(o, 'cadence', 4, .4 + c.n * .15); s.fx('halo', o.x, o.z, 1.8, col(h)); } },
    R(s, h, c) { s.zone({ k: 'drop', suit: h, x: h.x, z: h.z, r: 9.5, dur: 2, team: 0, fin: () => { for (const a of s.H) if (!a.mort && D(a, h) < 9.5) s.soigne(h, a, c.d); for (const u of s.autour(h.x, h.z, 9.5, 0)) { s.blesse(h, u, c.d * .5, { sort: true }); s.buff(u, 'stun', 2.6); s.buff(u, 'danse', 2.6); } s.fx('boom', h.x, h.z, 9.5, col(h), { fort: 1 }); s.emit('drop'); } }); },
  },
  essaim: {
    A(s, h, c) { s.zone({ k: 'morsures', suit: h, x: h.x, z: h.z, r: 3.8, dur: 4, team: 0, pas: .5, f: z => s.zoneDmg(h, z.x, z.z, 3.8, c.d * .5 + h.ad * .1) }); },
    Z(s, h, c) { s.buff(h, 'inv', .7); s.buff(h, 'disperse', .7); const [x, z] = s.w.clamp(c.x, c.z); h.path = []; s.fonce(h, x, z, Math.max(8, D(h, { x, z }) / .6), () => { s.zoneDmg(h, h.x, h.z, 3, 40 + h.ad * .6); s.fx('halo', h.x, h.z, 3, col(h)); }, true); },
    E(s, h, c) { const u = vise(s, h, c, 4.8, u => u.k === 'mob' && u.hp < u.max * .35); if (!u) return false; s.fx('lien', h.x, h.z, 1, col(h), { x2: u.x, z2: u.z }); s.blesse(h, u, 1e5, { sort: true, x: h.x, z: h.z }); s.soigne(h, h, c.d); h.mange++; s.recalc(h); },
    R(s, h, c) { s.buff(h, 'geant', 10); s.bouclier(h, h.max * .35, 10); s.zone({ k: 'signal', suit: h, x: h.x, z: h.z, r: 5, dur: 10, team: 0, pas: .5, f: z => s.zoneDmg(h, z.x, z.z, 5, c.d * .5) }); for (const u of s.autour(h.x, h.z, 9, 0)) if (u.k === 'mob') { u.team = 0; u.converti = s.t + 12; u.or = 0; u.cible = null; u.hp = Math.max(u.hp, u.max * .6); s.fx('halo', u.x, u.z, 1.5, col(h)); } s.fx('onde', h.x, h.z, 9, col(h)); },
  },
};
