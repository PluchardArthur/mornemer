import { Sim, newProfile } from '../shared/sim.js';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } } };
export const store = ls; const key = c => 'mornemer.solo.' + c;
export const soloSaves = () => Object.fromEntries(['briselame', 'harponnier', 'poudrier', 'chantemaree', 'cartomage', 'contrebandier'].map(c => [c, ls.get(key(c))]));
/** Partie solo : la même simulation que le serveur, dans l'onglet. */
export function solo(name, cls, on) {
  const s = new Sim(), pr = ls.get(key(cls)) || newProfile(name, cls); pr.name = name; const p = s.add('moi', pr); let last = performance.now(), sv = 0;
  const save = () => { s.sync(p); ls.set(key(cls), p.pr); }, tick = () => { const n = performance.now(); let dt = Math.min(.25, (n - last) / 1000); last = n; while (dt > .001) { const q = Math.min(dt, .07); s.step(q); dt -= q; } on(JSON.parse(JSON.stringify(s.snap('moi')))); if ((sv += 1) > 60) { sv = 0; save(); } };
  on({ t: 'hi', id: 'moi' }); const iv = setInterval(tick, 62); addEventListener('pagehide', save); return { send: m => s.handle('moi', m), sim: s, p, close() { clearInterval(iv); save(); } };
}
const SRV = location.host === 'mornemer.pages.dev' ? 'https://mornemer.arthurpluchard.workers.dev' : ''; // l'adresse pages.dev partage le même monde
export const code = () => { let tk = ls.get('mornemer.jeton'); if (!/^[0-9a-f]{32}$/.test(tk)) { tk = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); ls.set('mornemer.jeton', tk); } return tk; };
export const compte = () => ls.get('mornemer.compte');
export const setTok = (k, nom) => { if (!compte() && nom) ls.set('mornemer.jeton.avant', ls.get('mornemer.jeton')); ls.set('mornemer.jeton', k); ls.set('mornemer.compte', nom); };
export const sortir = () => { ls.set('mornemer.jeton', ls.get('mornemer.jeton.avant')); ls.set('mornemer.compte', null); };
export async function api(o) { try { const r = await fetch(SRV + '/api/compte', { method: 'POST', body: JSON.stringify(o) }); return await r.json(); } catch { return { err: 'Le serveur ne répond pas. Réessaie dans un instant.' }; } }
export async function online() { if (!location.protocol.startsWith('http')) return null; try { const c = new AbortController(); setTimeout(() => c.abort(), 5000); const r = await fetch(SRV + '/api/etat', { signal: c.signal }); const j = await r.json(); return j && typeof j.joueurs === 'number' ? j : null; } catch { return null; } }
export function net(name, cls, on, lost) {
  const tk = code();
  const w = new WebSocket((SRV || location.origin).replace(/^http/, 'ws') + '/ws'); let done = false; const end = r => { if (!done) { done = true; lost(r); } };
  w.onopen = () => w.send(JSON.stringify({ t: 'hello', k: tk, name, cls })); w.onmessage = e => { const m = JSON.parse(e.data); m.t === 'non' ? end(m.r) : on(m); }; w.onclose = () => end('Connexion perdue. Ta progression est sauvegardée.');
  return { send: m => { if (w.readyState === 1) w.send(JSON.stringify(m)); }, close() { done = true; w.close(); } };
}
