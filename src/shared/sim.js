// Simulation complète d'une partie. Aucun rendu : le même code tourne dans le navigateur et dans les tests.
import { HEROS, GREFFES, COMBOS, MOBS, BOSS, SURGES, DIFFS } from './data.js';
import { Monde, BASE, COEUR, RELAIS, DISTRIB, RAIL } from './world.js';
import { SORTS } from './sorts.js';
import { pense } from './bots.js';

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const NMAX = 12, xpPour = n => 90 + 62 * (n - 1);
const PLACE = { toits: 0, blvd: 1, metro: 2 };

export class Sim {
  constructor({ hero = 'vesper', mode = 'normal', diff = 'normal', seed = Date.now() % 1e9, auto = false } = {}) {
    this.seed = seed >>> 0; this.mode = mode; this.q = mode === 'rapide'; this.k = this.q ? .45 : 1; // k : compression du temps
    this.D = DIFFS[diff]; this.w = new Monde(); this.t = 0; this.U = new Map(); this.P = []; this.Z = []; this.later = []; this.ev = []; this.n = 0;
    this.front = { toits: 0, blvd: 0, metro: 0 }; this.surge = null; this.choix = null; this.fin = null; this.ouvert = false; this.phase = 0; this.bonus = {}; this.train = { t: 32, x: null };
    this.planque = this.add({ k: 'planque', nom: 'La Planque', team: 0, x: BASE[0], z: BASE[1], hp: 9000, r: 3, ad: 150, as: 1.1, range: 12, ar: 40 });
    this.coeur = this.add({ k: 'coeur', nom: 'RÉGIE', team: 1, x: COEUR[0], z: COEUR[1], hp: 20000 * (this.q ? .65 : 1) * this.D.hp, r: 3.2, ad: 70, as: .6, range: 0, ar: 35 });
    this.relais = {};
    for (const v in RELAIS) this.relais[v] = RELAIS[v].map(([x, z], i) => this.add({ k: 'relais', nom: 'Relais', v, i, team: 1, x, z, hp: (2700 + i * 1000) * (this.q ? .8 : 1) * this.D.hp, r: 1.5, ad: (66 + i * 20) * this.D.ad, as: .85, range: 9.5, ar: 40 }));
    const ids = Object.keys(HEROS), eq = [hero]; const pref = ['karu', 'dj', 'milo', 'vesper', 'oxane', 'essaim'].filter(i => i !== hero); // composition équilibrée
    if (hero !== 'karu') eq.push('karu'); if (hero !== 'dj') eq.push('dj'); for (const p of this.shuffle(pref)) if (eq.length < 4 && !eq.includes(p) && ids.includes(p)) eq.push(p);
    this.H = eq.map((h, i) => this.hero(h, i, i > 0 || auto)); this.moi = this.H[0];
    const voies = ['blvd', 'toits', 'metro']; this.H.forEach((h, i) => { h.voie = i === 0 ? 'blvd' : ['toits', 'metro', 'blvd'][i - 1]; }); void voies;
    this.nextWave = 8; this.wave = 0; this.nextSurge = 240 * this.k; this.bossT = Object.fromEntries(Object.entries(BOSS).map(([k, b]) => [k, b.t * this.k])); this.emit('regie', { q: 'debut' });
  }
  rnd() { let a = this.seed = (this.seed + 0x6D2B79F5) | 0; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  emit(e, o = {}) { this.ev.push({ e, ...o }); }
  add(o) { const u = { id: ++this.n, face: 0, max: o.hp, B: [], sh: 0, atk: 0, cd: 0, acte: -9, touche: -9, ar: 0, ms: 0, path: [], ...o }; this.U.set(u.id, u); return u; }
  after(t, f) { this.later.push({ t: this.t + t, f }); }

  // ---- Héros ----
  hero(cls, i, bot) {
    const d = HEROS[cls], h = this.add({ k: 'heros', cls, nom: d.nom, team: 0, x: BASE[0] + 3 + i * 1.6, z: BASE[1] - 3 - i * .8, hp: d.base.hp, r: .7, bot, lvl: 1, xp: 0, or: this.q ? 1200 : 550, pts: 0, rang: { A: 1, Z: 0, E: 0, R: 0 }, cdA: { A: 0, Z: 0, E: 0, R: 0, F: 0 }, G: {}, saisie: null, kills: 0, morts: 0, degats: 0, soins: 0, lastHits: 0, pile: 0, mange: 0, vus: new Set(), combos: [] });
    for (let n = this.q ? 5 : 1; h.lvl < n;) { h.lvl++; h.pts++; } if (bot) this.autoRang(h); this.recalc(h); h.hp = h.max; return h;
  }
  recalc(h) {
    const b = HEROS[h.cls].base, n = h.lvl - 1, s = { hp: 0, ar: 0, ad: 0, as: 0, ms: 0, rng: 0, crit: 0, ls: 0, cdr: 0, sp: 0 }; h.u = new Set();
    for (const p in h.G) if (h.saisie?.p !== p) { const g = GREFFES[h.G[p]]; for (const k in g.s) s[k] += g.s[k]; if (g.u) h.u.add(g.u); if (h.G[p] === 'thermique') h.u.add('thermique'); }
    const on = new Set(Object.entries(h.G).filter(([p]) => h.saisie?.p !== p).map(e => e[1])), av = h.combos.length; h.combos = COMBOS.filter(c => c.de.every(x => on.has(x))).map(c => c.id); if (h.combos.length > av) this.emit('combo', { u: h.id, c: h.combos.at(-1) });
    const m = h.max; h.max = b.hp + b.hpL * n + s.hp + h.mange * 9; if (h.max > m) h.hp += h.max - m; h.hp = Math.min(h.hp, h.max);
    h.ad = b.ad + b.adL * n + s.ad; h.as = b.as * (1 + .018 * n + s.as); h.ar = b.ar + b.arL * n + s.ar; h.range = b.range + s.rng; h.ms = b.ms * (1 + s.ms); h.crit = s.crit; h.ls = s.ls; h.cdr = s.cdr; h.sp = 1 + s.sp; h.r = .7;
  }
  xpA(h, n) { if (h.lvl >= NMAX) return; h.xp += n * (this.q ? 1.6 : 1); while (h.lvl < NMAX && h.xp >= xpPour(h.lvl)) { h.xp -= xpPour(h.lvl); h.lvl++; h.pts++; this.recalc(h); this.emit('niveau', { u: h.id }); if (h.bot) this.autoRang(h); } }
  peutRang(h, s) { return h.pts > 0 && h.rang[s] < 3 && (s === 'R' ? h.lvl >= [5, 8, 11][h.rang.R] : h.lvl >= 2 * h.rang[s]); }
  autoRang(h) { let g = 9; while (h.pts > 0 && g--) for (const s of ['R', 'A', 'Z', 'E'].sort((a, b) => (a === 'R' ? -9 : h.rang[a] * 2) - (b === 'R' ? -9 : h.rang[b] * 2))) if (this.peutRang(h, s)) { h.rang[s]++; h.pts--; break; } }
  prix(id) { return Math.round(GREFFES[id].prix * (this.surge?.id === 'soldes' ? .7 : 1)); }
  aPlanque(h) { return h.mort || dist(h, this.planque) < 12; }
  achete(h, id) {
    const g = GREFFES[id]; if (!g || !this.aPlanque(h) || h.G[g.p] === id) return false; const rep = h.G[g.p] ? Math.round(GREFFES[h.G[g.p]].prix * .6) : 0, c = this.prix(id) - rep; if (h.or < c) return false;
    if (h.saisie?.p === g.p) h.saisie = null; h.or -= c; h.G[g.p] = id; this.recalc(h); this.emit('achat', { u: h.id, g: id }); return true;
  }

  /** Ordres du joueur. */
  ordre(c) {
    const h = this.moi; if (this.fin) return;
    if (c.t === 'achat') return this.achete(h, c.g);
    if (c.t === 'rang' && this.peutRang(h, c.s)) { h.rang[c.s]++; h.pts--; return true; }
    if (c.t === 'choix' && this.choix) return this.tranche(c.i);
    if (c.t === 'suivez') { this.suivez = this.t + 25; return this.emit('suivez', { x: h.x, z: h.z }); }
    if (h.mort) return;
    if (c.t === 'va') { h.cible = null; h.rappel = 0; h.ordreA = false; this.va(h, c.x, c.z); }
    if (c.t === 'attaque') { const u = this.U.get(c.id); if (u && u.team !== h.team) { h.cible = u.id; h.rappel = 0; h.ordreA = true; } }
    if (c.t === 'stop') { h.path = []; h.cible = null; h.rappel = 0; }
    if (c.t === 'sort') return this.sort(h, c.s, c.x, c.z);
    if (c.t === 'saut') return this.saut(h, c.x, c.z);
    if (c.t === 'rappel' && !this.a(h, 'stun')) { h.path = []; h.cible = null; h.rappel = this.t + 4; this.emit('rappel', { u: h.id }); }
  }
  tranche(i) { const c = this.choix; if (!c) return; this.choix = null; c.f(c.o[i] ?? c.o[0]); }
  va(u, x, z) { u.path = this.w.path(u.x, u.z, x, z); }
  sort(h, s, x, z) {
    if (h.mort || !h.rang[s] || this.a(h, 'stun') || (h.phase && s !== 'Z')) return false; const d = HEROS[h.cls].ab[s], n = h.rang[s] - 1;
    if (h.recast?.s === s && h.recast.t > this.t) { const r = h.recast; h.recast = null; r.f(); return true; }
    if (h.cdA[s] > 0) return false; const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz) || 1, m = Math.min(l, d.portee);
    const c = { x: h.x + dx / l * m, z: h.z + dz / l * m, dx: dx / l, dz: dz / l, d: d.d[n] * h.sp, n }; if (SORTS[h.cls][s](this, h, c) === false) { if (!h.bot) this.emit('raté', { s }); return false; }
    h.cdA[s] = d.cd[n] * (1 - h.cdr) * (this.bonus.diva > this.t ? .7 : 1); h.cdM = { ...h.cdM, [s]: h.cdA[s] }; h.face = Math.atan2(dx, dz); h.rappel = 0; h.prise = h.u.has('prise'); h.acte = this.t; this.emit('sort', { u: h.id, s, x: c.x, z: c.z }); return true;
  }
  saut(h, x, z) {
    if (h.mort || !h.u.has('ressort') || h.cdA.F > 0 || this.a(h, 'stun')) return false; const l = Math.hypot(x - h.x, z - h.z) || 1, m = Math.min(l, 6.5 * this.elan());
    h.cdA.F = 12; this.fonce(h, h.x + (x - h.x) / l * m, h.z + (z - h.z) / l * m, 22, () => { if (h.combos.includes('atterrissage')) { this.zoneDmg(h, h.x, h.z, 4, 90 + h.ad); this.fx('boom', h.x, h.z, 4, 0xff7a2e); } }, true); this.emit('saut', { u: h.id }); return true;
  }
  elan() { return this.surge?.id === 'gravite' ? 1.7 : 1; }

