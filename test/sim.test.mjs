import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, newProfile } from '../src/shared/sim.js'; import { CLASSES, RAR, QUESTS, OBJ, NPCS } from '../src/shared/data.js';
import { makeItem, budget, rollRarity, reforge, derive } from '../src/shared/items.js'; import { ground, near, walk, BRIDGES, SPAWNS, DISCS } from '../src/shared/world.js';
test('objets : bonus sans doublon, tirage entre 80 et 120 %', () => { const ids = new Set(); for (let k = 0; k < 4000; k++) { const r = k % 5, l = 1 + k % 15, it = makeItem(Math.random, l, r, 'poudrier'); ids.add(it.id); assert.equal(it.b.length, RAR[r].b); assert.equal(new Set(it.b.map(b => b[0])).size, it.b.length); for (const b of it.b) assert.ok(b[2] >= 66 && b[2] <= 100); assert.equal(!!it.fx, r === 4); } assert.equal(ids.size, 4000); assert.equal(budget(10, 2), 45); });
test('raretés proches des taux annoncés', () => { const c = [0, 0, 0, 0, 0]; for (let i = 0; i < 2e5; i++) c[rollRarity(Math.random)]++; RAR.forEach((r, i) => assert.ok(Math.abs(c[i] / 2e5 - r.p) < .006)); });
test('refonte : un seul bonus change', () => { const it = makeItem(Math.random, 9, 3, 'cartomage'), o = JSON.stringify(it.b.slice(1)); for (let i = 0; i < 30; i++) reforge(Math.random, it, 0); assert.equal(JSON.stringify(it.b.slice(1)), o); });
test('le monde est accessible', () => {
  for (const o of [...Object.values(OBJ), ...Object.values(NPCS)]) assert.notEqual(ground(o.x, o.z), null, o.n + ' hors sol');
  for (const b of BRIDGES) for (const s of [1, -1]) { const A = DISCS.find(d => d.id === b.a), sx = b.ax - b.ux * 4, sz = b.az - b.uz * 4; let [x, z] = [sx, sz]; for (let i = 0; i < 400; i++) [x, z] = walk(x, z, Math.sign(b.bx - x) * Math.min(.3, Math.abs(b.bx - x)) * Math.abs(b.ux) * 2, Math.sign(b.bz - z) * Math.min(.3, Math.abs(b.bz - z)) * Math.abs(b.uz) * 2); assert.ok(Math.hypot(x - b.bx, z - b.bz) < 6, `${b.a}→${b.b} bloqué`); }
});
test('triche de vitesse et entrées invalides refusées', () => { const s = new Sim(), p = s.add('a', newProfile('T', 'poudrier')); s.step(.06); s.handle('a', { t: 'mv', x: 60, z: 30, a: 0 }); assert.ok(Math.hypot(p.x, p.z - 9) < 1); for (const m of [null, 3, {}, { t: 'mv', x: 'a', z: NaN }, { t: 'sk', i: 99 }, { t: 'accept', q: 'constructor' }, { t: 'eq', id: {} }, { t: 'uneq', s: '__proto__' }, { t: 'sell', ids: 5 }, { t: 'use', o: 'toString' }]) s.handle('a', m); s.step(.06); assert.ok(s.snap('a')); });
// Robot : va vers l'ennemi, attaque, esquive les zones annoncées une fois sur deux.
export function bot(cls, type, lvl, secs = 90, gear = 1) {
  const s = new Sim(), pr = newProfile('Bot', cls); pr.lvl = lvl; if (gear) for (const [k, t] of [['arme', 'arme'], ['torse', 'torse'], ['tete', 'tete'], ['pieds', 'pieds'], ['mains', 'mains'], ['jambes', 'jambes'], ['ann1', 'anneau'], ['amulette', 'amulette'], ['second', 'second']]) pr.eq[k] = makeItem(Math.random, lvl, lvl > 10 ? 2 : 1, cls, t);
  const e = [...s.E.values()].filter(e => e.type === type).sort((a, b) => a.l - b.l)[0]; for (const o of [...s.E.values()]) if (o !== e) s.E.delete(o.id); const p = s.add('b', pr); [p.x, p.z] = walk(e.x, e.z, -9, 0); let t = 0; const saw = new Map(), rg = CLASSES[cls].basic.range;
  while (t < secs && p.hp > 0 && s.E.has(e.id)) {
    t += 1 / 15; const d = Math.hypot(e.x - p.x, e.z - p.z), a = Math.atan2(e.x - p.x, e.z - p.z); let ma = null;
    const haz = s.F.find(f => f.foe && s.inF(f, p.x, p.z, .4) && f.t > .3 && (saw.has(f.id) ? saw.get(f.id) : (saw.set(f.id, Math.random() < .7), saw.get(f.id))));
    if (haz) { ma = haz.safe || haz.ri ? Math.atan2(haz.x - p.x, haz.z - p.z) : Math.atan2(p.x - haz.x, p.z - haz.z); if (haz.delay - haz.t < .3) s.handle('b', { t: 'dodge', a: ma }); } else if (d > rg * .8 + e.T.r) ma = a;
    if (ma !== null && p.lock <= 0) { const [x, z] = walk(p.x, p.z, Math.sin(ma) * p.D.spd / 15, Math.cos(ma) * p.D.spd / 15); s.handle('b', { t: 'mv', x, z, a: ma }); }
    const m = { x: e.x, z: e.z, id: e.id }; if (d < rg + 3) { s.handle('b', { t: 'atk', ...m }); for (const i of [4, 0, 1, 2, 3]) if (!(cls === 'cartomage' && i === 2) && Math.random() < .1) s.handle('b', { t: 'sk', i, ...m }); } if (p.hp < p.D.hp * .45) s.handle('b', { t: 'pot' });
    s.step(1 / 15); s.snap('b');
  }
  return { win: !s.E.has(e.id), t: Math.round(t), hp: Math.round(p.hp / p.D.hp * 100) };
}
test('chaque classe gagne un combat de son niveau', () => { for (const c in CLASSES) { let w = 0; for (let i = 0; i < 8; i++) w += bot(c, 'crabe', 1, 90, 0).win; assert.ok(w >= 6, `${c} ${w}/8`); } });
test('quête principale jouable du début à la fin', () => {
  const s = new Sim(), p = s.add('a', newProfile('T', 'briselame')); p.pr.lvl = 15; s.calc(p); s.E.clear();
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 's1', 's2', 's3', 's4', 's5', 'classe', 'c1', 'c2']) {
    const Q = QUESTS[id], go = o => { p.x = o.x; p.z = o.z; }; go(NPCS[Q.by]); s.handle('a', { t: 'accept', q: id }); assert.ok(p.pr.q[id], id); let g = 0;
    while (p.pr.q[id] && g++ < 60) { const S = Q.steps[p.pr.q[id].s]; if (S.k === 'talk') { go(NPCS[S.npc]); s.handle('a', { t: 'talk', q: id, ch: S.ch?.[0] }); } else if (S.k === 'use') { go(OBJ[S.o]); s.handle('a', { t: 'use', o: S.o, ch: S.ch?.[0] }); } else s.prog(p, S.k, { type: S.e === '*' ? 'crabe' : S.e, zone: S.zone }); }
    assert.ok(!p.pr.q[id], id + ' inachevée');
  } assert.equal(p.pr.camp, 'sourds');
});
if (process.env.BAL) { for (const [y, l] of [['crabe', 1], ['crabe', 3], ['pilleur', 4], ['anguille', 7], ['jardinier', 8], ['mere', 11], ['automate', 12], ['carillonneur', 15]]) { const o = []; for (const c in CLASSES) { let w = 0, t = 0, h = 0; const n = 10; for (let i = 0; i < n; i++) { const r = bot(c, y, l, 240, l > 1); w += r.win; t += r.t; h += r.hp; } o.push(`${c.slice(0, 5)} ${w}/${n} ${Math.round(t / n)}s ${Math.round(h / n)}%`); } console.log(y, l, '|', o.join(' | ')); } }

