// Projectiles, zones au sol, particules et éclats. Lit l'état de la simulation, ne le modifie jamais.
import * as T from 'three';
import { HEROS } from '../shared/data.js';
import { modele, HOLO, H } from './modeles.js';
const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
const V = 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// Disque au sol paramétrable. m : 0 anneau, 1 alerte qui se remplit, 2 trou noir, 3 flaque, 4 aura rythmée, 5 arc de lame
const DISQUE = `varying vec2 q;uniform vec3 c;uniform float k,a,t;uniform int m;void main(){float r=length(q);if(r>1.)discard;float an=atan(q.y,q.x),v=0.;vec3 col=c;
if(m==0){v=smoothstep(.12,0.,abs(r-k*.9))*(1.-k*k)*2.+(1.-k)*(1.-r)*.5;}
else if(m==1){v=smoothstep(.05,.0,abs(r-.96))*1.6+step(r,k)*.34+smoothstep(.04,.0,abs(r-k))*.9+.1*step(.5,fract((q.x+q.y)*4.-t));}
else if(m==2){float s=sin(an*3.+12./max(r,.12)-t*14.);v=smoothstep(1.,.3,r)*(.35+.65*s*s)*smoothstep(.16,.3,r)+smoothstep(.05,0.,abs(r-.2))*2.5+smoothstep(.04,0.,abs(r-.97))*.8;}
else if(m==3){float w=.86+.09*sin(an*5.+t*2.)+.05*sin(an*9.-t*3.);v=step(r,w)*(.32+.25*sin(q.x*9.+t*3.)*sin(q.y*8.-t*4.))+smoothstep(.06,0.,abs(r-w))*1.2;}
else if(m==4){v=smoothstep(.035,0.,abs(r-.97))+smoothstep(.09,0.,abs(r-fract(t*1.2)))*(1.-r)*1.2+.05;}
else{float d=abs(an);v=smoothstep(1.15,.7,d)*smoothstep(.45+k*.3,.95,r)*(1.-k)*2.6;}
gl_FragColor=vec4(col*v*a,1.);}`;
const plan = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), disque = (c, m, a = 1) => new T.Mesh(plan, new T.ShaderMaterial({ ...add, vertexShader: V, fragmentShader: DISQUE, uniforms: { c: { value: new T.Color(c) }, k: { value: 0 }, a: { value: a }, t: H.t, m: { value: m } } }));
const lum = (g, c, f = 2) => new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f) }));
const G = { bille: new T.SphereGeometry(.17, 8, 6), trait: new T.BoxGeometry(.09, .09, .9), missile: new T.ConeGeometry(.24, 1, 8).rotateX(1.57), note: new T.IcosahedronGeometry(.34, 0) };
const TIRS = { 'tir-oxane': ['bille', 0x8f7bff], particule: ['bille', 0xb9a8ff, 2.2], 'tir-milo': ['trait', 0xffd23f], mini: ['missile', 0xff7a2e, .6], missile: ['missile', 0xffd23f, 1.7], 'tir-dj': ['note', 0xff5bd0, .7], 'tir-guichet': ['trait', 0xff2e4d], 'tir-drone': ['trait', 0x23e5ff], note: ['note', 0xff3df0], missileR: ['missile', 0xff2e4d, 1.8] };
const N = 2400;
export class Effets {
  constructor(sc) {
    this.sc = sc; this.g = new T.Group(); sc.add(this.g); this.P = new Map(); this.Z = new Map(); this.E = []; this.i = 0;
    const g = new T.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.sz = new Float32Array(N); this.vel = new Float32Array(N * 3); this.vie = new Float32Array(N); this.dur = new Float32Array(N).fill(1); this.c0 = new Float32Array(N * 3); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('color', new T.BufferAttribute(this.col, 3)); g.setAttribute('sz', new T.BufferAttribute(this.sz, 1));
    this.pt = new T.Points(g, new T.ShaderMaterial({ ...add, vertexShader: 'attribute vec3 color;attribute float sz;varying vec3 c;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*620./-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;void main(){vec2 q=abs(gl_PointCoord-.5);float d=max(q.x,q.y);gl_FragColor=vec4(c*smoothstep(.5,.2,d),1.);}' })); this.pt.frustumCulled = false; this.g.add(this.pt);
  }
  gerbe(x, y, z, n, c, v = 6, s = .22, d = .6, haut = 1) { C.set(c); for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % N, a = Math.random() * 6.283, w = v * (.3 + Math.random() * .7); this.pos.set([x, y, z], i * 3); this.vel.set([Math.sin(a) * w, (Math.random() * .9 + .1) * v * .8 * haut, Math.cos(a) * w], i * 3); this.vie[i] = this.dur[i] = d * (.6 + Math.random() * .6); this.sz[i] = s * (.6 + Math.random() * .8); this.c0.set([C.r * 1.6, C.g * 1.6, C.b * 1.6], i * 3); } }
  eclat(o, dur, f) { this.g.add(o); this.E.push({ o, t: 0, dur, f }); }
  anneau(x, z, r, c, d = .45, a = 1) { const m = disque(c, 0, a); m.position.set(x, .12, z); m.scale.setScalar(r * 1.1); this.eclat(m, d, (o, k) => { o.material.uniforms.k.value = 1 - (1 - k) ** 2; }); }
  fx(e) {
    const { k, x, z, r, c } = e;
    if (k === 'boom') { this.anneau(x, z, r, c, .5, 1.4); this.gerbe(x, .5, z, Math.min(70, 14 + r * 7), c, 3 + r * 1.6, .26, .7); if (r > 4) { const m = lum(new T.CylinderGeometry(.25, .6, 9, 12, 1, true), c, 2.2); m.material.transparent = true; m.material.blending = T.AdditiveBlending; m.material.depthWrite = false; m.material.side = T.DoubleSide; m.position.set(x, 4, z); this.eclat(m, .35, (o, k) => { o.material.opacity = .8 * (1 - k); o.scale.set(1 + k * 2, 1, 1 + k * 2); }); } }
    else if (k === 'arc') { const m = disque(c, 5, 1.3); m.position.set(x, 1, z); m.scale.setScalar(r * 1.15); m.rotation.y = e.a - Math.PI / 2; this.eclat(m, .24, (o, k) => { o.material.uniforms.k.value = k; }); this.gerbe(x + Math.sin(e.a) * r * .7, 1, z + Math.cos(e.a) * r * .7, 7, c, 5, .14, .35); }
    else if (k === 'halo') { this.anneau(x, z, r * 1.4, c, .55); this.gerbe(x, .3, z, 14, c, 2.4, .16, .8, 2.4); }
    else if (k === 'onde') this.anneau(x, z, r, c, .7); else if (k === 'fumée') this.gerbe(x, 1, z, 34, c, 4, .3, .7); else if (k === 'étincelle') this.gerbe(x, 1.1, z, 9, c, 6, .13, .3); else if (k === 'impact') { this.anneau(x, z, r, c, .4); this.gerbe(x, .4, z, 22, c, 5, .2, .5); }
    else if (k === 'lien') { const d = Math.hypot(e.x2 - x, e.z2 - z), m = lum(new T.BoxGeometry(.12, .12, d), c, 2.2); m.position.set((x + e.x2) / 2, 1.1, (z + e.z2) / 2); m.rotation.y = Math.atan2(e.x2 - x, e.z2 - z); this.eclat(m, .22, (o, k) => { o.scale.x = o.scale.y = 1 - k; }); this.gerbe(e.x2, 1.1, e.z2, 12, c, 4, .16, .4); }
  }
  portee(x, z, r, c = 0x23e5ff) { if (!this.po) { this.po = disque(c, 0, .5); this.po.material.uniforms.k.value = 1.066; this.g.add(this.po); } this.po.visible = r > 0; this.po.material.fragmentShader; this.po.position.set(x, .1, z); this.po.scale.setScalar(r * 1.05); this.po.material.uniforms.k.value = 1.06; this.po.material.uniforms.a.value = 0; if (!this.pr) { this.pr = new T.Mesh(new T.RingGeometry(.985, 1, 90).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, depthWrite: false })); this.g.add(this.pr); } this.pr.visible = r > 0; this.pr.position.set(x, .13, z); this.pr.scale.setScalar(Math.max(.01, r)); }
  tir(p) {
    if (p.k === 'double') { const m = modele({ k: 'heros', cls: 'vesper' }); m.g.traverse(o => { if (o.isMesh) o.material = HV ??= HOLO(0xc6ff3d); }); m.g.rotation.y = Math.atan2(p.dx, p.dz); m.v = 1; return { o: m.g, m }; }
    if (p.k === 'onde') { const g = new T.Group(); for (let i = 0; i < 3; i++) { const a = new T.Mesh(new T.TorusGeometry(2.4 - i * .5, .07, 5, 20, 2.2).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + 1.1 + 1.57 - 1.57), new T.MeshBasicMaterial({ color: new T.Color(0xff5bd0).multiplyScalar(1.8 - i * .4) })); a.position.set(0, .8, -i * .8 - 1.6); a.rotation.y = 0; g.add(a); } return { o: g }; }
    const [g, c, s = 1] = TIRS[p.k] || ['bille', p.team ? 0xff2e4d : 0x23e5ff, 2.2], m = lum(G[g], c); m.scale.setScalar(s); return { o: m, c, tr: s > 1.4 || p.k === 'mini' };
  }
  zone(z) {
    const g = new T.Group(); let f = () => {}, col = z.team ? 0xff2e4d : 0x23e5ff; const D = (c, m, a, y = .11) => { const d = disque(c, m, a); d.position.y = y; d.scale.setScalar(z.r); g.add(d); return d; };
    if (z.k === 'alerte') { const d = D(0xff2e4d, 1, .8); f = k => { d.material.uniforms.k.value = k; }; } else if (z.k === 'immeuble') { const d = D(0xff9a2e, 1, .7), b = new T.Mesh(new T.BoxGeometry(5, 11, 5), IM ??= HOLO(0xff9a2e)); g.add(b); f = k => { d.material.uniforms.k.value = k; b.position.y = 5.5 + 30 * (1 - k ** 3); }; }
    else if (z.k === 'trou') { D(z.team ? 0xff2e4d : 0x8f7bff, 2, z.gros ? 1.2 : .95, .25); const n = new T.Mesh(new T.SphereGeometry(z.r * .13, 14, 10), new T.MeshBasicMaterial({ color: 0x020006 })); n.position.y = 1; g.add(n); f = () => { if (Math.random() < .8) { const a = Math.random() * 6.28, r = z.r * .9; this.gerbe(z.x + Math.sin(a) * r, .5, z.z + Math.cos(a) * r, 1, col === 0xff2e4d ? col : 0xb9a8ff, .5, .2, .4); const i = this.i; this.vel.set([-Math.sin(a) * r * 2.4, 1, -Math.cos(a) * r * 2.4], i * 3); } }; }
    else if (z.k === 'sauce') { D(0xff5a1e, 3, .9); f = () => { if (Math.random() < .3) this.gerbe(z.x + (Math.random() - .5) * 4, .2, z.z + (Math.random() - .5) * 4, 1, 0xffa03c, .6, .24, .7, 4); }; }
    else if (z.k === 'mur') { const m = new T.Mesh(new T.BoxGeometry(z.l * 2, 2.6, .7), new T.MeshToonMaterial({ color: 0xff9a2e, emissive: 0x4a2400 })), l = lum(new T.BoxGeometry(z.l * 2, .12, .76), 0xffe08a, 1.6); l.position.y = .8; m.add(l); m.rotation.y = Math.atan2(z.nx, z.nz); g.add(m); f = k => { m.position.y = k < .06 ? -1.3 + k / .06 * 2.6 : k > .94 ? 1.3 - (k - .94) / .06 * 2.8 : 1.3; }; }
    else if (z.k === 'double') { const m = modele({ k: 'heros', cls: 'vesper' }); m.g.traverse(o => { if (o.isMesh) o.material = HV ??= HOLO(0xc6ff3d); }); m.g.rotation.y = z.face; g.add(m.g); f = (k, dt) => m.maj(dt, {}); }
    else if (z.k === 'drop') { const d = D(0xff5bd0, 1, .55); f = k => { d.material.uniforms.k.value = k; if (Math.random() < .5) this.gerbe(z.x, .3, z.z, 3, 0xff5bd0, 5, .2, .6); }; } else if (z.k === 'morsures') D(0x2effb0, 2, .5); else if (z.k === 'signal') D(0x2effb0, 4, 1); else if (z.k === 'refrain') D(0xff5bd0, 4, .7);
    return { o: g, f };
  }
  maj(dt, s) {
    if (s) {
      const vu = new Set(); for (const p of s.P) { vu.add(p.id); let v = this.P.get(p.id); if (!v) { v = this.tir(p); v.y = p.y ?? (p.k === 'double' ? 0 : 1.1); this.P.set(p.id, v); this.g.add(v.o); } v.o.position.set(p.x, v.y += ((p.k === 'double' ? 0 : 1.1) - v.y) * Math.min(1, dt * 4), p.z); if (p.dx || p.dz) v.o.rotation.y = Math.atan2(p.dx, p.dz); v.m?.maj(dt, { court: 1, vit: 9 }); if (v.tr) this.gerbe(p.x, v.y, p.z, 1, v.c, .8, .24, .35); } for (const [i, v] of this.P) if (!vu.has(i)) { this.g.remove(v.o); this.P.delete(i); }
      vu.clear(); for (const z of s.Z) { vu.add(z.id); let v = this.Z.get(z.id); if (!v) { v = this.zone(z); this.Z.set(z.id, v); this.g.add(v.o); } v.o.position.set(z.x, 0, z.z); v.f(Math.min(1, (s.t - z.t0) / z.dur), dt); } for (const [i, v] of this.Z) if (!vu.has(i)) { this.g.remove(v.o); this.Z.delete(i); }
    }
    this.E = this.E.filter(e => { e.t += dt; const k = e.t / e.dur; if (k >= 1) { this.g.remove(e.o); e.o.material.dispose(); return false; } e.f(e.o, k); return true; });
    for (let i = 0; i < N; i++) { const o = i * 3; if (this.vie[i] <= 0) { this.col[o] = this.col[o + 1] = this.col[o + 2] = 0; continue; } this.vie[i] -= dt; const k = Math.max(0, this.vie[i] / this.dur[i]); this.vel[o + 1] -= 9 * dt; this.pos[o] += this.vel[o] * dt; this.pos[o + 1] = Math.max(.08, this.pos[o + 1] + this.vel[o + 1] * dt); this.pos[o + 2] += this.vel[o + 2] * dt; this.col[o] = this.c0[o] * k; this.col[o + 1] = this.c0[o + 1] * k; this.col[o + 2] = this.c0[o + 2] * k; } const a = this.pt.geometry.attributes; a.position.needsUpdate = a.color.needsUpdate = a.sz.needsUpdate = true;
  }
  vide() { this.sc.remove(this.g); }
}
let HV, IM; const C = new T.Color(); export const couleur = cls => HEROS[cls].col;