  // ---- Effets communs, utilisés par les sorts ----
  fx(k, x, z, r = 1, c = 0xffffff, o) { this.emit('fx', { k, x, z, r, c, ...o }); }
  buff(u, k, t, v = 1) { if (u.team === 1 && (u.k === 'boss' || u.k === 'coeur')) { if (k === 'stun') t *= .35; if (k === 'lent') v *= .5; } if (['relais', 'planque', 'coeur', 'guichets'].includes(u.k) && k !== 'inv') return; const b = u.B.find(b => b.k === k); if (b) { b.t = Math.max(b.t, this.t + t); b.v = Math.max(b.v, v); } else u.B.push({ k, t: this.t + t, v }); }
  a(u, k) { for (const b of u.B) if (b.k === k) return b.v; return 0; }
  bouclier(u, n, t) { u.sh = Math.max(u.sh, n); u.shT = this.t + t; }
  soigne(src, u, n) { if (u.mort) return; const g = Math.min(n, u.max - u.hp); u.hp += g; if (src?.k === 'heros') src.soins += g; if (g > 3) this.emit('soin', { u: u.id, n: g }); if (g < n && u.k === 'heros' && u.combos.includes('sang')) this.bouclier(u, Math.min(u.max * .25, u.sh + (n - g)), 5); }
  visible(par, u) { // les zones cachées et l'invisibilité trompent les machines de RÉGIE
    if (this.a(u, 'invis')) return false; if (u.k !== 'heros') return true; if (this.t - u.acte < 2) return true; const z = this.w.zone(u.x, u.z); if (z === 'brume' || z === 'foule') return false; if (z === 'panne') return dist(par, u) < 4; return true;
  }
  intouchable(u) { if (u.k === 'relais') return u.team === 1 ? u.i !== this.front[u.v] : u.i !== this.front[u.v] - 1; if (u.k === 'coeur') return !this.ouvert || this.phase < 2; if (u.k === 'leurre' || u.k === 'guichets' && !this.ouvert) return u.k !== 'leurre'; return !!this.a(u, 'inv'); }
  autour(x, z, r, team) { const o = []; for (const u of this.U.values()) if (u.team !== team && !u.mort && Math.hypot(u.x - x, u.z - z) < r + u.r && !this.intouchable(u)) o.push(u); return o; }
  proche(u, r, f = () => 1) { let m = r, b = null; for (const v of this.U.values()) if (v.team !== u.team && !v.mort && !this.intouchable(v) && this.visible(u, v) && f(v)) { const d = dist(u, v) - v.r; if (d < m) { m = d; b = v; } } return b; }
  zoneDmg(src, x, z, r, d, f) { const l = this.autour(x, z, r, src.team); for (const u of l) { this.blesse(src, u, d, { sort: true, x, z }); f?.(u); } return l; }
  proj(o) { this.P.push({ id: ++this.n, r: .5, v: 20, t: 0, vus: new Set(), ...o }); }
  zone(o) { const z = { id: ++this.n, t0: this.t, tick: 0, r: 3, ...o }; this.Z.push(z); return z; }
  pousse(u, dx, dz, d) { if (['relais', 'planque', 'coeur', 'boss', 'guichets', 'leurre'].includes(u.k) || this.a(u, 'inv')) return; const l = Math.hypot(dx, dz) || 1; d *= this.elan(); u.kn = { x: dx / l * d / .28, z: dz / l * d / .28, t: .28 }; u.path = []; }
  fonce(u, x, z, v, fin, libre) { const l = Math.hypot(x - u.x, z - u.z) || .01; u.dash = { x: (x - u.x) / l * v, z: (z - u.z) / l * v, t: l / v, fin, libre }; u.path = []; }