const party = n => { const s = new Sim(), P = []; s.step(.05); for (let i = 0; i < n; i++) { const p = s.add('p' + i, newProfile('J' + i, 'briselame')); p.x = i; P.push(p); } return [s, P]; };
test('groupe : 4 au plus, récompenses partagées, départ du chef', () => {
  const [s, P] = party(5); for (let i = 1; i < 5; i++) { s.handle('p0', { t: 'inv', id: 'p' + i }); s.handle('p' + i, { t: 'yes', id: 'p0', w: 'g' }); } assert.equal(s.mates(P[0]).length, 4); assert.equal(P[4].g, 0);
  P[1].pr.q.m1 = { s: 0, n: 0 }; const e = s.spawn('crabe', 0, 5, 1, 'quai'); P[3].x = 200; s.hit(P[0], e, 999, {}, 0); assert.ok(P[1].pr.xp > 0); assert.equal(P[1].pr.q.m1.n, 1); assert.equal(P[3].pr.xp, 0); assert.equal(P[4].pr.xp, 0);
  s.remove('p0'); assert.equal(s.G.get(P[1].g).lead, 'p1'); s.handle('p2', { t: 'quit' }); s.handle('p3', { t: 'quit' }); assert.equal(P[1].g, 0); assert.equal(s.G.size, 0);
  s.handle('p1', { t: 'yes', id: 'p2', w: 'g' }); assert.equal(P[1].g, 0, 'accepter sans invitation');
});
test('échange : double validation, aucun objet dupliqué ni perdu', () => {
  const [s, [a, b]] = party(2), I = makeItem(Math.random, 1, 1, 'poudrier'), K = makeItem(Math.random, 1, 2, 'poudrier'); K.k = 1; a.pr.inv.push(I, K); a.pr.gold = 50;
  s.handle('p0', { t: 'trade', id: 'p1' }); s.handle('p1', { t: 'yes', id: 'p0', w: 't' }); assert.ok(a.tr); s.handle('p0', { t: 'trset', ids: [I.id, K.id, I.id, 'x'], g: 9999 }); assert.deepEqual(a.tr.s.p0.ids, [I.id]); assert.equal(a.tr.s.p0.g, 50);
  s.handle('p1', { t: 'trok' }); s.handle('p0', { t: 'trset', ids: [I.id], g: -5 }); s.handle('p0', { t: 'trok' }); assert.ok(a.tr, 'un changement annule la validation adverse'); s.handle('p0', { t: 'sell', ids: [I.id] }); assert.equal(a.pr.inv.length, 2);
  s.handle('p1', { t: 'trok' }); assert.equal(a.tr, null); assert.deepEqual(b.pr.inv.map(i => i.id), [I.id]); assert.deepEqual(a.pr.inv.map(i => i.id), [K.id]); assert.equal(a.pr.gold + b.pr.gold, 70);
  s.handle('p0', { t: 'trade', id: 'p1' }); s.handle('p1', { t: 'yes', id: 'p0', w: 't' }); s.remove('p1'); assert.equal(a.tr, null);
});
test('réanimation et boss adaptés au nombre de joueurs', () => {
  const [s, [a, b]] = party(2); b.hp = 0; s.handle('p0', { t: 'rev', id: 'p1' }); for (let i = 0; i < 60; i++) s.step(.05); assert.ok(b.hp > 0);
  const e = [...s.E.values()].find(e => e.type === 'mere'), h = e.mh; for (const p of [a, b]) { p.x = e.x + 3; p.z = e.z; p.inv = 99; } s.step(.05); s.step(.05); assert.equal(e.mh, Math.round(h * 1.65)); for (const p of [a, b]) { p.x = 0; p.z = 0; } for (let i = 0; i < 400; i++) s.step(.05); assert.equal(e.mh, h);
});
