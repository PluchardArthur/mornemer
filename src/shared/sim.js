// Simulation autoritaire. Tourne à l'identique dans le Durable Object (en ligne) et dans le navigateur (solo).
import { CLASSES, FOES, NPCS, OBJ, QUESTS, SLOTS, TYPES, LVL_MAX, xpNeed } from './data.js';
import { ground, walk, tide, discAt, DISCS, SPAWNS, AIR, PROPS } from './world.js';
import { makeItem, rollRarity, reforge, forgeCost, derive, r1 } from './items.js';
const R = Math.random, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = v => Number.isFinite(v) ? v : 0;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), f1 = v => Math.round(v * 100) / 100;
export const INV = 40, POTIONS = 4, GROUPE = 4;
let NID = 1;
export const newProfile = (name, cls) => ({ name, cls, lvl: 1, xp: 0, gold: 20, inv: [], eq: { arme: makeItem(R, 1, 0, cls, 'arme') }, q: {}, done: {}, pot: POTIONS, x: 0, z: 9, spec: -1 });

export class Sim {
  constructor() {
    this.t = 0; this.P = new Map(); this.E = new Map(); this.F = []; this.S = []; this.C = []; this.lowN = -1; this.wasLow = true; this.G = new Map();
    for (const [zone, type, n, l0, l1, c, inner] of SPAWNS) for (let i = 0; i < n; i++) {
      const d = DISCS.find(d => d.id === zone); let x, z, k = 0;
      do { const a = R() * 6.283, q = c ? Math.sqrt(R()) * c[2] : (inner || 5) + Math.sqrt(R()) * (d.r - 6 - (inner || 5)); x = (c ? c[0] : d.x) + Math.cos(a) * q; z = (c ? c[1] : d.z) + Math.sin(a) * q; }
      while (++k < 60 && (ground(x, z) === null || PROPS.some(p => hyp(p.x - x, p.z - z) < p.r + 1.6) || AIR.some(a => hyp(a.x - x, a.z - z) < 7) || [...this.E.values()].some(e => hyp(e.hx - x, e.hz - z) < 4)));
      this.spawn(type, x, z, l0 + Math.floor(R() * (l1 - l0 + 1)), zone);
    }
  }
  spawn(type, x, z, l, zone, own) {
    const T = FOES[type], hp = Math.round((60 + l * 62 + l * l * 5) * T.hp), id = NID++;
    const e = { id, type, T, l, zone, x, z, hx: x, hz: z, a: R() * 6, hp, mh: hp, st: 'idle', cd: T.atk.map(() => R() * 2), gcd: 0, dmg: new Map(), own, wt: R() * 4, pulse: 0 };
    this.E.set(id, e); return e;
  }
  // ---------- joueurs ----------
  add(id, prof) {
    const p = { id, pr: prof, x: num(prof.x), z: num(prof.z), a: 0, hp: 1, sh: 0, shT: 0, cd: [0, 0, 0, 0, 0], bcd: 0, dcd: 0, res: 0, out: [], lock: 0, inv: 0, root: 0, stun: 0, buff: 0, stealth: 0, mines: [], drops: [], opened: {}, bud: 2, lastT: this.t, pcd: 0, hitT: -99, air: 0, dirty: true, tgt: 0, g: 0, ask: new Map(), tr: null, rv: null };
    const h = ground(p.x, p.z); if (h === null || discAt(p.x, p.z)?.id === 'foret') { p.x = 0; p.z = 9; }
    this.calc(p); p.hp = p.D.hp; this.P.set(id, p); p.out.push({ k: 'warp', x: p.x, z: p.z, d: 0 }); return p;
  }
  remove(id) { const p = this.P.get(id); if (p) { this.leaveG(p); this.endT(p, `${p.pr.name} est parti.`); this.sync(p); this.P.delete(id); this.F = this.F.filter(f => f.own !== p); } return p?.pr; }
  sync(p) { p.pr.x = f1(p.x); p.pr.z = f1(p.z); }
  calc(p) { const old = p.D?.hp; p.D = derive(p.pr); if (old) p.hp = Math.min(p.D.hp, p.hp + Math.max(0, p.D.hp - old)); p.dirty = true; }
  ev(x, z, o) { for (const p of this.P.values()) if (hyp(p.x - x, p.z - z) < 70) p.out.push(o); }
  msg(p, t, c) { p.out.push({ k: 'msg', t, c }); }
  handle(id, m) {
    const p = this.P.get(id); if (!p || !m || typeof m !== 'object') return;
    const pr = p.pr; if (p.tr && ['sell', 'forge', 'eq', 'uneq', 'lockit', 'buy'].includes(m.t)) return this.msg(p, "Termine d'abord l'échange.", 'bad');
    switch (m.t) {
      case 'who': p.out.push({ k: 'who', l: [...this.P.values()].map(q => [q.id, q.pr.name, q.pr.cls, q.pr.lvl, discAt(q.x, q.z)?.n || 'Passerelle', q.g ? 1 : 0, hyp(q.x - p.x, q.z - p.z) < 15 ? 1 : 0]) }); return;
      case 'inv': return this.invite(p, this.P.get(String(m.id)), 'g');
      case 'trade': return this.invite(p, this.P.get(String(m.id)), 't');
      case 'yes': return this.yes(p, String(m.id), m.w === 't' ? 't' : 'g');
      case 'no': p.ask.delete((m.w === 't' ? 't' : 'g') + m.id); return;
      case 'quit': return this.leaveG(p);
      case 'kick': { const G = this.G.get(p.g), q = this.P.get(String(m.id)); if (G && G.lead === p.id && q && q !== p && q.g === p.g) this.leaveG(q, 1); return; }
      case 'rev': { const q = this.P.get(String(m.id)); if (this.can(p) && q && q !== p && q.hp <= 0 && hyp(q.x - p.x, q.z - p.z) < 5 && !p.rv) { p.rv = { q, t: 2.5, x: p.x, z: p.z, h: p.hitT }; this.msg(p, `Tu relèves ${q.pr.name}. Ne bouge plus.`); this.msg(q, `${p.pr.name} te relève.`); } return; }
      case 'trset': return this.setT(p, m);
      case 'trok': return this.okT(p);
      case 'trx': return this.endT(p, 'Échange annulé.');
      case 'mv': return this.mv(p, m);
      case 'atk': return this.basic(p, m);
      case 'sk': return this.cast(p, m.i | 0, m);
      case 'dodge': return this.dodge(p, num(m.a));
      case 'pot': if (pr.pot > 0 && p.pcd <= 0 && p.hp > 0 && p.hp < p.D.hp) { pr.pot--; p.pcd = 8; this.heal(p, p, p.D.hp * .4); p.dirty = true; } return;
      case 'use': return this.use(p, m);
      case 'accept': return this.accept(p, String(m.q));
      case 'talk': return this.talkQ(p, String(m.q), m.ch);
      case 'eq': return this.equip(p, String(m.id));
      case 'uneq': { const s = String(m.s); if (Object.hasOwn(pr.eq, s) && pr.eq[s] && pr.inv.length < INV) { pr.inv.push(pr.eq[s]); delete pr.eq[s]; this.calc(p); } return; }
      case 'lockit': { const it = pr.inv.find(i => i.id === m.id); if (it) { it.k = it.k ? 0 : 1; p.dirty = true; } return; }
      case 'sell': { if (!this.at(p, 'basile')) return; const ids = new Set(Array.isArray(m.ids) ? m.ids.slice(0, INV) : []); let g = 0, n = 0; pr.inv = pr.inv.filter(i => { if (ids.has(i.id) && !i.k) { g += i.v; n++; return false; } return true; }); if (n) { pr.gold += g; this.msg(p, `${n} objet${n > 1 ? 's' : ''} vendu${n > 1 ? 's' : ''} : +${g} sols`, 'gold'); p.dirty = true; } return; }
      case 'buy': { const c = 40 + pr.lvl * 25; if (!this.at(p, 'basile')) return; if (pr.gold < c) return this.msg(p, 'Pas assez de sols.', 'bad'); if (pr.inv.length >= INV) return this.msg(p, 'Inventaire plein.', 'bad'); pr.gold -= c; this.give(p, makeItem(R, pr.lvl, rollRarity(R, 1.6, 1), pr.cls)); return; }
      case 'forge': {
        if (!this.at(p, 'fernoue')) return; const it = [...pr.inv, ...Object.values(pr.eq)].find(i => i && i.id === m.id), i = m.i | 0; if (!it || !it.b[i]) return;
        if (it.rf !== undefined && it.rf !== i) return this.msg(p, 'Un seul bonus par objet peut être refondu.', 'bad');
        const c = forgeCost(it); if (pr.gold < c) return this.msg(p, 'Pas assez de sols.', 'bad'); pr.gold -= c; reforge(R, it, i); this.calc(p); p.out.push({ k: 'forge' }); return;
      }
      case 'spec': if (pr.lvl >= 10 && (m.i === 0 || m.i === 1)) { pr.spec = m.i; this.calc(p); } return;
      case 'res': if (p.hp <= 0) this.revive(p); return;
      case 'chat': { const s = String(m.s || '').replace(/\s+/g, ' ').trim().slice(0, 140); if (s && this.t - (p.chatT ?? -9) > .8) { p.chatT = this.t; if (m.g && !p.g) this.msg(p, "Tu n'es dans aucun groupe.", 'bad'); else for (const q of this.P.values()) if (!m.g || q.g === p.g) q.out.push({ k: 'chat', n: pr.name, i: p.id, s, g: m.g ? 1 : 0 }); } return; }
    }
  }
  // ---------- jouer ensemble ----------
  mates(p) { return p.g ? this.G.get(p.g).m.map(i => this.P.get(i)).filter(Boolean) : [p]; }
  invite(p, q, w) {
    if (!q || q === p) return; const G = this.G.get(p.g);
    if (w === 'g') { if (q.g) return this.msg(p, `${q.pr.name} a déjà un groupe.`, 'bad'); if (G && G.m.length >= GROUPE) return this.msg(p, 'Le groupe est complet.', 'bad'); if (G && G.lead !== p.id) return this.msg(p, 'Seul le chef de groupe peut inviter.', 'bad'); }
    else { if (p.tr || q.tr) return this.msg(p, 'Un échange est déjà en cours.', 'bad'); if (hyp(q.x - p.x, q.z - p.z) > 15) return this.msg(p, `Rapproche-toi de ${q.pr.name}.`, 'bad'); }
    if ((q.ask.get(w + p.id) || 0) > this.t) return this.msg(p, 'Demande déjà envoyée.', 'bad');
    q.ask.set(w + p.id, this.t + 30); q.out.push({ k: 'ask', w, id: p.id, n: p.pr.name, l: p.pr.lvl, c: p.pr.cls }); this.msg(p, `Demande envoyée à ${q.pr.name}.`);
  }
  yes(p, id, w) {
    const q = this.P.get(id), ok = (p.ask.get(w + id) || 0) > this.t; p.ask.delete(w + id); if (!q || !ok) return this.msg(p, "Cette demande n'est plus valable.", 'bad');
    if (w === 't') { if (p.tr || q.tr || hyp(q.x - p.x, q.z - p.z) > 20) return this.msg(p, 'Échange impossible pour le moment.', 'bad'); const T = { s: { [p.id]: { ids: [], g: 0, ok: 0 }, [q.id]: { ids: [], g: 0, ok: 0 } }, p: [p, q] }; p.tr = q.tr = T; return this.showT(T); }
    if (p.g) return this.msg(p, "Quitte d'abord ton groupe.", 'bad'); let G = this.G.get(q.g); if (G && (G.lead !== q.id || G.m.length >= GROUPE)) return this.msg(p, 'Le groupe est complet.', 'bad');
    if (!G) { G = { id: NID++, lead: q.id, m: [q.id] }; q.g = G.id; this.G.set(G.id, G); } G.m.push(p.id); p.g = G.id; for (const o of this.mates(p)) this.msg(o, `${p.pr.name} rejoint le groupe.`, 'gold');
  }
  leaveG(p, kicked) {
    const G = this.G.get(p.g); if (!G) return; for (const o of this.mates(p)) this.msg(o, kicked ? `${p.pr.name} est exclu du groupe.` : `${p.pr.name} quitte le groupe.`); G.m = G.m.filter(i => i !== p.id); p.g = 0;
    if (G.lead === p.id) G.lead = G.m[0]; if (G.m.length < 2) { for (const i of G.m) { const o = this.P.get(i); if (o) o.g = 0; } this.G.delete(G.id); }
  }
  showT(T) { const V = p => { const s = T.s[p.id]; return { it: s.ids.map(i => p.pr.inv.find(o => o.id === i)).filter(Boolean), g: s.g, ok: s.ok }; }; for (const p of T.p) { const q = T.p.find(o => o !== p); p.out.push({ k: 'trade', n: q.pr.name, me: V(p), him: V(q) }); } }
  setT(p, m) { const T = p.tr; if (!T) return; const s = T.s[p.id]; s.ids = [...new Set(Array.isArray(m.ids) ? m.ids.slice(0, 8).map(String) : [])].filter(i => p.pr.inv.some(o => o.id === i && !o.k)); s.g = clamp(Math.floor(num(m.g)), 0, p.pr.gold); for (const k in T.s) T.s[k].ok = 0; this.showT(T); }
  endT(p, why) { const T = p.tr; if (!T) return; for (const o of T.p) { o.tr = null; o.out.push({ k: 'trade' }); if (why) this.msg(o, why); } }
  okT(p) {
    const T = p.tr; if (!T) return; T.s[p.id].ok = 1; const [a, b] = T.p, A = T.s[a.id], B = T.s[b.id]; if (!A.ok || !B.ok) return this.showT(T);
    const take = (o, s) => s.ids.map(i => o.pr.inv.find(x => x.id === i && !x.k)), ia = take(a, A), ib = take(b, B);
    if (ia.includes(undefined) || ib.includes(undefined) || a.pr.gold < A.g || b.pr.gold < B.g) return this.endT(p, 'Échange annulé : un objet a changé.');
    if (a.pr.inv.length - ia.length + ib.length > INV || b.pr.inv.length - ib.length + ia.length > INV) { A.ok = B.ok = 0; for (const o of T.p) this.msg(o, "Il n'y a pas assez de place dans un des inventaires.", 'bad'); return this.showT(T); }
    a.pr.inv = a.pr.inv.filter(i => !ia.includes(i)).concat(ib); b.pr.inv = b.pr.inv.filter(i => !ib.includes(i)).concat(ia); a.pr.gold += B.g - A.g; b.pr.gold += A.g - B.g; a.dirty = b.dirty = true;
    this.endT(p, 'Échange conclu.'); this.onSave?.([a.id, b.id]);
  }
  at(p, npc) { const n = NPCS[npc]; return n && p.hp > 0 && hyp(n.x - p.x, n.z - p.z) < 6; }
  mv(p, m) {
    if (p.hp <= 0 || p.lock > 0) return;
    if (Number.isFinite(m.a)) p.a = wrap(m.a);
    const x = num(m.x), z = num(m.z), d = hyp(x - p.x, z - p.z); if (d < .001) return;
    if (p.root > 0 || p.stun > 0) { if (d > .6) p.out.push({ k: 'warp', x: p.x, z: p.z, d: 0 }); return; }
    if (d > p.bud || ground(x, z) === null) { p.out.push({ k: 'warp', x: p.x, z: p.z, d: 0 }); return; } // vitesse et terrain vérifiés
    const [wx, wz] = walk(p.x, p.z, x - p.x, z - p.z);
    if (hyp(wx - x, wz - z) > 1.2) { p.x = wx; p.z = wz; p.out.push({ k: 'warp', x: wx, z: wz, d: 0 }); return; }
    p.bud -= d; p.x = x; p.z = z;
  }
  dash(p, a, dist, dur) { const [x, z] = walk(p.x, p.z, Math.sin(a) * dist, Math.cos(a) * dist); const o = [p.x, p.z]; p.x = x; p.z = z; p.lock = dur; p.out.push({ k: 'warp', x, z, d: dur }); return o; }
  dodge(p, a) {
    if (p.hp <= 0 || p.dcd > 0 || p.root > 0 || p.stun > 0) return;
    p.dcd = 1.6; p.inv = .42; p.a = a; this.dash(p, a, 6, .28); this.ev(p.x, p.z, { k: 'act', id: p.id, a: 'dodge' });
    if (p.D.fx.sel) this.shield(p, p.D.hp * .12, 4);
  }
  revive(p) { p.hp = p.D.hp; p.x = 0; p.z = 9; p.stun = p.root = p.sh = p.res = 0; p.pr.pot = POTIONS; p.inv = 2; p.dirty = true; p.out.push({ k: 'warp', x: 0, z: 9, d: 0 }); }
  shield(p, v, d) { p.sh = Math.min(p.D.hp * .6, Math.max(p.sh, v * p.D.sh)); p.shT = d; }
  heal(src, p, v) { if (p.hp <= 0) return; v = Math.min(p.D.hp - p.hp, v); if (v < 1) return; p.hp += v; this.ev(p.x, p.z, { k: 'n', x: f1(p.x), z: f1(p.z), v: Math.round(v), c: 'h' }); }
  // ---------- combat ----------
  aim(p, m, range) {
    let ax = num(m.x), az = num(m.z), d = hyp(ax - p.x, az - p.z); if (!Number.isFinite(d) || (!ax && !az)) { ax = p.x + Math.sin(p.a) * 5; az = p.z + Math.cos(p.a) * 5; d = 5; }
    const T = this.E.get(m.id | 0); let tgt = T && hyp(T.x - p.x, T.z - p.z) < range + 3 + T.T.r ? T : null;
    if (!tgt) { let b = 4.5; for (const e of this.E.values()) { const q = hyp(e.x - ax, e.z - az) - e.T.r; if (q < b && hyp(e.x - p.x, e.z - p.z) < range + 2 + e.T.r) { b = q; tgt = e; } } }
    if (tgt) { ax = tgt.x; az = tgt.z; d = hyp(ax - p.x, az - p.z); }
    if (d > range) { ax = p.x + (ax - p.x) / d * range; az = p.z + (az - p.z) / d * range; }
    return { x: ax, z: az, a: d > .05 ? Math.atan2(ax - p.x, az - p.z) : p.a, tgt };
  }
  can(p) { return p.hp > 0 && p.stun <= 0 && p.lock <= 0; }
  basic(p, m) {
    if (!this.can(p) || p.bcd > 0) return; const B = CLASSES[p.pr.cls].basic; p.bcd = B.cd * (1 - p.D.s.hate / 100) - .02;
    const A = this.aim(p, m, B.range); p.a = A.a; this.ev(p.x, p.z, { k: 'act', id: p.id, a: 'atk', d: f1(A.a) });
    if (B.k === 'melee') this.melee(p, B, A.a, 1); else this.shoot(p, B, A.a, 0);
    this.gain(p, 4);
  }
  gain(p, v) { p.res = clamp(p.res + v, 0, 100); }
  cast(p, i, m) {
    const c = p.pr.cls, S = CLASSES[c].sk[i]; if (!S || !this.can(p) || p.cd[i] > 0) return;
    const A = this.aim(p, m, S.range || (S.at === 'aim' || S.k === 'mine' ? 20 : S.dist ? 40 : 12));
    if (S.k === 'behind' && !A.tgt) return this.msg(p, 'Aucune cible à portée.', 'bad');
    if ((S.k === 'dash' || S.k === 'behind' || S.k === 'decoy') && p.root > 0) return this.msg(p, 'Immobilisé !', 'bad');
    if (S.k === 'deton' && !p.mines.length) return this.msg(p, 'Aucune charge posée.', 'bad');
    p.cd[i] = S.cd * p.D.cdr; if (S.k !== 'buff' && S.k !== 'heal') p.a = A.a; const sk = i + 1;
    this.ev(p.x, p.z, { k: 'act', id: p.id, a: S.ult ? 'ult' : 'sk', d: f1(p.a), s: i, c });
    if (c !== 'briselame' && c !== 'harponnier') this.gain(p, 6);
    let mul = 1;
    if (c === 'cartomage' && p.res >= 100 && S.m) { mul = 1.5; p.res = 0; this.msg(p, 'Encre pleine : sort renforcé', 'gold'); }
    switch (S.k) {
      case 'melee': if (S.tens) { mul += p.res / 100 * 1.2; p.res = 0; } this.melee(p, S, A.a, sk, mul); break;
      case 'proj': this.shoot(p, S, A.a, sk, mul); break;
      case 'buff': {
        const g = S.group ? [...this.P.values()].filter(q => hyp(q.x - p.x, q.z - p.z) < S.group) : [p];
        for (const q of g) { if (S.shield) this.shield(q, q.D.hp * S.shield * (S.group ? p.D.heal : 1), S.dur); if (S.heal) this.heal(p, q, p.D.atk * S.heal * p.D.heal); }
        if (S.taunt) for (const e of this.E.values()) if (hyp(e.x - p.x, e.z - p.z) < S.taunt && e.type !== 'corail') { e.taunt = p; e.tauntT = 5; e.dmg.set(p, (e.dmg.get(p) || 0) + 1); }
        this.ring(p, S.group || S.taunt, 'b'); break;
      }
      case 'dash': {
        const D = S.k && hyp(num(m.x) - p.x, num(m.z) - p.z), a = !A.tgt || c === 'cartomage' ? (D > .5 ? Math.atan2(num(m.x) - p.x, num(m.z) - p.z) : p.a) : A.a; p.a = a;
        const [ox, oz] = this.dash(p, a, S.blink || c === 'harponnier' ? clamp(A.tgt && c === 'harponnier' ? hyp(A.x - p.x, A.z - p.z) - 1.5 : D, 2, S.dist) : S.dist, S.blink ? .05 : .32); p.inv = Math.max(p.inv, .3);
        if (S.r) for (const e of this.E.values()) { const L = hyp(p.x - ox, p.z - oz) || 1, u = clamp(((e.x - ox) * (p.x - ox) + (e.z - oz) * (p.z - oz)) / L / L, 0, 1); if (hyp(e.x - ox - (p.x - ox) * u, e.z - oz - (p.z - oz) * u) < S.r + e.T.r) this.hit(p, e, S.m * mul, S, sk); }
        break;
      }
      case 'area': {
        if (S.press) { mul += p.res * S.press; p.res = 0; }
        if (S.det) this.boom(p, CLASSES.poudrier.sk[2]);
        const w = S.at === 'self' ? p : A;
        this.F.push({ id: NID++, sh: 'c', x: w.x, z: w.z, r: S.r, t: 0, delay: S.delay || 0, dur: S.dur || 0, tick: S.tick || 0, n: 0, own: p, S, sk, mul, follow: S.follow, c }); break;
      }
      case 'line': this.F.push({ id: NID++, sh: 'l', x: p.x, z: p.z, a: p.a, len: S.len, wd: S.w, r: S.len, t: 0, delay: .1, dur: S.dur, tick: S.tick, n: 0, own: p, S, sk, mul, c }); break;
      case 'mine': if (p.mines.length >= 4) this.F = this.F.filter(f => f !== p.mines[0]), p.mines.shift(); { const f = { id: NID++, sh: 'm', x: A.x, z: A.z, r: 1, t: 0, delay: 0, dur: 25, tick: 99, n: 1, own: p, S, sk, c }; if (ground(f.x, f.z) !== null) { this.F.push(f); p.mines.push(f); } } break;
      case 'deton': this.boom(p, S); break;
      case 'heal': {
        const q = [...this.P.values()].filter(q => q.hp > 0 && hyp(q.x - p.x, q.z - p.z) < S.r).sort((a, b) => a.hp / a.D.hp - b.hp / b.D.hp)[0]; p.flux = !p.flux;
        if (p.flux) this.heal(p, q, p.D.atk * S.heal * p.D.heal); else this.shield(q, p.D.atk * S.heal * p.D.heal, 7); this.ring(q, 2.5, p.flux ? 'h' : 'b'); break;
      }
      case 'behind': { const e = A.tgt, [x, z] = walk(e.x, e.z, -Math.sin(e.a) * (e.T.r + 1.3), -Math.cos(e.a) * (e.T.r + 1.3)); p.x = x; p.z = z; p.lock = .12; p.a = Math.atan2(e.x - x, e.z - z); p.out.push({ k: 'warp', x, z, d: .12, a: p.a }); this.hit(p, e, S.m, S, sk, p.stealth > 0); p.stealth = 0; break; }
      case 'stealth': p.stealth = S.dur; for (const e of this.E.values()) if (hyp(e.x - p.x, e.z - p.z) < S.r) { e.slow = S.slow; e.slowT = 3; } this.ring(p, S.r, 's'); break;
      case 'decoy': p.dec = { x: p.x, z: p.z, t: S.dur, S, sk }; this.F.push({ id: NID++, sh: 'y', x: p.x, z: p.z, r: 1, t: 0, delay: 0, dur: S.dur, tick: 99, n: 1, own: p, S, sk, c }); for (const e of this.E.values()) if (hyp(e.x - p.x, e.z - p.z) < 18) { e.taunt = p; e.tauntT = S.dur; } this.dash(p, p.a + Math.PI, S.dist, .3); break;
    }
  }
  ring(p, r, c) { this.ev(p.x, p.z, { k: 'ring', x: f1(p.x), z: f1(p.z), r, c }); }
  boom(p, S) { for (const f of p.mines) { this.F = this.F.filter(g => g !== f); this.ev(f.x, f.z, { k: 'boom', x: f1(f.x), z: f1(f.z), r: S.r, c: 'f' }); for (const e of this.E.values()) if (hyp(e.x - f.x, e.z - f.z) < S.r + e.T.r) this.hit(p, e, S.m, S, 3); } p.mines = []; }
  melee(p, S, a, sk, mul = 1) {
    let n = 0; for (const e of this.E.values()) { const d = hyp(e.x - p.x, e.z - p.z); if (d < S.range + e.T.r && (d < e.T.r + .8 || Math.abs(wrap(Math.atan2(e.x - p.x, e.z - p.z) - a)) < S.arc / 2 + Math.atan2(e.T.r, d))) { this.hit(p, e, S.m * mul, S, sk); n++; } }
    if (n) { if (p.pr.cls === 'harponnier') this.gain(p, 14); if (p.pr.cls === 'briselame') this.gain(p, 5); if (S.steal) { for (const q of this.P.values()) if (hyp(q.x - p.x, q.z - p.z) < 16) q.buff = S.steal; } }
  }
  shoot(p, S, a, sk, mul = 1) { const n = S.count || 1; for (let i = 0; i < n; i++) { const b = a + (n > 1 ? (i / (n - 1) - .5) * S.spread : 0); this.S.push({ id: NID++, x: p.x + Math.sin(b) * .8, z: p.z + Math.cos(b) * .8, a: b, v: S.speed, left: S.range, own: p, S, sk, mul, c: p.pr.cls }); } }
  hit(p, e, m, S, sk, sure) {
    if (e.hp <= 0) return; const D = p.D, crit = sure || R() * 100 < D.s.crit;
    let v = D.atk * m * (crit ? 1.75 : 1) * (.93 + R() * .14) * (p.buff > 0 ? 1.2 : 1);
    if (p.stealth > 0 && !sure) p.stealth = 0;
    if (D.fx.glas && e.hp < e.mh * .3) v *= 1.35; if (D.fx.echo && R() < .15) v *= 1.6;
    if (e.l > p.pr.lvl + 3) v *= .75; v = Math.max(1, Math.round(v)); e.hp -= v; e.dmg.set(p, (e.dmg.get(p) || 0) + v); p.tgt = e.id;
    this.ev(e.x, e.z, { k: 'n', x: f1(e.x), z: f1(e.z), v, c: crit ? 'c' : 'd', e: e.id, h: e.T.r });
    if (D.s.vdv) { const h = v * D.s.vdv / 100; p.hp = Math.min(D.hp, p.hp + h); }
    const b = e.T.boss ? .25 : e.T.elite ? .6 : 1;
    if (S.stun && e.type !== 'corail') { e.stun = Math.max(e.stun || 0, S.stun * b); if (!e.T.boss) e.act = null; }
    if (S.slow) { e.slow = S.slow * (e.T.boss ? .5 : 1); e.slowT = 1.6; }
    if (S.pull && !e.T.boss && e.T.spd) { const d = hyp(e.x - p.x, e.z - p.z), k = Math.max(0, d - 2.2) / d; [e.x, e.z] = walk(e.x, e.z, (p.x - e.x) * k, (p.z - e.z) * k); }
    if (S.knock && !e.T.boss && e.T.spd) { const a = Math.atan2(e.x - p.x, e.z - p.z); [e.x, e.z] = walk(e.x, e.z, Math.sin(a) * S.knock, Math.cos(a) * S.knock); }
    if (e.hp <= 0) this.die(e, p, sk);
  }
  die(e, killer, sk) {
    this.E.delete(e.id); this.F = this.F.filter(f => f.own !== e); this.ev(e.x, e.z, { k: 'die', id: e.id, x: f1(e.x), z: f1(e.z), y: e.type });
    if (!e.own) { (this.resp ||= []).push({ t: this.t + (e.T.boss ? 75 : e.T.elite ? 40 : 20), e }); }
    const cred = new Set(); for (const [p, v] of e.dmg) if (this.P.has(p.id) && (v >= e.mh * .05 || p === killer)) { cred.add(p); for (const q of this.mates(p)) if (q.hp > 0 && hyp(q.x - e.x, q.z - e.z) < 60) cred.add(q); } // tout le groupe proche est récompensé
    for (const p of cred) {
      const D = p.D;
      if (D.fx.maree && p === killer) this.heal(p, p, D.hp * .08); if (D.fx.cloche) p.cd[4] = Math.max(0, p.cd[4] - 2);
      if (e.type === 'corail') continue;
      const dl = p.pr.lvl - e.l, k = dl > 4 ? .2 : dl > 2 ? .6 : dl < -6 ? .3 : 1; this.xp(p, Math.round((11 + e.l * 6) * e.T.xp * k * (e.own ? .4 : 1)));
      const g = Math.round((2 + e.l * 1.3) * (e.T.boss ? 18 : e.T.elite ? 3 : 1) * (.7 + R() * .6)); p.pr.gold += g; p.dirty = true;
      const boss = e.T.boss, n = boss ? 3 : e.T.elite ? 1 : R() < .3 ? 1 : 0;
      for (let i = 0; i < n; i++) this.drop(p, e.x + (R() - .5) * 3, e.z + (R() - .5) * 3, makeItem(R, clamp(e.l + (boss ? 1 : 0), 1, LVL_MAX), rollRarity(R, boss ? 5 : e.T.elite ? 2 : 1, boss ? 2 : 0), p.pr.cls));
      this.prog(p, 'kill', e); if (sk && p === killer) this.prog(p, 'skill', e);
    }
  }
  drop(p, x, z, it) { if (ground(x, z) === null) { x = p.x; z = p.z; } if (p.drops.length > 30) p.drops.shift(); p.drops.push({ id: NID++, x: f1(x), z: f1(z), it, t: this.t }); }
  give(p, it) { p.pr.inv.push(it); p.dirty = true; p.out.push({ k: 'loot', it }); }
  xp(p, v) {
    const pr = p.pr; if (pr.lvl >= LVL_MAX) return; pr.xp += v; p.dirty = true; p.out.push({ k: 'xp', v });
    while (pr.lvl < LVL_MAX && pr.xp >= xpNeed(pr.lvl)) { pr.xp -= xpNeed(pr.lvl); pr.lvl++; this.calc(p); p.hp = p.D.hp; this.ev(p.x, p.z, { k: 'lvl', id: p.id, l: pr.lvl }); }
    if (pr.lvl >= LVL_MAX) pr.xp = 0;
  }
  hurt(p, v, e) {
    if (p.hp <= 0 || p.inv > 0) { if (p.inv > 0 && p.hp > 0) p.out.push({ k: 'n', x: f1(p.x), z: f1(p.z), v: 'Esquive', c: 'm' }); return false; }
    v = Math.max(1, Math.round(v * (e ? 1 - p.D.red : 1))); if (p.pr.cls === 'briselame') this.gain(p, v / p.D.hp * 220); p.hitT = this.t;
    const a = Math.min(p.sh, v); p.sh -= a; p.hp -= v - a; this.ev(p.x, p.z, { k: 'n', x: f1(p.x), z: f1(p.z), v, c: a >= v ? 's' : 'p', p: p.id });
    if (p.hp <= 0) { p.hp = 0; p.stealth = p.buff = 0; p.mines = []; this.ev(p.x, p.z, { k: 'dead', id: p.id }); for (const e of this.E.values()) e.dmg.delete(p); } return true;
  }
  // ---------- quêtes ----------
  prog(p, k, e) {
    for (const id in p.pr.q) { const Q = p.pr.q[id], S = QUESTS[id].steps[Q.s]; if (!S || S.k !== k) continue; if (k === 'kill' && ((S.e !== '*' && S.e !== e.type) || (S.zone && S.zone !== e.zone))) continue; if (++Q.n >= S.n) this.next(p, id); p.dirty = true; }
  }
  next(p, id) { const Q = p.pr.q[id]; Q.s++; Q.n = 0; p.dirty = true; if (Q.s >= QUESTS[id].steps.length) this.finish(p, id); else p.out.push({ k: 'step', q: id, s: Q.s }); }
  finish(p, id) {
    const Q = QUESTS[id], pr = p.pr; delete pr.q[id]; if (!Q.rep) pr.done[id] = 1; pr.gold += Q.g; p.out.push({ k: 'qdone', q: id });
    const it = makeItem(R, Math.max(pr.lvl, Q.lvl), Q.r, pr.cls); if (pr.inv.length < INV) this.give(p, it); else this.drop(p, p.x, p.z, it); this.xp(p, Q.xp);
  }
  avail(p, id) { const Q = QUESTS[id], pr = p.pr; return !!Q && !pr.q[id] && !pr.done[id] && pr.lvl >= Q.lvl && (!Q.pre || !!pr.done[Q.pre]); }
  accept(p, id) { if (!Object.hasOwn(QUESTS, id) || !this.avail(p, id) || !this.at(p, QUESTS[id].by)) return; p.pr.q[id] = { s: 0, n: 0 }; p.dirty = true; p.out.push({ k: 'qnew', q: id }); }
  talkQ(p, id, ch) { const Q = Object.hasOwn(p.pr.q, id) && p.pr.q[id], S = Q && QUESTS[id].steps[Q.s]; if (!S || S.k !== 'talk' || !this.at(p, S.npc)) return; if (S.ch) { if (ch !== S.ch[0] && ch !== S.ch[2]) return; p.pr.camp = ch; this.calc(p); } this.next(p, id); }
  use(p, m) {
    if (p.hp <= 0) return;
    if (m.o) { const o = Object.hasOwn(OBJ, m.o) && OBJ[m.o]; if (!o || hyp(o.x - p.x, o.z - p.z) > 7) return; for (const id in p.pr.q) { const S = QUESTS[id].steps[p.pr.q[id].s]; if (S?.k === 'use' && S.o === m.o) { if (S.ch) { if (m.ch !== S.ch[0] && m.ch !== S.ch[2]) return; p.pr.fin = m.ch; this.ev(p.x, p.z, { k: 'bell' }); } this.ev(p.x, p.z, { k: 'used', o: m.o }); return this.next(p, id); } } return; }
    if (m.c) { const c = this.C.find(c => c.id === m.c); if (!c || p.opened[c.id] || hyp(c.x - p.x, c.z - p.z) > 6) return; p.opened[c.id] = 1; const g = Math.round(10 + c.l * 4 * (.7 + R())); p.pr.gold += g; this.msg(p, `Coffre : +${g} sols`, 'gold'); this.drop(p, c.x + R() - .5, c.z + 1.4, makeItem(R, clamp(c.l, 1, LVL_MAX), rollRarity(R, 2.2, 1), p.pr.cls)); p.dirty = true; p.out.push({ k: 'chest' }); }
  }
  equip(p, id) {
    const pr = p.pr, i = pr.inv.findIndex(x => x.id === id), it = pr.inv[i]; if (!it) return; if (it.l > pr.lvl + 1) return this.msg(p, `Niveau ${it.l - 1} requis.`, 'bad');
    let s = SLOTS.find(([, t]) => t === it.t)[0]; if (it.t === 'anneau' && pr.eq.ann1 && !pr.eq.ann2) s = 'ann2';
    const old = pr.eq[s]; pr.eq[s] = it; if (old) pr.inv[i] = old; else pr.inv.splice(i, 1); this.calc(p);
  }
  // ---------- boucle ----------
  step(dt) {
    this.t += dt; const T = tide(this.t); this.T = T;
    if (T.low && this.lowN !== T.n) { this.lowN = T.n; this.reflux(); }
    if (this.wasLow && !T.low) for (const p of this.P.values()) p.out.push({ k: 'tide', low: 0 });
    this.wasLow = T.low;
    if (this.resp) this.resp = this.resp.filter(r => { if (this.t < r.t) return true; const e = r.e; this.spawn(e.type, e.hx, e.hz, e.l, e.zone); return false; });
    for (const p of this.P.values()) this.stepP(p, dt, T);
    for (const e of [...this.E.values()]) if (this.E.has(e.id)) this.stepE(e, dt);
    this.stepS(dt); this.stepF(dt);
  }
  reflux() {
    this.C = []; const f = DISCS.find(d => d.id === 'foret');
    for (let i = 0, k = 0; i < 8 && k < 200; k++) { const a = R() * 6.28, q = 8 + R() * (f.r - 14), x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q; if (PROPS.some(p => hyp(p.x - x, p.z - z) < p.r + 1.5)) continue; this.C.push({ id: NID++, x: f1(x), z: f1(z), l: 7 + Math.floor(R() * 4) }); i++; }
    for (const [x, z, l] of [[-112, -24, 3], [-78, 22, 4], [104, 14, 6], [66, -58, 2], [128, 146, 13]]) if (ground(x, z) !== null) this.C.push({ id: NID++, x, z, l });
    for (const p of this.P.values()) { p.opened = {}; if (this.t > 5) p.out.push({ k: 'tide', low: 1 }); }
  }
  stepP(p, dt, T) {
    for (const k of ['bcd', 'dcd', 'lock', 'inv', 'root', 'stun', 'buff', 'stealth', 'pcd']) if (p[k] > 0) p[k] -= dt;
    for (let i = 0; i < 5; i++) if (p.cd[i] > 0) p.cd[i] -= dt;
    if (p.tr) { const q = p.tr.p.find(o => o !== p); if (p.hp <= 0 || hyp(q.x - p.x, q.z - p.z) > 25) this.endT(p, 'Échange annulé : trop loin.'); }
    if (p.rv) { const r = p.rv; if (r.q.hp > 0 || !this.P.has(r.q.id) || p.hp <= 0 || p.hitT !== r.h || hyp(p.x - r.x, p.z - r.z) > 1) { p.rv = null; if (r.q.hp <= 0) this.msg(p, 'Réanimation interrompue.', 'bad'); } else if ((r.t -= dt) <= 0) { const q = r.q; p.rv = null; q.hp = q.D.hp * .4; q.inv = 2.5; q.stun = q.root = 0; q.dirty = true; q.out.push({ k: 'warp', x: q.x, z: q.z, d: 0 }); this.ev(q.x, q.z, { k: 'up', id: q.id, x: f1(q.x), z: f1(q.z) }); } }
    if (p.shT > 0 && (p.shT -= dt) <= 0) p.sh = 0; p.bud = Math.min(p.bud + p.D.spd * 1.2 * dt, 3.4); if (p.hp <= 0) return;
    const d = discAt(p.x, p.z);
    if (d?.safe) { if (p.pr.pot < POTIONS) { p.pr.pot = POTIONS; p.dirty = true; } p.hp = Math.min(p.D.hp, p.hp + p.D.hp * .08 * dt); } else if (this.t - p.hitT > 6) p.hp = Math.min(p.D.hp, p.hp + p.D.hp * .03 * dt);
    if (this.t - p.hitT > 8 && p.pr.cls === 'briselame') p.res = Math.max(0, p.res - 4 * dt);
    const under = ground(p.x, p.z) < T.y - 1 && !AIR.some(a => hyp(a.x - p.x, a.z - p.z) < a.r);
    if (under) { p.air += dt; if (p.air > 6 && Math.floor(p.air) !== Math.floor(p.air - dt)) this.hurt(p, p.D.hp * .07); } else p.air = Math.max(0, p.air - dt * 3);
    for (const o of p.drops) if (hyp(o.x - p.x, o.z - p.z) < 1.9 && this.t - o.t > .5) { if (p.pr.inv.length >= INV) { if (this.t - (p.full || -9) > 4) { p.full = this.t; this.msg(p, 'Inventaire plein. Basile rachète tout.', 'bad'); } } else { o.gone = 1; this.give(p, o.it); } }
    p.drops = p.drops.filter(o => !o.gone && this.t - o.t < 180);
    if (p.dec && (p.dec.t -= dt) <= 0) { const { x, z, S, sk } = p.dec; p.dec = null; this.ev(x, z, { k: 'boom', x: f1(x), z: f1(z), r: S.r, c: 's' }); for (const e of [...this.E.values()]) if (hyp(e.x - x, e.z - z) < S.r + e.T.r) this.hit(p, e, S.m, S, sk); }
  }
  target(e) {
    if (e.taunt && (e.taunt.hp <= 0 || !this.P.has(e.taunt.id) || e.tauntT <= 0)) e.taunt = null;
    let b = null, bs = -1; for (const p of this.P.values()) { if (p.hp <= 0 || (p.stealth > 0 && !p.dec)) continue; const d = hyp(p.x - e.x, p.z - e.z), th = e.dmg.get(p); if (discAt(p.x, p.z)?.safe) continue; if (th === undefined && d > e.T.agg * (p.pr.lvl > e.l + 4 ? .5 : 1)) continue; if (d > 42) continue; const s = (th || 0) * (p.pr.cls === 'briselame' ? 3 : 1) + 50 - d; if (s > bs) { bs = s; b = p; } }
    return e.taunt || b;
  }
  stepE(e, dt) {
    const T = e.T; for (let i = 0; i < e.cd.length; i++) e.cd[i] -= dt; e.gcd -= dt; if (e.tauntT > 0) e.tauntT -= dt; if (e.slowT > 0) e.slowT -= dt; else e.slow = 0;
    if (T.heals) { e.pulse += dt; if (e.pulse > 1.5) { e.pulse = 0; for (const o of this.E.values()) if (o !== e && hyp(o.x - e.x, o.z - e.z) < 11 && o.hp < o.mh) { o.hp = Math.min(o.mh, o.hp + o.mh * .025); this.ev(o.x, o.z, { k: 'link', x: f1(e.x), z: f1(e.z), X: f1(o.x), Z: f1(o.z) }); } } if ((e.life = (e.life || 0) + dt) > 40) this.E.delete(e.id); return; }
    if (e.stun > 0) { e.stun -= dt; e.st = 'stun'; return; }
    if (e.act) { e.st = 'wind'; e.act.t -= dt; if (e.act.t <= 0) { const n = e.act.next; e.act = null; if (n) n(); } return; }
    const far = hyp(e.x - e.hx, e.z - e.hz), p = far > (T.boss ? 26 : 34) ? null : this.target(e);
    if (!p) {
      if (far > 2.5 && (e.dmg.size || e.back || far > 9)) { e.back = 1; this.go(e, e.hx, e.hz, 1.6, dt); e.hp = Math.min(e.mh, e.hp + e.mh * .15 * dt); e.st = 'walk'; }
      else { e.back = 0; if (e.dmg.size || e.woke) { e.dmg.clear(); e.woke = 0; e.ph = 1; if (e.sn > 1) e.mh = e.bh; e.sn = 1; e.hp = e.mh; } e.wt -= dt; if (e.wt < 0) { e.wt = 3 + R() * 5; e.wx = T.boss ? e.hx : e.hx + (R() - .5) * 8; e.wz = T.boss ? e.hz : e.hz + (R() - .5) * 8; } if (e.wx !== undefined && hyp(e.wx - e.x, e.wz - e.z) > .6 && T.spd) { this.go(e, e.wx, e.wz, .35, dt); e.st = 'walk'; } else e.st = 'idle'; }
      if (far > 34) { e.dmg.clear(); e.taunt = null; } return;
    }
    if (e.back) { if (far > 6) { this.go(e, e.hx, e.hz, 1.6, dt); return; } e.back = 0; }
    if (T.boss && !e.woke) { e.woke = 1; this.ev(e.x, e.z, { k: 'boss', y: e.type }); }
    if (T.boss) { let n = 0; for (const q of this.P.values()) if (hyp(q.x - e.x, q.z - e.z) < 45) n++; e.bh ||= e.mh; if (n > (e.sn || 1)) { const k = e.hp / e.mh; e.sn = Math.min(n, 8); e.mh = Math.round(e.bh * (1 + .65 * (e.sn - 1))); e.hp = e.mh * k; } } // les boss s'adaptent au nombre de joueurs
    const tx = p.dec ? p.dec.x : p.x, tz = p.dec ? p.dec.z : p.z, d = hyp(tx - e.x, tz - e.z) - .4; const fa = Math.atan2(tx - e.x, tz - e.z);
    const ph = e.hp > e.mh * .66 ? 1 : e.hp > e.mh * .33 ? 2 : 3; if (T.boss && ph !== (e.ph || 1)) { e.ph = ph; this.ev(e.x, e.z, { k: 'phase', y: e.type, ph }); }
    if (e.gcd <= 0) for (let i = T.atk.length - 1; i >= 0; i--) { const A = T.atk[i]; if (e.cd[i] > 0 || d > A.range + T.r * .5 || (A.min && d < A.min) || (A.ph && ph < A.ph)) continue; e.a = fa; e.cd[i] = A.cd * (.9 + R() * .3); e.gcd = .5 + (T.boss ? .2 : R() * .5); this.attack(e, A, p, tx, tz); return; }
    const stop = T.r + (e.type === 'anguille' ? 7 : 1.1); if (d > stop) { this.go(e, tx, tz, 1, dt); e.st = 'walk'; } else { e.a += wrap(fa - e.a) * Math.min(1, dt * 8); e.st = 'idle'; }
  }
  go(e, x, z, k, dt) {
    const a = Math.atan2(x - e.x, z - e.z), v = e.T.spd * k * (1 - (e.slow || 0)) * dt; let sx = 0, sz = 0;
    for (const o of this.E.values()) if (o !== e) { const dx = e.x - o.x, dz = e.z - o.z; if (Math.abs(dx) < 3 && Math.abs(dz) < 3) { const q = hyp(dx, dz) || .1, m = e.T.r + o.T.r + .2; if (q < m) { sx += dx / q * (m - q); sz += dz / q * (m - q); } } }
    const [nx, nz] = walk(e.x, e.z, Math.sin(a) * v + sx * .3, Math.cos(a) * v + sz * .3); e.x = nx; e.z = nz; e.a += wrap(a - e.a) * Math.min(1, dt * 10);
  }
  tele(e, o) { this.F.push({ id: NID++, t: 0, dur: 0, tick: 0, n: 0, own: e, foe: 1, delay: o.w, ...o }); }
  attack(e, A, p, tx, tz) {
    const w = A.w, act = (t, next) => { e.act = { t, next }; }; this.ev(e.x, e.z, { k: 'wind', id: e.id, w, n: A.n, b: e.T.boss });
    if (A.sh === 'c') { const s = A.at === 's' ? e : { x: tx, z: tz }; this.tele(e, { sh: 'c', x: s.x, z: s.z, r: A.r, w, A }); act(w + .15, A.then && (() => { const [k, i, r, ww] = A.then; this.tele(e, { sh: k, x: e.x, z: e.z, ri: i, r, w: ww, A: { m: 2 } }); act(ww + .2); })); }
    else if (A.sh === 'l') { this.tele(e, { sh: 'l', x: e.x, z: e.z, a: e.a, len: A.len, wd: A.wd, r: A.len, w, A }); act(w, () => { if (A.dash) [e.x, e.z] = walk(e.x, e.z, Math.sin(e.a) * (A.len - 1), Math.cos(e.a) * (A.len - 1)); act(.35); }); }
    else if (A.sh === 'combo') { let i = 0; const go = () => { const s = A.steps[i++]; if (!s) return; this.tele(e, { sh: s[0], x: e.x, z: e.z, ri: s[1], r: s[2], w, A, bell: 1 }); act(w + .05, go); }; go(); }
    else if (A.sh === 'cross') { for (let i = 0; i < 4; i++) this.tele(e, { sh: 'l', x: e.x, z: e.z, a: e.a + i * Math.PI / 2, len: A.len, wd: A.wd, r: A.len, w, A }); act(w + .2, () => { for (let i = 0; i < 4; i++) this.tele(e, { sh: 'l', x: e.x, z: e.z, a: e.a + i * Math.PI / 2 + Math.PI / 4, len: A.len, wd: A.wd, r: A.len, w, A }); act(w + .2); }); }
    else if (A.sh === 'multi') { for (let i = 0; i < A.count; i++) { const a = R() * 6.28, q = i ? 3 + R() * 6 : 0; this.tele(e, { sh: 'c', x: tx + Math.cos(a) * q, z: tz + Math.sin(a) * q, r: A.r, w: w + i * .12, A }); } act(w + .3); }
    else if (A.sh === 'safe') { const a = R() * 6.28, q = 7 + R() * 7; this.tele(e, { sh: 'd', x: e.hx + Math.cos(a) * q, z: e.hz + Math.sin(a) * q, ri: A.ri, r: A.r, w, A, safe: 1 }); act(w + .3); }
    else if (A.sh === 'sum') { act(w, () => { let n = 0; for (const o of this.E.values()) if (o.own === e.id) n++; for (let i = 0; i < A.count && n < 4; i++, n++) { const a = R() * 6.28, [x, z] = walk(e.x, e.z, Math.cos(a) * (3 + R() * 2), Math.sin(a) * (3 + R() * 2)); const s = this.spawn(A.type, x, z, e.l, e.zone, e.id); if (A.type === 'automate') { s.hp = s.mh = Math.round(s.mh * .5); } } }); }
  }
  inF(f, x, z, r) {
    if (f.sh === 'l') { const dx = x - f.x, dz = z - f.z, u = dx * Math.sin(f.a) + dz * Math.cos(f.a), s = Math.abs(dx * Math.cos(f.a) - dz * Math.sin(f.a)); return u > -r && u < f.len + r && s < f.wd / 2 + r; }
    const d = hyp(x - f.x, z - f.z); return d < f.r + r && !(f.ri && d < f.ri);
  }
  stepF(dt) {
    for (const f of [...this.F]) {
      f.t += dt; if (f.follow) { f.x = f.own.x; f.z = f.own.z; }
      if (f.t >= f.delay + f.n * (f.tick || 1e9) && (!f.n || f.t <= f.delay + f.dur + .01)) {
        f.n++;
        if (f.foe) { this.ev(f.x, f.z, { k: 'slam', x: f1(f.x), z: f1(f.z), r: f.sh === 'l' ? 0 : Math.min(f.r, 20), b: f.bell }); for (const p of [...this.P.values()]) if (p.hp > 0 && !(discAt(p.x, p.z)?.safe) && this.inF(f, p.x, p.z, .1)) { const A = f.A, e = f.own; if (this.hurt(p, (5 + e.l * 3.4) * e.T.dmg * A.m, e)) { if (A.root) p.root = A.root; if (A.pull) { const d = hyp(e.x - p.x, e.z - p.z); if (d > 4) { const a = Math.atan2(e.x - p.x, e.z - p.z); this.dash(p, a, d - 4, .35); } } } } }
        else {
          const S = f.S, p = f.own; if (!f.dur) this.ev(f.x, f.z, { k: 'boom', x: f1(f.x), z: f1(f.z), r: f.r, c: f.c });
          if (S.m) for (const e of [...this.E.values()]) if (this.inF(f, e.x, e.z, e.T.r * .8)) { if (S.pullC && !e.T.boss && e.T.spd) [e.x, e.z] = walk(e.x, e.z, (f.x - e.x) * .8, (f.z - e.z) * .8); this.hit(p, e, S.m * (f.mul || 1), S, f.sk); }
          if (S.healA) for (const q of this.P.values()) if (this.inF(f, q.x, q.z, 0)) this.heal(p, q, p.D.atk * S.healA * p.D.heal);
        }
      }
      if (f.t > f.delay + f.dur + .02) f.dead = 1;
    }
    this.F = this.F.filter(f => { if (f.dead && f.sh === 'm') f.own.mines = f.own.mines.filter(m => m !== f); return !f.dead; });
  }
  stepS(dt) {
    for (const s of this.S) { let L = s.v * dt; s.left -= L; while (L > 0 && !s.dead) { const q = Math.min(L, .6); L -= q; s.x += Math.sin(s.a) * q; s.z += Math.cos(s.a) * q; for (const e of this.E.values()) if (hyp(e.x - s.x, e.z - s.z) < e.T.r + .55) { s.dead = 1; if (s.S.aoe) { this.ev(s.x, s.z, { k: 'boom', x: f1(s.x), z: f1(s.z), r: s.S.aoe, c: s.c }); for (const o of [...this.E.values()]) if (hyp(o.x - s.x, o.z - s.z) < s.S.aoe + o.T.r) this.hit(s.own, o, s.S.m * s.mul, s.S, s.sk); } else this.hit(s.own, e, s.S.m * s.mul, s.S, s.sk); break; } } if (s.left <= 0) s.dead = 1; }
    this.S = this.S.filter(s => !s.dead);
  }
  /** Instantané envoyé à un joueur, limité à ce qui l'entoure. */
  snap(id) {
    const p = this.P.get(id); if (!p) return null; const N = o => hyp(o.x - p.x, o.z - p.z) < 75, T = this.T || tide(this.t), under = p.air > 0;
    const o = { t: 's', T: f1(this.t), me: { hp: Math.ceil(p.hp), mh: p.D.hp, sh: Math.round(p.sh), res: p.pr.cls === 'poudrier' ? p.mines.length * 25 : p.pr.cls === 'chantemaree' ? (p.flux ? 0 : 100) : Math.round(p.res), cd: p.cd.map(c => c > 0 ? r1(c) : 0), dcd: p.dcd > 0 ? r1(p.dcd) : 0, pcd: p.pcd > 0 ? r1(p.pcd) : 0, no: p.root > 0 || p.stun > 0 ? 1 : 0, buff: p.buff > 0 ? 1 : 0, stl: p.stealth > 0 ? 1 : 0, air: under ? r1(p.air) : 0, spd: r1(p.D.spd), tgt: p.tgt },
      p: [...this.P.values()].filter(N).map(q => [q.id, q.pr.name, q.pr.cls, q.pr.lvl, f1(q.x), f1(q.z), f1(q.a), Math.round(q.hp / q.D.hp * 100), q.sh > 0 ? 1 : 0, q.stealth > 0 ? 1 : 0]),
      e: [...this.E.values()].filter(N).map(e => [e.id, e.type, e.l, f1(e.x), f1(e.z), f1(e.a), Math.max(0, Math.round(e.hp)), e.mh, e.st[0], e.slow ? 1 : 0]),
      f: this.F.filter(f => hyp(f.x - p.x, f.z - p.z) < 60 + (f.safe ? 60 : 0)).map(f => ({ i: f.id, s: f.sh, x: f1(f.x), z: f1(f.z), r: f.r, ri: f.ri, a: f.a !== undefined ? f1(f.a) : undefined, l: f.len, w: f.wd, t: f1(f.t), d: f.delay, u: f.dur, h: f.foe, c: f.c, q: f.safe })),
      s: this.S.filter(N).map(s => [s.id, f1(s.x), f1(s.z), f1(s.a), s.c, s.v]), c: this.C.filter(c => N(c)).map(c => [c.id, c.x, c.z, p.opened[c.id] ? 1 : 0]), d: p.drops.map(d => [d.id, d.x, d.z, d.it.r]) };
    if (p.g) { const G = this.G.get(p.g); o.g = this.mates(p).map(q => [q.id, q.pr.name, q.pr.cls, q.pr.lvl, Math.ceil(q.hp / q.D.hp * 100), f1(q.x), f1(q.z), G.lead === q.id ? 1 : 0]); }
    if (p.out.length) { o.ev = p.out.slice(-80); p.out = []; }
    if (p.dirty) { p.dirty = false; const { x, z, ...pr } = p.pr; o.pr = pr; o.D = p.D; }
    return o;
  }
}