  blesse(src, u, d, o = {}) {
    if (u.mort || this.fin || this.intouchable(u) || !(d > 0)) return 0; const h = src?.k === 'heros' ? src : null; let crit = false;
    if (u.k === 'leurre') { this.emit('dmg', { u: u.id, n: 0 }); return 0; }
    if (h) { h.acte = this.t; if (this.surge?.id === 'blackout' && (this.w.zone(h.x, h.z) || this.dos(h, u))) d *= 1.4; if (!o.sort && this.rnd() < h.crit) { d *= 1.8; crit = true; } }
    if (u.type === 'vigile' && src && !this.a(u, 'stun')) { const ox = o.x ?? src.x, oz = o.z ?? src.z, l = Math.hypot(ox - u.x, oz - u.z); if (l > .3 && ((ox - u.x) * Math.sin(u.face) + (oz - u.z) * Math.cos(u.face)) / l > .35) { d *= .45; this.emit('pare', { u: u.id }); } }
    if (src?.team === 1 && this.a(src, 'faible')) d *= .7;
    if (u.k === 'relais' && h && ![...this.U.values()].some(v => v.team === 0 && v.k === 'mob' && dist(v, u) < 11)) { d *= .35; this.emit('pare', { u: u.id }); } // sans Dépanneurs, le relais encaisse
    d *= 100 / (100 + (u.ar || 0)); u.touche = this.t; if (u.k === 'heros') { u.rappel = 0; if (!u.bot && src) u.par = src.nom; }
    if (u.sh > 0) { const s = Math.min(u.sh, d); u.sh -= s; d -= s; }
    if (h) h.degats += Math.min(d, u.hp); u.hp -= d; if (h) { if (h.ls) this.soigne(h, h, d * h.ls * (o.sort ? .5 : 1)); if (!u.der || u.der.id !== h.id) u.der = h; }
    if (d >= 1) this.emit('dmg', { u: u.id, n: d, c: crit, s: src?.id, p: !!o.sort });
    if (u.type === 'huissier') { const s = this.H.find(h => h.saisie?.par === u.id); if (s && h) { s.saisie.reste -= d; if (s.saisie.reste <= 0) { s.saisie = null; this.recalc(s); this.emit('rendu', { u: s.id }); } } }
    if (u.hp <= 0) this.tue(src, u); else if (u.k === 'coeur' && this.phase === 2 && u.hp < u.max * .4) { this.phase = 3; this.emit('regie', { q: 'phase3', fort: 1 }); this.emit('phase', { n: 3 }); }
    return d;
  }
  dos(h, u) { const l = dist(h, u) || 1; return ((h.x - u.x) * Math.sin(u.face) + (h.z - u.z) * Math.cos(u.face)) / l < -.25; }
  tue(src, u) {
    if (u.mort) return; const h = src?.k === 'heros' ? src : null; u.hp = 0;
    if (u.k === 'relais') return this.bascule(u, h);
    u.mort = true; this.emit('mort', { u: u.id, k: u.k, type: u.type, x: u.x, z: u.z, team: u.team, par: h?.id });
    if (u.k === 'heros') {
      u.morts++; u.path = []; u.B = []; u.kn = u.dash = null; u.serie = 0; u.retour = this.t + (5 + Math.min(20, this.t / this.k / 48)) * (this.q ? .7 : 1); this.emit('regie', { q: u.bot ? 'mortBot' : 'mort' });
      if (u.u.has('instable')) { this.fx('boom', u.x, u.z, 6, 0xff7a2e); u.mort = false; this.zoneDmg(u, u.x, u.z, 6, 250 + u.lvl * 30); u.mort = true; }
    } else if (u.k === 'mob' || u.k === 'boss') {
      if (u.team === 0 || u.converti) { this.U.delete(u.id); return; }
      if (h) { const g = u.or * (this.q ? 1.8 : 1); h.or += g; h.kills++; h.lastHits++; h.serie = (h.serie || 0) + 1; this.emit('or', { u: h.id, n: g, x: u.x, z: u.z }); if (!h.bot && h.serie % 40 === 0) this.emit('regie', { q: 'serie' }); if (u.vol?.t > this.t) { u.vol.h.or += 25; this.emit('or', { u: u.vol.h.id, n: 25, x: u.x, z: u.z }); } }
      for (const a of this.H) if (!a.mort && dist(a, u) < 24) this.xpA(a, u.xp); this.U.delete(u.id); if (u.k === 'boss') this.bossMort(u);
    } else if (u.k === 'guichets') { this.U.delete(u.id); if (![...this.U.values()].some(v => v.k === 'guichets')) { this.phase = 2; this.emit('regie', { q: 'phase2', fort: 1 }); this.emit('phase', { n: 2 }); } }
    else if (u.k === 'coeur') this.finit(true); else if (u.k === 'planque') this.finit(false); else this.U.delete(u.id);
  }
  finit(g) { this.fin = { gagne: g, t: this.t }; this.emit('regie', { q: g ? 'gagne' : 'perduFin', fort: 1 }); this.emit('fin', { gagne: g }); }
  bascule(u, h) {
    const v = u.v; if (u.team === 1) { u.team = 0; this.front[v]++; for (const a of this.H) { a.or += 110 * (this.q ? 1.8 : 1); if (!a.mort && dist(a, u) < 26) this.xpA(a, 90); } if (h) h.kills++; this.emit('regie', { q: 'relais' }); } else { u.team = 1; this.front[v]--; this.emit('regie', { q: 'perdu' }); }
    u.hp = u.max * (u.team ? .45 : .6); u.B = []; this.emit('relais', { v, i: u.i, team: u.team, x: u.x, z: u.z }); const n = Object.values(this.front).filter(x => x === 3).length; if (!this.ouvert && n >= (this.q ? 1 : 2)) this.ouvre();
  }
  ouvre() {
    this.ouvert = true; this.phase = 1; const n = this.q ? 2 : 4; for (let i = 0; i < n; i++) { const a = Math.PI * (.28 + i * .44 * 3 / Math.max(1, n - 1)) + Math.PI * .28; this.add({ k: 'guichets', nom: 'Guichet ' + 'ABCD'[i], team: 1, x: COEUR[0] + Math.sin(a) * 7.5, z: COEUR[1] + Math.cos(a) * 7.5, hp: 3200 * (this.q ? .6 : 1) * this.D.hp, r: 1.1, ad: 80 * this.D.ad, as: .7, range: 11, ar: 20 }); }
    this.emit('ouvert'); this.emit('regie', { q: 'coeur', fort: 1 });
  }

