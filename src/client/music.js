// Musique originale de Mornemer : valse lente en ré dorien, jouée par des instruments synthétisés.
// Concertina, cordes pincées, violon discret, bourdon grave, tambour doux. Aucun enregistrement n'est utilisé.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = n => 440 * 2 ** ((N[n[0]] + 12 * (+n.at(-1) + 1) - 69) / 12);
const P = s => s.split('|').map(b => b.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n === '-' ? 0 : hz(n), +d]; })); // note:durée en croches
const A1 = P('D4:3 F4:1 G4:2|A4:4 G4:2|F4:3 G4:1 E4:2|D4:6|C4:3 E4:1 G4:2|A4:3 B4:1 A4:2|G4:2 F4:2 E4:2|D4:6'), A2 = P('D4:3 F4:1 G4:2|A4:4 C5:2|B4:3 A4:1 G4:2|A4:6|F4:3 E4:1 F4:2|G4:2 E4:2 C4:2|E4:3 C4:1 E4:2|D4:6');
const B1 = P('A4:3 C5:1 B4:2|A4:4 F4:2|G4:3 A4:1 G4:2|E4:6|F4:2 E4:2 D4:2|C4:4 A3:2|B3:2 C4:2 E4:2|D4:6'), B2 = P('D5:4 C5:2|A4:3 G4:1 F4:2|G4:2 A4:2 B4:2|A4:6|C5:3 B4:1 A4:2|G4:3 F4:1 E4:2|F4:2 E4:2 C4:2|D4:6');
const CH = { d: ['D2', 'A3', 'D4', 'F4'], C: ['C2', 'G3', 'C4', 'E4'], F: ['F2', 'A3', 'C4', 'F4'], G: ['G2', 'G3', 'B3', 'D4'], a: ['A2', 'A3', 'C4', 'E4'] }; for (const k in CH) CH[k] = CH[k].map(hz);
const SONG = [['ddCd', null], ['dFCdCFCd', A1, 'c'], ['dFGaFCad', A2, 'c'], ['aFCadaGd', B1, 'v'], ['daGaFCad', B2, 'cv'], ['dCGdaCGd', null], ['dFCdCFCd', A1, 'v'], ['aFCadaGd', B1, 'c'], ['daGaFCad', B2, 'v'], ['dGCd', null]];
export function music(A, out) {
  const bus = A.createGain(); bus.connect(out); const wet = A.createGain(), conv = A.createConvolver(); wet.gain.value = .34; { const n = A.sampleRate * 2.6 | 0, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } conv.buffer = b; } wet.connect(conv).connect(bus);
  const E = .42, strings = new Map(); let sec = 0, bar = 0, next = A.currentTime + .6, on = true;
  const env = (t, d, v, a = .02, r = .1) => { const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - r)); g.gain.linearRampToValueAtTime(0, t + d); return g; };
  const to = (g, p = 0) => { const q = A.createStereoPanner(); q.pan.value = p; g.connect(q); q.connect(bus); q.connect(wet); };
  const pluck = (f, t, v, p) => { // corde pincée (Karplus-Strong), calculée une fois par note
    let b = strings.get(f); if (!b) { const n = A.sampleRate * 2.2 | 0, k = Math.round(A.sampleRate / f); b = A.createBuffer(1, n, A.sampleRate); const d = b.getChannelData(0); let l = 0; for (let i = 0; i < k; i++) d[i] = l = l * .55 + (Math.random() * 2 - 1) * .45; for (let i = k; i < n; i++) d[i] = (d[i - k] + (d[i - k + 1] ?? 0)) * .4985; strings.set(f, b); }
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); to(g, p); s.start(t); };
  const reed = (f, t, d, v) => { const g = env(t, d, v, .07, .13), l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(900, t); l.frequency.linearRampToValueAtTime(1700, t + d * .4); l.frequency.linearRampToValueAtTime(1000, t + d); for (const [q, w, a] of [[1, 'sawtooth', .5], [1.0045, 'square', .28], [2.003, 'sawtooth', .13]]) { const o = A.createOscillator(), h = A.createGain(); o.type = w; o.frequency.value = f * q; h.gain.value = a; o.connect(h).connect(l); o.start(t); o.stop(t + d + .05); } l.connect(g); to(g, -.18); };
  const bow = (f, t, d, v) => { const g = env(t, d, v, .16, .2), l = A.createBiquadFilter(), o = A.createOscillator(), lf = A.createOscillator(), lg = A.createGain(); l.type = 'lowpass'; l.frequency.value = 1500; l.Q.value = 1.4; o.type = 'sawtooth'; o.frequency.value = f; lf.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + Math.min(d, .7)); lf.connect(lg).connect(o.frequency); o.connect(l).connect(g); to(g, .25); for (const q of [o, lf]) { q.start(t); q.stop(t + d + .05); } };
  const drum = (t, v, f = 82) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .22); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .34); o.connect(g); to(g); o.start(t); o.stop(t + .4); };
  const step = () => {
    if (!on || A.state !== 'running') { next = Math.max(next, A.currentTime + .2); return; }
    while (next < A.currentTime + 1.2) {
      const [ch, tune, who] = SONG[sec], c = CH[ch[bar]], h = () => (Math.random() - .5) * .016; bow(c[0], next, E * 6.1, .038); pluck(c[0] * 2, next + h(), .2, -.1);
      for (const [i, k] of [[1, 1], [2, 2], [3, 3], [4, 2], [5, 1]]) if (i !== 3 || bar % 2 || !tune) pluck(c[k], next + i * E + h(), .085 + Math.random() * .03, .3 - k * .1);
      if (tune || sec) { drum(next, .11); if (bar % 2) drum(next + E * 4, .05, 105); }
      if (tune) { let t = next; for (const [f, d] of tune[bar]) { if (f) { if (who.includes('c')) reed(f, t + h(), d * E * .97, .05); if (who.includes('v')) bow(f * (who.length > 1 ? .5 : 1), t + .02, d * E, .042); } t += d * E; } }
      next += E * 6; if (++bar >= ch.length) { bar = 0; sec = (sec + 1) % SONG.length; }
    }
  };
  setInterval(step, 300); return { set(v) { on = v > 0; bus.gain.setTargetAtTime(v, A.currentTime, .4); } };
}
