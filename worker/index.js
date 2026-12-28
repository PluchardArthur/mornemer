import { DurableObject } from 'cloudflare:workers';
import { Sim, newProfile } from '../src/shared/sim.js';
import { CLASSES } from '../src/shared/data.js';
const MAX = 50, STEP = 1 / 15, SITES = ['mornemer.pages.dev']; // autres adresses autorisées à rejoindre ce serveur
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/ws' || u.pathname === '/api/etat') return env.MONDE.get(env.MONDE.idFromName('cordefosse-1')).fetch(req);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Introuvable', { status: 404 });
  },
};
/** Une instance de Cordefosse : simulation autoritaire, 50 joueurs au plus, personnages en SQLite. */
export class Monde extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.cl = new Map(); this.iv = null; this.n = 0; ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS perso (cle TEXT PRIMARY KEY, data TEXT NOT NULL, maj INTEGER NOT NULL)'); }
  fetch(req) {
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