  // ---- Boss ----
  boss(type) {
    const b = BOSS[type], k = (1 + this.min() * .035) * this.D.hp * (this.q ? .6 : 1), u = this.add({ k: 'boss', type, nom: b.nom, team: 1, x: b.pos[0], z: b.pos[1], hp: b.hp * k, ad: b.ad * this.D.ad, as: b.as, range: b.range, ms: b.ms, ar: b.ar, r: b.r, or: 0, xp: 220, cap: 4, home: b.pos });
    this.emit('boss', { type, u: u.id }); this.emit('regie', { q: type, fort: 1 }); if (type === 'diva') this.leurres(u); if (type === 'titan' && !this.breche) { this.breche = true; this.w.ouvre(); this.emit('breche'); } return u;
  }
  leurres(u) { for (const l of [...this.U.values()]) if (l.k === 'leurre') this.U.delete(l.id); const a0 = this.rnd() * 6.28, n = 4, k = Math.floor(this.rnd() * n); for (let i = 0; i < n; i++) { const x = u.home[0] + Math.sin(a0 + i * 1.571) * 5, z = u.home[1] + Math.cos(a0 + i * 1.571) * 5; if (i === k) { u.x = x; u.z = z; } else this.add({ k: 'leurre', type: 'diva', nom: 'La Diva', team: 1, x, z, hp: 1, r: 1.3 }); this.fx('halo', x, z, 2, 0xff3df0); } }
  bossMort(u) {
    const b = BOSS[u.type]; this.bossT[u.type] = this.t + 300 * this.k; for (const l of [...this.U.values()]) if (l.k === 'leurre') this.U.delete(l.id); for (const h of this.H) { h.or += b.or * (this.q ? 1.5 : 1); if (h.saisie?.par === u.id) { h.saisie = null; this.recalc(h); } }
    this.emit('bossMort', { type: u.type, bonus: b.bonus }); this.emit('regie', { q: 'boss' }); if (u.type === 'diva') this.bonus.diva = this.t + 180;
    if (u.type === 'titan') this.propose('titan', 'Le Titan travaille pour toi. Où l’envoyer ?', ['toits', 'blvd', 'metro'], v => { const [x, z] = this.w.voies[v].at(this.w.voies[v].L * .55); this.add({ k: 'mob', type: 'titan', nom: 'Titan allié', team: 0, v, s: 0, off: 0, coups: 0, x, z, hp: 9000, ad: 110, as: .6, range: 4.6, ms: 3.6, ar: 40, r: 2.4, or: 0, xp: 0 }); this.emit('titanAllie', { v }); });
  }
  tourBoss(u, dt) {
    u.cap -= dt; const c = this.proche(u, 15, v => v.k === 'heros' || v.k === 'mob'), loin = Math.hypot(u.x - u.home[0], u.z - u.home[1]);
    if (!c || loin > 13) { if (loin > 1.5) this.avance(u, u.home[0], u.home[1], dt); if (!c) { u.hp = Math.min(u.max, u.hp + u.max * .02 * dt); return; } }
    if (u.type === 'huissier') {
      if (u.cap <= 0) { u.cap = 6.5; const h = this.H.filter(h => !h.mort && dist(h, u) < 11 && Object.keys(h.G).length && !h.saisie)[0]; if (h && this.rnd() < .6) { const p = Object.keys(h.G)[Math.floor(this.rnd() * Object.keys(h.G).length)]; h.saisie = { p, par: u.id, reste: u.max * .09 }; this.recalc(h); this.emit('saisie', { u: h.id, p }); if (!h.bot) this.emit('regie', { q: 'saisie', fort: 1 }); } else this.alerte(u, c.x, c.z, 4, 1, u.ad * 2.2); }
    } else if (u.type === 'diva') {
      u.dm = (u.dm ?? 11) - dt; if (u.dm <= 0) { u.dm = 11; this.leurres(u); }
      if (u.cap <= 0) { u.cap = 3.6; const n = 14, o = this.rnd() * 6; for (const s of [u, ...[...this.U.values()].filter(l => l.k === 'leurre')]) if (s === u || this.rnd() < .35) for (let i = 0; i < n; i++) this.proj({ k: 'note', src: u, team: 1, x: s.x, z: s.z, dx: Math.sin(o + i / n * 6.283), dz: Math.cos(o + i / n * 6.283), v: 7, port: 15, r: .6, d: u.ad * (s === u ? 1 : .5) }); }
      for (const l of this.U.values()) if (l.k === 'leurre') l.face = Math.atan2(c.x - l.x, c.z - l.z);
    } else if (u.cap <= 0) { u.cap = 5; if (this.rnd() < .5) { this.alerte(u, u.x, u.z, 7, 1.4, u.ad * 2.2, v => this.pousse(v, v.x - u.x, v.z - u.z, 4)); } else for (const h of this.H) if (!h.mort && dist(h, u) < 16) this.alerte(u, h.x, h.z, 3.2, 1.2, u.ad * 1.7); }
    this.frappe(u, c, dt);
  }
  /** Zone annoncée au sol, puis impact. */
  alerte(src, x, z, r, t, d, f) { this.zone({ k: 'alerte', x, z, r, dur: t, team: 1 }); this.after(t, () => { if (src.mort) return; this.zoneDmg(src, x, z, r, d, f); this.fx('boom', x, z, r, 0xff2e4d); }); }
  tourCoeur(dt) {
    const u = this.coeur; if (!this.ouvert || u.mort) return; u.cap = (u.cap ?? 3) - dt; const l = this.H.filter(h => !h.mort && dist(h, u) < 17); if (!l.length) { if (this.t - u.touche > 12 && this.phase > 1) u.hp = Math.min(u.max * (this.phase === 3 ? .4 : 1), u.hp + u.max * .006 * dt); return; } if (!this.vuCoeur) { this.vuCoeur = 1; this.emit('regie', { q: 'phase1', fort: 1 }); }
    if (u.cap > 0) return; const h = l[Math.floor(this.rnd() * l.length)], d = 120 * this.D.ad * (1 + this.min() * .03);
    if (this.phase === 1) { u.cap = 5; this.alerte(u, h.x, h.z, 3, 1.1, d * 1.6); }
    else { // RÉGIE retourne les méthodes de l'équipe contre elle
      u.cap = this.phase === 3 ? 2.1 : 2.9; const i = Math.floor(this.rnd() * 4);
      if (i === 0) { this.alerte(u, u.x, u.z, 8.5, 1.2, d * 1.8, v => this.pousse(v, v.x - u.x, v.z - u.z, 5)); }
      if (i === 1) { const x = h.x, z = h.z; this.zone({ k: 'trou', x, z, r: 5, dur: 1.6, team: 1, src: u, d: d * .5, tire: 3 }); }
      if (i === 2) for (let j = -2; j < 3; j++) { const a = Math.atan2(h.x - u.x, h.z - u.z) + j * .22; this.proj({ k: 'missileR', src: u, team: 1, x: u.x + Math.sin(a) * 3, z: u.z + Math.cos(a) * 3, dx: Math.sin(a), dz: Math.cos(a), v: 13, port: 18, r: .7, d: d * 1.1 }); }
      if (i === 3) for (const v of l) this.alerte(u, v.x, v.z, 2.6, .95, d * 1.4);
      if (this.phase === 3) for (let j = 0; j < 4; j++) { const a = this.rnd() * 6.28, r = 4 + this.rnd() * 9, [x, z] = this.w.clamp(u.x + Math.sin(a) * r, u.z + Math.cos(a) * r); this.alerte(u, x, z, 2.8, 1.5, d * 1.8); }
    }
  }

