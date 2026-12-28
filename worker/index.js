import { DurableObject } from 'cloudflare:workers';
import { Sim, newProfile } from '../src/shared/sim.js';
import { CLASSES } from '../src/shared/data.js';
const MAX = 50, STEP = 1 / 15, SITES = ['mornemer.pages.dev']; // autres adresses autorisées à rejoindre ce serveur
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/ws' || u.pathname === '/api/etat' || u.pathname === '/api/compte') return env.MONDE.get(env.MONDE.idFromName('cordefosse-1')).fetch(req);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Introuvable', { status: 404 });
  },
};
/** Une instance de Cordefosse : simulation autoritaire, 50 joueurs au plus, personnages en SQLite. */
export class Monde extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.cl = new Map(); this.iv = null; this.n = 0; ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS perso (cle TEXT PRIMARY KEY, data TEXT NOT NULL, maj INTEGER NOT NULL)'); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS compte (nom TEXT PRIMARY KEY, aff TEXT NOT NULL, sel TEXT NOT NULL, hash TEXT NOT NULL, jeton TEXT NOT NULL UNIQUE, cree INTEGER NOT NULL)'); this.lim = new Map(); }
  /** Vrai si la clé a dépassé n essais sur la fenêtre glissante (10 min). */
  trop(cle, n) { const t = Date.now(), e = (this.lim.get(cle) || []).filter(x => t - x < 6e5); if (this.lim.size > 5000) this.lim.clear(); this.lim.set(cle, e); return e.length >= n; }
  note(cle) { const e = this.lim.get(cle) || []; e.push(Date.now()); this.lim.set(cle, e); }
  async compte(req) {
    const o = req.headers.get('Origin'), h = o && URL.canParse(o) ? new URL(o).host : o, ok = SITES.includes(h), rep = (x, status = 200) => Response.json(x, { status, headers: ok ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {} });
    if (req.method !== 'POST' || (o && !ok && h !== new URL(req.url).host)) return rep({ err: 'Requête refusée.' }, 403);
    let m; try { const t = await req.text(); if (t.length > 600) throw 0; m = JSON.parse(t); } catch { return rep({ err: 'Requête illisible.' }, 400); }
    const sql = this.ctx.storage.sql, hex = /^[0-9a-f]{32}$/, k = hex.test(m?.k) ? m.k : null, ip = req.headers.get('CF-Connecting-IP') || 'local';
    if (m?.a === 'liste') { const l = {}; if (k) for (const c in CLASSES) { const r = sql.exec('SELECT data FROM perso WHERE cle = ?', k + ':' + c).toArray()[0]; if (r) l[c] = JSON.parse(r.data).lvl; } return rep({ l }); }
    if (typeof m?.nom !== 'string' || typeof m.code !== 'string' || !/^[\p{L}\p{N}_-]{3,16}$/u.test(m.nom.normalize('NFC')) || m.code.length < 6 || m.code.length > 64) return rep({ err: 'Nom ou code invalide.' });
    const aff = m.nom.normalize('NFC'), nom = aff.toLowerCase(), H = async sel => { const c = await crypto.subtle.importKey('raw', new TextEncoder().encode(m.code.normalize('NFC')), 'PBKDF2', false, ['deriveBits']); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sel), iterations: 100000 }, c, 256))].map(b => b.toString(16).padStart(2, '0')).join(''); }, rnd = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (m.a === 'creer') {
      if (this.trop('c' + ip, 5)) return rep({ err: 'Trop de comptes créés. Réessaie dans dix minutes.' }); if (sql.exec('SELECT 1 FROM compte WHERE nom = ?', nom).toArray().length) return rep({ err: 'Ce nom est déjà pris.' }); this.note('c' + ip);
      const sel = rnd(), hash = await H(sel), jeton = k && !sql.exec('SELECT 1 FROM compte WHERE jeton = ?', k).toArray().length ? k : rnd(); // les personnages déjà joués ici rejoignent le compte
      try { sql.exec('INSERT INTO compte VALUES (?, ?, ?, ?, ?, ?)', nom, aff, sel, hash, jeton, Date.now()); } catch { return rep({ err: 'Ce nom est déjà pris.' }); } return rep({ k: jeton, nom: aff });
    }
    if (m.a === 'entrer') {
      if (this.trop('e' + ip, 20) || this.trop('n' + ip + nom, 6) || this.trop('t' + nom, 40)) return rep({ err: 'Trop d’essais. Réessaie dans dix minutes.' }); for (const x of ['e' + ip, 'n' + ip + nom, 't' + nom]) this.note(x);
      const r = sql.exec('SELECT * FROM compte WHERE nom = ?', nom).toArray()[0], hash = await H(r?.sel || 'absent'); let d = r ? 0 : 1; if (r) for (let i = 0; i < 64; i++) d |= hash.charCodeAt(i) ^ r.hash.charCodeAt(i); // comparaison à durée constante
      if (d) return rep({ err: 'Nom ou code incorrect.' }); this.lim.delete('n' + ip + nom); return rep({ k: r.jeton, nom: r.aff });
    }
    return rep({ err: 'Action inconnue.' }, 400);
  }
  fetch(req) {
    if (new URL(req.url).pathname === '/api/compte') return this.compte(req);
    if (new URL(req.url).pathname === '/api/etat') { const o = req.headers.get('Origin'), ok = o && URL.canParse(o) && SITES.includes(new URL(o).host); return Response.json({ joueurs: this.cl.size, max: MAX }, { headers: ok ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {} }); }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
    const o = req.headers.get('Origin'), h = o && URL.canParse(o) ? new URL(o).host : o; if (o && h !== new URL(req.url).host && !SITES.includes(h)) return new Response('Origine refusée', { status: 403 });
    const [a, b] = Object.values(new WebSocketPair()); b.accept(); let id = null, tok = 60, last = Date.now();
    b.addEventListener('message', e => {
      const n = Date.now(); tok = Math.min(60, tok + (n - last) * .05); last = n; if (--tok < 0) return; // limite : 50 messages/s
      if (typeof e.data !== 'string' || e.data.length > 4000) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (id) { try { this.sim.handle(id, m); } catch (x) { console.error('message refusé', x); } } else if (m?.t === 'hello') id = this.join(b, m);
    });
    const bye = () => { if (id) this.leave(id, b); id = null; }; b.addEventListener('close', bye); b.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: a });
  }
  join(ws, m) {
    const no = r => { ws.send(JSON.stringify({ t: 'non', r })); ws.close(1000); return null; };
    if (!/^[0-9a-f]{32}$/.test(m.k) || !Object.hasOwn(CLASSES, m.cls)) return no('Identifiants invalides.');
    const name = String(m.name || '').replace(/[^\p{L}\p{N} '’-]/gu, '').trim().slice(0, 16) || 'Anonyme', cle = m.k + ':' + m.cls;
    const old = [...this.cl].find(([, c]) => c.cle === cle); if (old) { this.leave(old[0], old[1].ws); old[1].ws.close(4000, 'Connecté ailleurs'); }
    if (this.cl.size >= MAX) return no('Cordefosse est pleine. Réessaie dans un instant, ou joue en solo.');
    if (!this.sim) { this.sim = new Sim(); this.sim.onSave = ids => ids.forEach(i => this.save(i)); } const row = this.ctx.storage.sql.exec('SELECT data FROM perso WHERE cle = ?', cle).toArray()[0], pr = row ? JSON.parse(row.data) : newProfile(name, m.cls); pr.name = name;
    const id = 'j' + ++this.n; this.cl.set(id, { ws, cle }); this.sim.add(id, pr); ws.send(JSON.stringify({ t: 'hi', id }));
    if (!this.iv) { this.last = Date.now(); this.k = 0; this.iv = setInterval(() => this.tick(), 66); } return id;
  }
  leave(id, ws) { const c = this.cl.get(id); if (!c || c.ws !== ws) return; this.save(id); this.cl.delete(id); this.sim.remove(id); if (!this.cl.size) { clearInterval(this.iv); this.iv = null; } }
  save(id) { const c = this.cl.get(id), p = this.sim.P.get(id); if (!c || !p) return; this.sim.sync(p); this.ctx.storage.sql.exec('INSERT INTO perso VALUES (?, ?, ?) ON CONFLICT(cle) DO UPDATE SET data = excluded.data, maj = excluded.maj', c.cle, JSON.stringify(p.pr), Date.now()); }
  tick() {
    const n = Date.now(); let dt = Math.min(.3, (n - this.last) / 1000); this.last = n; while (dt > .001) { const q = Math.min(dt, STEP); this.sim.step(q); dt -= q; }
    for (const [id, c] of this.cl) { try { c.ws.send(JSON.stringify(this.sim.snap(id))); } catch { this.leave(id, c.ws); } }
    if (++this.k % 225 === 0) for (const id of this.cl.keys()) this.save(id);
  }
}