  // ---- Vagues, surcharges, métro ----
  min() { return this.t / 60 / this.k; }
  mob(type, v, team = 1, s = 0, off = 0) {
    const m = MOBS[type], k = (1 + this.min() * .072) * (team ? this.D.hp : 1), a = (1 + this.min() * .045) * (team ? this.D.ad : 1), V = this.w.voies[v], [x, z] = V.at(s), [x2, z2] = V.at(s + (s > V.L - 1 ? -1 : 1)), l = Math.hypot(x2 - x, z2 - z) || 1;
    return this.add({ k: 'mob', type, nom: m.nom, team, v, s, off, x: x - (z2 - z) / l * off, z: z + (x2 - x) / l * off, hp: m.hp * k, ad: m.ad * a, as: m.as, range: m.range, ms: m.ms, ar: m.ar, r: m.r, or: m.or * (1 + this.min() * .025), xp: m.xp, coups: 0 });
  }
  vague() {
    const n = this.wave++, m = this.min(), x2 = this.surge?.id === 'pointe' ? 2 : 1, c = this.q ? 1.2 : 1;
    for (const v in PLACE) {
      const L = this.w.voies[v].L, g = v === 'blvd' ? 1 : 0; for (let j = 0; j < x2; j++) {
        const nb = Math.min(6, 3 + g + Math.floor(m / 7)); for (let i = 0; i < nb; i++) this.after(i * .5 + j * 4, () => this.mob('relanceur', v, 1, 0, (i % 3 - 1) * 1.5));
        const ng = 1 + (m > 5 ? 1 : 0) + (m > 11 ? 1 : 0); for (let i = 0; i < ng; i++) this.after(3 + i * .5 + j * 4, () => this.mob('guichet', v, 1, 0, (i % 2 ? 1 : -1) * 1.6));
        if (m > 1.5 && n % (m > 9 ? 1 : 2) === PLACE[v] % (m > 9 ? 1 : 2)) this.after(5 + j * 4, () => this.mob('vigile', v, 1, 0, 0));
        if (m > 3 && n % 3 === PLACE[v]) this.after(6 + j * 4, () => this.mob('demarcheur', v, 1, 0, 2));
      }
      const f = this.front[v], s0 = f ? this.w.voies[v].proj(this.relais[v][f - 1].x, this.relais[v][f - 1].z) : L; for (let i = 0; i < 3; i++) this.after(i * .5, () => this.mob('drone', v, 0, s0, (i - 1) * 1.6));
    } void c;
  }
  propose(k, titre, ids, f) { this.choix = { k, titre, o: ids, f, t: this.t + 14 }; this.emit('choix'); }
  lanceSurge() {
    const o = this.shuffle(Object.keys(SURGES)).slice(0, 2); this.emit('regie', { q: 'surge', fort: 1 });
    this.propose('surge', 'Le réseau sature. Choisis ta surcharge.', o, id => { this.surge = { id, t: this.t + 90 * (this.q ? .6 : 1) }; this.emit('surge', { id }); if (id === 'soldes') { const l = Object.keys(BOSS).filter(b => ![...this.U.values()].some(u => u.k === 'boss' && u.type === b) && (b !== 'titan' || this.min() > 8)); if (l[0]) { this.bossT[l[0]] = 1e9; this.boss(l[0]); } } });
  }
  tourTrain(dt) {
    const T = this.train; T.t -= dt; if (T.x === null) { if (T.t < 3 && !T.av) { T.av = 1; this.emit('trainAvis'); if (this.moi.z > 42 && !this.moi.mort) this.emit('regie', { q: 'train' }); } if (T.t <= 0) { T.x = RAIL.x0 - 34; T.av = 0; this.emit('train'); } return; }
    T.x += 46 * dt; const a = T.x - 26, b = T.x; for (const u of [...this.U.values()]) if (!u.mort && (u.k === 'mob' || u.k === 'heros') && u.type !== 'titan' && u.x > Math.max(a, RAIL.x0) && u.x < Math.min(b, RAIL.x1) && Math.abs(u.z - RAIL.z) < RAIL.w + u.r * .5 && !this.a(u, 'inv') && u.train !== this.wave * 100 + Math.floor(this.t / 20)) { u.train = this.wave * 100 + Math.floor(this.t / 20); this.pousse(u, 0, -1, 4); u.par = 'le métro'; const d = u.k === 'heros' ? u.max * .85 : 1e5; u.touche = this.t; u.hp -= d; this.emit('dmg', { u: u.id, n: Math.min(d, u.max), c: true }); if (u.hp <= 0) this.tue(u.der && u.team === 1 && this.t - u.touche < 6 ? u.der : null, u); }
    if (a > RAIL.x1 + 30) { T.x = null; T.t = 45 * (this.q ? .7 : 1); }
  }

  // ---- Déplacements et attaques ----
  vit(u) { let v = u.ms * (1 - Math.min(.75, this.a(u, 'lent'))) * (1 + this.a(u, 'vite')); if (u.k === 'heros') { if (this.w.on('foule', u.x, u.z)) v *= .7; if (u.u.has('rollers') && this.w.on('periph', u.x, u.z)) v *= 1.14; } return v; }
  avance(u, x, z, dt, coll = true) {
    const dx = x - u.x, dz = z - u.z, l = Math.hypot(dx, dz); if (l < .05) return true; const p = Math.min(l, this.vit(u) * dt); let nx = u.x + dx / l * p, nz = u.z + dz / l * p; u.face = Math.atan2(dx, dz); u.bouge = this.t;
    if (u.team === 1) for (const w of this.Z) if (w.k === 'mur' && this.croise(u.x, u.z, nx, nz, w)) return false; if (coll) [nx, nz] = this.w.clamp(nx, nz, Math.min(1, u.r * .7)); u.x = nx; u.z = nz; return l - p < .1;
  }
  croise(x, z, nx, nz, w) { const c = (px, pz) => (px - w.x) * w.nx + (pz - w.z) * w.nz, a = c(x, z), b = c(nx, nz), l = Math.abs((nx - w.x) * w.nz - (nz - w.z) * w.nx); return l < w.l && (a * b <= 0 || (Math.abs(b) < .9 && Math.abs(b) < Math.abs(a))); }
  suit(u, dt) { if (!u.path.length) return; const [x, z] = u.path[0]; if (this.avance(u, x, z, dt) || Math.hypot(x - u.x, z - u.z) < .3) u.path.shift(); }
  /** Se met à portée de la cible et attaque. */
  frappe(u, c, dt) {
    const d = dist(u, c) - c.r, p = u.range + (u.k === 'heros' ? 0 : .2); if (d > p) { if (u.ms > 0) { if (u.k === 'heros') { u.rp = (u.rp || 0) - dt; if (u.rp <= 0 || !u.path.length) { u.rp = .35; this.va(u, c.x, c.z); } this.suit(u, dt); } else this.avance(u, c.x, c.z, dt); } return; }
    u.path = u.k === 'heros' ? [] : u.path; u.face = Math.atan2(c.x - u.x, c.z - u.z); if (u.atk > 0) return;
    const h = u.k === 'heros' ? u : null; let as = u.as * (1 + this.a(u, 'cadence')); if (h?.u.has('lames')) { as *= 1 + .07 * h.pile; h.pile = Math.min(8, h.pile + 1); h.pileT = this.t + 3; } u.atk = 1 / as; if (h) h.acte = this.t; this.emit('coup', { u: u.id, c: c.id });
    let dmg = u.ad, choc = false; if (h) { if (h.prise) { dmg *= 1.8; h.prise = false; } if (h.u.has('hyd') && !h.vus.has(c.id)) { h.vus.add(c.id); dmg *= 2; choc = h.combos.includes('choc'); } }
    if (u.type === 'guichet' && ++u.coups % 3 === 0) u.atk += 2.2;
    const touche = () => { if (c.mort || u.mort && u.k === 'heros') return; this.blesse(u, c, dmg); if (choc) { this.pousse(c, c.x - u.x, c.z - u.z, 4); this.fx('boom', c.x, c.z, 1.6, 0x23e5ff); } if (u.type === 'vigile' && c.k === 'heros') this.pousse(c, c.x - u.x, c.z - u.z, 1.4); if (u.type === 'demarcheur' && c.k === 'heros') this.buff(c, 'lent', 1.5, .3); };
    if (u.range > 4 || ['relais', 'planque', 'guichets'].includes(u.k)) this.proj({ k: h ? 'tir-' + h.cls : u.k === 'mob' ? 'tir-' + u.type : 'tir-tour', src: u, team: u.team, x: u.x, z: u.z, but: c, v: h ? 26 : 18, f: touche, y: u.k === 'relais' ? 5 : 1.2 }); else this.after(.12, touche);
  }
  tourMob(u, dt) {
    const V = this.w.voies[u.v], dir = u.team ? 1 : -1; if (this.a(u, 'stun')) return;
    if (u.type === 'demarcheur' && u.team === 1) { u.ch = (u.ch || 0) - dt; if (u.ch <= 0) { u.ch = 1.2; const l = this.H.filter(h => !h.mort && this.visible(u, h) && dist(h, this.planque) > 14), s = h => Math.min(...this.H.filter(o => o !== h && !o.mort).map(o => dist(o, h)), 60) - dist(h, u) * .5; u.proie = l.sort((a, b) => s(b) - s(a))[0]?.id; const p = this.U.get(u.proie); if (p && dist(p, u) > 7) this.va(u, p.x, p.z); } const p = this.U.get(u.proie); if (p && !p.mort && this.visible(u, p)) { if (dist(p, u) < 7) this.frappe(u, p, dt); else this.suit(u, dt); return; } }
    u.sc = (u.sc || 0) - dt; let c = this.U.get(u.cible); if (c && (c.mort || c.team === u.team || this.intouchable(c) || !this.visible(u, c) || dist(u, c) > 13)) c = null;
    if (!c || u.sc <= 0) { u.sc = .5 + this.rnd() * .2; const vue = this.w.zone(u.x, u.z) === 'panne' ? 4 : u.type === 'titan' ? 11 : 8.5; c = this.proche(u, vue, v => v.k === 'mob' && Math.abs(v.x - u.x) < 9) || this.proche(u, vue + 1.5); if (this.t - u.touche < 1.5 && u.der && !u.der.mort && dist(u, u.der) < 10 && this.visible(u, u.der) && u.team === 1 && this.rnd() < .5) c = u.der; u.cible = c?.id; }
    if (c) return this.frappe(u, c, dt);
    u.s = V.proj(u.x, u.z) + dir * 2.5; const [x, z] = V.at(u.s), [x2, z2] = V.at(u.s + 1), l = Math.hypot(x2 - x, z2 - z) || 1; const lim = u.team === 0 && !this.ouvert && u.s < 6; if (lim) return; let tx = x - (z2 - z) / l * u.off, tz = z + (x2 - x) / l * u.off; if (u.team === 1 && u.s >= V.L - .5) { tx = BASE[0]; tz = BASE[1]; } if (u.team === 0 && u.s <= 1) { tx = COEUR[0]; tz = COEUR[1]; } this.avance(u, tx, tz, dt);
  }
  tourHeros(h, dt) {
    if (h.mort) { if (this.t >= h.retour) { h.mort = false; h.x = BASE[0] + 3; h.z = BASE[1] - 3; h.hp = h.max; h.sh = 0; h.cible = null; if (h.saisie) { h.saisie = null; this.recalc(h); } this.emit('retour', { u: h.id }); } else if (h.bot) this.emplettes(h); h.or += 1.3 * dt; return; }
    h.or += (this.q ? 2.4 : 1.3) * dt; for (const s in h.cdA) h.cdA[s] = Math.max(0, h.cdA[s] - dt); if (h.pile && h.pileT < this.t) h.pile = 0; if (h.vus.size > 200) h.vus.clear();
    const calme = this.t - h.touche > 5; if (dist(h, this.planque) < 9) this.soin(h, .14 * dt); else if (calme) this.soin(h, (h.u.has('regen') ? .03 : .006) * dt); else this.soin(h, .002 * dt);
    if (h.rappel) { if (this.t >= h.rappel) { h.rappel = 0; h.x = BASE[0] + 2; h.z = BASE[1] - 2; h.path = []; this.emit('teleport', { u: h.id }); } return; }
    if (this.a(h, 'stun')) return; if (h.bot) { h.th = (h.th ?? this.rnd() * .3) - dt; if (h.th <= 0) { h.th = .22; pense(this, h); } }
    let c = h.cible && this.U.get(h.cible); if (c && (c.mort || c.team === h.team || (this.intouchable(c) && c.k !== 'leurre'))) { c = null; h.cible = null; }
    if (c) this.frappe(h, c, dt); else if (h.path.length) this.suit(h, dt); else if (!h.bot) { const n = this.proche(h, h.range + 1.5, v => v.k !== 'leurre'); if (n && !this.a(h, 'invis')) h.cible = n.id; }
  }
  soin(h, f) { if (h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * f); }
  emplettes(h) { for (const id of HEROS[h.cls].build) { const p = GREFFES[id].p; if (h.G[p]) continue; if (h.or >= this.prix(id)) this.achete(h, id); else break; } }

  step(dt) {
    if (this.fin) { this.t += dt; return; } this.t += dt; const t = this.t;
    if (t >= this.nextWave) { this.nextWave = t + 30 * (this.q ? .75 : 1); this.vague(); }
    for (const b in this.bossT) if (t >= this.bossT[b]) { this.bossT[b] = 1e9; this.boss(b); }
    if (t >= this.nextSurge) { this.nextSurge = t + 240 * this.k; this.lanceSurge(); } if (this.surge && t > this.surge.t) { this.surge = null; this.emit('surgeFin'); } if (this.choix && t > this.choix.t) this.tranche(Math.floor(this.rnd() * this.choix.o.length));
    for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].t <= t) { const l = this.later.splice(i, 1)[0]; l.f(); }
    this.tourTrain(dt); this.tourCoeur(dt);
    for (const u of [...this.U.values()]) {
      if (u.B.length) u.B = u.B.filter(b => b.t > t); if (u.sh && u.shT < t) u.sh = 0; u.atk = Math.max(0, u.atk - dt);
      if (u.k === 'heros' && !u.mort) { const c = !this.a(u, 'inv') && this.w.on('periph', u.x, u.z) && !this.w.on('blvd', u.x, u.z) && !this.w.on('arene', u.x, u.z); u.tapis = c; if (c) { [u.x, u.z] = this.w.clamp(u.x + 1.5 * dt, u.z + 1.5 * dt); } }
      if (u.kn) { u.kn.t -= dt; u.x += u.kn.x * dt; u.z += u.kn.z * dt; const n = this.w.near(u.x, u.z); if (n.d > .5 && n.c.k === 'toits' && !this.w.on('ruelle', u.x, u.z)) { u.kn = null; this.emit('chute', { u: u.id, x: u.x, z: u.z }); if (u.k === 'heros') { u.par = 'la gravité'; if (!u.bot) this.emit('regie', { q: 'chute' }); } this.tue(u.der && u.team === 1 ? u.der : null, u); continue; } if (n.c.k !== 'toits') [u.x, u.z] = this.w.clamp(u.x, u.z); if (u.kn.t <= 0) { u.kn = null; [u.x, u.z] = this.w.clamp(u.x, u.z); } continue; }
      if (u.dash) { const d = u.dash, p = Math.min(dt, d.t); d.t -= p; u.x += d.x * p; u.z += d.z * p; if (!d.libre) [u.x, u.z] = this.w.clamp(u.x, u.z); if (d.t <= 1e-4) { u.dash = null; [u.x, u.z] = this.w.clamp(u.x, u.z); d.fin?.(); } continue; }
      if (u.k === 'heros') this.tourHeros(u, dt); else if (u.k === 'mob') { if (u.converti && u.converti < t) { u.converti = 0; u.hp = 0; u.mort = true; this.U.delete(u.id); this.emit('mort', { u: u.id, k: 'mob', type: u.type, x: u.x, z: u.z }); continue; } this.tourMob(u, dt); }
      else if (u.k === 'boss') { if (!this.a(u, 'stun')) this.tourBoss(u, dt); }
      else if (u.k === 'relais' || u.k === 'planque' || (u.k === 'guichets')) { let c = this.U.get(u.cible); if (!c || c.mort || c.team === u.team || dist(u, c) > u.range + 1 || !this.visible(u, c)) { c = this.proche(u, u.range, v => v.k === 'mob') || this.proche(u, u.range); u.cible = c?.id; } if (c) this.frappe(u, c, dt); if (u.k !== 'guichets' && t - u.touche > 10 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * (u.team ? .006 : .012) * dt); if (u.k === 'planque' && u.hp < u.max * .6 && !this.vuP) { this.vuP = 1; this.emit('regie', { q: 'planque', fort: 1 }); } }
    }
    this.projectiles(dt); this.zones(dt); this.ecarte();
    for (const [x, z] of DISTRIB) { const id = x + ',' + z; this.dt ??= {}; if ((this.dt[id] || 0) > t) continue; const h = this.H.find(h => !h.mort && h.hp < h.max * .9 && Math.hypot(h.x - x, h.z - z) < 2.2); if (h) { this.dt[id] = t + 60; this.soigne(null, h, h.max * .3); this.fx('halo', x, z, 2.5, 0x2effb0); this.emit('distrib', { u: h.id }); } }
  }
  projectiles(dt) {
    this.P = this.P.filter(p => {
      p.t += dt; const ox = p.x, oz = p.z; if (p.but) { if (p.but.mort && p.but.k !== 'heros') return false; const dx = p.but.x - p.x, dz = p.but.z - p.z, l = Math.hypot(dx, dz), s = p.v * dt; if (l <= s + .3) { p.f(p.but); return false; } p.x += dx / l * s; p.z += dz / l * s; p.dx = dx / l; p.dz = dz / l; } else { p.x += p.dx * p.v * dt; p.z += p.dz * p.v * dt; p.port -= p.v * dt; }
      if (p.team === 1) for (const w of this.Z) if (w.k === 'mur' && this.croise(ox, oz, p.x, p.z, w)) { this.fx('étincelle', p.x, p.z, 1, 0xff9a2e); return false; } if (p.but) return p.t < 5;
      for (const u of this.autour(p.x, p.z, p.r, p.team)) { if (p.vus.has(u.id)) continue; p.vus.add(u.id); if (u.k === 'planque') continue; if (p.touche) p.touche(u, p); else this.blesse(p.src, u, p.d, { sort: true, x: ox, z: oz }); if (!p.perce) { p.mort?.(p); return false; } } if (p.port <= 0) { p.mort?.(p); return false; } return true;
    });
  }
  zones(dt) {
    this.Z = this.Z.filter(z => {
      const e = this.t - z.t0; if (z.suit) { z.x = z.suit.x; z.z = z.suit.z; if (z.suit.mort) return false; }
      if (z.tire) for (const u of this.autour(z.x, z.z, z.r, z.team)) if ((u.k === 'mob' || u.k === 'heros') && u.type !== 'titan') { const l = dist(u, z); if (l > .6) [u.x, u.z] = this.w.clamp(u.x + (z.x - u.x) / l * z.tire * dt, u.z + (z.z - u.z) / l * z.tire * dt); }
      z.tick -= dt; if (z.f && z.tick <= 0) { z.tick += z.pas || .5; z.f(z); } else if (z.d && z.k === 'trou' && z.team === 1 && z.tick <= 0) { z.tick = .4; this.zoneDmg(z.src, z.x, z.z, z.r, z.d * .4); }
      if (e >= z.dur) { z.fin?.(z); return false; } return true;
    });
  }
  ecarte() { const l = [...this.U.values()].filter(u => !u.mort && u.k !== 'leurre' && !u.dash); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x; if (dx > 5 || dx < -5) continue; const dz = b.z - a.z, m = (a.r + b.r) * .82, d = Math.hypot(dx, dz); if (d >= m || d < 1e-4) continue; const fa = a.ms > 0 && a.k !== 'boss', fb = b.ms > 0 && b.k !== 'boss'; if (!fa && !fb) continue; const p = (m - d) / d * (fa && fb ? .25 : .5); if (fa) [a.x, a.z] = this.w.clamp(a.x - dx * p, a.z - dz * p); if (fb) [b.x, b.z] = this.w.clamp(b.x + dx * p, b.z + dz * p); } }
}
