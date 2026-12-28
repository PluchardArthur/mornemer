// Modèles 3D procéduraux : tout le monde de Mornemer est construit ici, sans fichier externe.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rngOf } from '../shared/world.js';
export const PAL = { bois: 0x7a4a32, boisC: 0xa06a45, boisS: 0x4a2d24, cuivre: 0xb9553a, cuivreC: 0xd9794f, sel: 0xf0e9dc, mousse: 0x5f7a4a, mousseC: 0x8a9e58, toile: 0xe2d2ae, fer: 0x4a5257, bronze: 0x9a7038, peau: 0xd9a07c, encre: 0x2a2a38, verre: 0xa9d6c8, danger: 0xf5d63a, corail: 0xd8705c, corailB: 0xe5a06a, corailV: 0x7f5a7c };
const C = new T.Color();
/** Accumulateur de primitives colorées, fusionnées en un seul maillage. */
export class Kit {
  constructor(m) { this.g = []; this.m = m; }
  add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    g = g.index ? g.toNonIndexed() : g.clone(); const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
    g.applyMatrix4(M); if (this.m) g.applyMatrix4(this.m); const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(c);
    g.computeBoundingBox(); const b = g.boundingBox, h = b.max.y - b.min.y || 1; // léger dégradé peint, du bas vers le haut
    for (let i = 0; i < n; i++) { const k = .74 + .34 * (g.attributes.position.getY(i) - b.min.y) / h; a[i * 3] = C.r * k; a[i * 3 + 1] = C.g * k; a[i * 3 + 2] = C.b * k; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); for (const k in g.attributes) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); this.g.push(g); return this;
  }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  rb(w, h, d, r, c, x, y, z, rx, ry, rz) { return this.add(new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, rx, ry, rz); }
  cyl(a, b, h, c, x, y, z, rx, ry, rz, n = 10, open) { return this.add(new T.CylinderGeometry(a, b, h, n, 1, open), c, x, y, z, rx, ry, rz); }
  sph(r, c, x, y, z, s, n = 12) { return this.add(new T.SphereGeometry(r, n, Math.ceil(n * .7)), c, x, y, z, 0, 0, 0, s); }
  tor(r, t, c, x, y, z, rx, ry, rz, arc = 6.2832) { return this.add(new T.TorusGeometry(r, t, 6, 18, arc), c, x, y, z, rx, ry, rz); }
  lat(p, c, x, y, z, rx, ry, rz, n = 14) { return this.add(new T.LatheGeometry(p.map(a => new T.Vector2(...a)), n), c, x, y, z, rx, ry, rz); }
  bar(ax, ay, az, bx, by, bz, r, c, n = 6) { const a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), l = a.distanceTo(b), g = new T.CylinderGeometry(r, r, l, n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())); return this.add(g, c, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); }
  chain(ax, ay, az, bx, by, bz, s, c = PAL.fer, sag = 0) { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay, bz - az) / (s * 1.5))), a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); for (let i = 0; i < n; i++) { const t = (i + .5) / n, g = new T.TorusGeometry(s * .62, s * .2, 4, 8); g.scale(.7, 1.35, 1); if (i % 2) g.rotateY(Math.PI / 2); g.applyQuaternion(q); this.add(g, c, ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * sag, az + (bz - az) * t); } return this; }
  geo() { return mergeGeometries(this.g); }
  mesh(mat) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; return m; }
}
export const MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .05 });
export const GLOW = c => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.7) });

// ---------- décor ----------
export const PROP = {
  maison(k, i) {
    const R = rngOf(i * 91 + 5), w = 5.2, d = 4.6, h = 3.2 + (i % 3) * 1.3, wall = [0xe6d7ba, 0xc9694a, 0xd9c08f, 0x8b9a68, 0xefe6d6][i % 5], roof = [0x8f3f2e, 0x4f6b4a, 0x9c4b34, 0x6d3a30][i % 4];
    k.rb(w + .5, .5, d + .5, .1, PAL.boisS, 0, .25, 0).rb(w, h, d, .18, wall, 0, h / 2 + .4, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(.3, h + .2, .3, PAL.bois, x * (w / 2 - .05), h / 2 + .45, z * (d / 2 - .05));
    k.box(w + .2, .24, .24, PAL.bois, 0, h * .62, d / 2 + .02).box(w + .3, .26, d + .3, PAL.bois, 0, h + .45, 0);
    // toit en coque de bateau retournée
    const s = new T.Shape(); s.moveTo(-w / 2 - .7, 0); s.quadraticCurveTo(-w / 2 - .2, 2.1, 0, 2.7); s.quadraticCurveTo(w / 2 + .2, 2.1, w / 2 + .7, 0); s.closePath();
    k.add(new T.ExtrudeGeometry(s, { depth: d + 1.2, bevelEnabled: false, curveSegments: 7 }), roof, 0, h + .5, -d / 2 - .6);
    for (let z = 0; z < 5; z++) k.add(new T.TorusGeometry(2.72, .09, 4, 12, Math.PI), PAL.boisS, 0, h + .5, -d / 2 - .4 + z * (d + .8) / 4, 0, 0, 0, [1.13, 1, 1]);
    k.rb(1.3, 2.1, .2, .1, PAL.boisS, -.9, 1.5, d / 2 + .05).tor(.62, .1, PAL.cuivre, -.9, 2.55, d / 2 + .1, 0, 0, 0, Math.PI);
    k.cyl(.52, .52, .16, PAL.cuivre, 1.25, 1.95, d / 2 + .04, Math.PI / 2, 0, 0, 16); if (h > 4) k.cyl(.5, .5, .16, PAL.cuivre, 0, h - .3, d / 2 + .04, Math.PI / 2, 0, 0, 16);
    k.cyl(.28, .34, 2.2, PAL.fer, w / 2 - 1, h + 2.6, -d / 4).cyl(.45, .3, .3, PAL.cuivre, w / 2 - 1, h + 3.8, -d / 4); if (R() < .6) k.rb(1.9, .16, 1.1, .05, PAL.toile, 1.25, 3, d / 2 + .5, .35);
    return [[1.25, 1.95, d / 2 + .13, .4], ...(h > 4 ? [[0, h - .3, d / 2 + .13, .38]] : [])];
  },
  grandtreuil(k) {
    k.cyl(5, 5.4, .9, 0x8c8577, 0, .45, 0, 0, 0, 0, 24).cyl(4.2, 4.6, .7, 0xa39b8a, 0, 1.1, 0, 0, 0, 0, 24);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785, x = Math.cos(a), z = Math.sin(a); k.bar(x * 3.8, 1, z * 3.8, x * 1.3, 17, z * 1.3, .42, PAL.bois, 8); k.bar(x * 3, 6, z * 3, -z * 3, 9.5, x * 3, .17, PAL.boisC); }
    k.cyl(2, 2, .7, PAL.cuivre, 0, 17.2, 0, 0, 0, 0, 16).cyl(1.5, 1.5, 4.4, PAL.boisC, 0, 4.4, 0, 0, 0, Math.PI / 2, 14);
    for (const x of [-2.3, 2.3]) k.cyl(2.2, 2.2, .35, PAL.cuivre, x, 4.4, 0, 0, 0, Math.PI / 2, 18).tor(2.2, .2, PAL.bronze, x, 4.4, 0, 0, Math.PI / 2, 0);
    for (let i = 0; i < 6; i++) k.tor(1.6, .14, PAL.fer, -1.5 + i * .6, 4.4, 0, 0, Math.PI / 2, 0);
    k.chain(0, 5.8, 0, 0, 17, 0, .45); return [];
  },
  mat(k) { k.cyl(.3, .42, 13, PAL.bois, 0, 6.5, 0).cyl(.55, .55, .5, PAL.cuivre, 0, 9.5, 0).bar(-1.8, 11, 0, 1.8, 11, 0, .13, PAL.boisC).bar(0, 7.8, 0, 0, 7.8, 1.5, .08, PAL.fer).rb(.5, .7, .5, .1, PAL.fer, 0, 7.2, 1.5); return [[0, 7.2, 1.78, .22], [0, 7.2, 1.22, .22]]; },
  etal(k, i) { const c = [PAL.cuivre, PAL.mousse, 0xd8a04a, 0x4f7f80][i % 4]; k.rb(3, .9, 1.3, .08, PAL.boisC, 0, .45, 0); for (const x of [-1.5, 1.5]) for (const z of [-.8, .9]) k.cyl(.08, .09, 2.8, PAL.boisS, x, 1.4, z); for (let j = 0; j < 6; j++) k.box(.56, .07, 2.4, j % 2 ? PAL.sel : c, -1.4 + j * .56, 2.86 + (j % 2) * .01, .05, .16); for (let j = 0; j < 7; j++) k.sph(.17 + (j % 3) * .05, [0xd8a04a, 0xb9553a, 0x8a9e58, 0xa9c6b8][(i + j) % 4], -1.2 + j * .4, 1.02, (j % 2 - .5) * .5, 1, 8); return []; },
  caisses(k) { k.rb(1.5, 1.5, 1.5, .07, PAL.boisC, -.5, .75, 0, 0, .2).rb(1.2, 1.2, 1.2, .07, PAL.bois, .9, .6, .5, 0, .6).rb(1, 1, 1, .07, 0xb58755, -.4, 2, .1, 0, .5).cyl(.5, .5, 1.3, PAL.bois, .7, .65, -.9).tor(.5, .05, PAL.fer, .7, .3, -.9, 1.57).tor(.5, .05, PAL.fer, .7, 1, -.9, 1.57); return []; },
  forge(k) { k.cyl(2.3, 2.5, .5, 0x77736a, 0, .25, 0).rb(2.2, 1.6, 1.8, .15, 0x8d8576, -.6, 1.2, -.5).cyl(.45, .8, 4, 0x6c675e, -.8, 3.6, -.7).rb(1.1, .4, .5, .08, PAL.fer, 1.1, 1.15, .7).cyl(.25, .35, .7, PAL.fer, 1.1, .75, .7).cyl(.45, .45, .7, PAL.bois, .2, .85, 1.7); return [[-.5, 1.25, .45, .5]]; },
  grue(k) { k.cyl(1.4, 1.6, .5, PAL.boisS, 0, .25, 0).bar(0, 0, 0, 0, 7, 0, .32, PAL.bois).bar(0, 6.2, 0, 0, 8.6, -4.6, .2, PAL.boisC).bar(0, 3.6, 0, 0, 7.4, -2.4, .13, PAL.bois).cyl(.6, .6, .8, PAL.cuivre, 0, 1.6, .5, 0, 0, 1.57).chain(0, 8.5, -4.5, 0, -3, -4.5, .22).rb(1.2, 1.2, 1.2, .08, PAL.boisC, 0, -3.6, -4.5); return []; },
  epave(k) { for (let i = 0; i < 7; i++) k.add(new T.TorusGeometry(2.1 - Math.abs(i - 3) * .25, .15, 5, 12, Math.PI), PAL.boisS, 0, 2 - Math.abs(i - 3) * .15, -3 + i, 0, 0, Math.PI, [1, 1, 1]); k.box(.35, .35, 6.6, PAL.bois, 0, .15, 0).bar(0, 0, -.5, 1.2, 4.6, -1, .16, PAL.bois); for (let i = 0; i < 4; i++) k.box(.1, .5, 5.4, PAL.bois, 1.7 - i * .24, 1.6 - i * .4, 0, 0, 0, .5); return []; },
  serre(k) { k.cyl(3.4, 3.6, .8, PAL.sel, 0, .4, 0, 0, 0, 0, 16); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.add(new T.TorusGeometry(3.2, .11, 5, 10, Math.PI / 2), PAL.cuivre, 0, .8, 0, 0, a, 0); } k.tor(3.2, .13, PAL.cuivre, 0, .85, 0, 1.57).tor(2.35, .09, PAL.cuivre, 0, 2.95, 0, 1.57).cyl(.3, .5, .9, PAL.cuivre, 0, 4.2, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .4 + i * .24; k.add(new T.ConeGeometry(.35, 1.5 + (i % 3) * .5, 5), i % 2 ? PAL.mousse : PAL.mousseC, Math.cos(a) * q, 1.4, Math.sin(a) * q, (i % 3 - 1) * .2, a); } return []; },
  bassin(k) { k.tor(2.5, .32, PAL.sel, 0, .16, 0, 1.57).cyl(2.4, 2.4, .1, 0xe9b8a6, 0, .14, 0, 0, 0, 0, 20); for (let i = 0; i < 5; i++) k.add(new T.OctahedronGeometry(.3 + (i % 3) * .12), PAL.sel, Math.cos(i * 1.3) * 1.5, .3, Math.sin(i * 1.3) * 1.5, i, i); return []; },
  sel(k, i) { for (let j = 0; j < 5; j++) { const a = j * 1.26 + i, h = 1.2 + ((i + j) % 3) * .8; k.add(new T.CylinderGeometry(0, .42, h, 5), j % 3 ? PAL.sel : 0xe7c9bb, Math.cos(a) * .5, h / 2 - .1, Math.sin(a) * .5, Math.sin(a) * .35, a, -Math.cos(a) * .35); } return []; },
  corail(k, i) {
    const R = rngOf(i * 31 + 7), c = [PAL.corail, PAL.corailB, PAL.corailV, 0xc9566a][i % 4];
    const br = (x, y, z, dx, dy, dz, l, r, n) => { const X = x + dx * l, Y = y + dy * l, Z = z + dz * l; k.add(new T.CylinderGeometry(r * .68, r, 1, 7), c, 0, 0, 0); k.g.pop(); const a = new T.Vector3(x, y, z), b = new T.Vector3(X, Y, Z), g = new T.CylinderGeometry(r * .66, r, a.distanceTo(b) * 1.06, 7); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())); k.add(g, c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2); if (!n) { k.sph(r * .95, 0xf6d8b8, X, Y, Z, 1, 7); return; } const m = n > 2 ? 3 : 2; for (let j = 0; j < m; j++) { const t = R() * 6.28 + j * 6.28 / m, s = .55 + R() * .3; const v = new T.Vector3(dx + Math.cos(t) * s, dy + .15, dz + Math.sin(t) * s).normalize(); br(X, Y, Z, v.x, v.y, v.z, l * .74, r * .66, n - 1); } };
    br(0, -.3, 0, 0, 1, 0, 2.6, .75, 4); return [];
  },
  eventail(k, i) { const c = [0xb1587a, 0xe08f5c, 0x8a6a9c][i % 3]; for (let j = 0; j < 3; j++) { const s = new T.Shape(); s.moveTo(0, 0); for (let a = 0; a <= 12; a++) { const t = .35 + a / 12 * 2.44, q = 2.2 + Math.sin(a * 2.1) * .25; s.lineTo(Math.cos(t) * q, Math.sin(t) * q + .3); } s.closePath(); k.add(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }), c, 0, 0, j * .3 - .3, 0, j * .5 - .5, 0, 1 - j * .15); } return []; },
  rocher(k, i) { k.add(new T.DodecahedronGeometry(1.3, 0), 0x7f8272, 0, .5, 0, i, i * 2, 0, [1.2, .9, 1]).add(new T.DodecahedronGeometry(.8, 0), 0x8f8f78, 1, .3, .5, i * 2, i).sph(.9, PAL.mousse, -.1, 1.15, 0, [1.1, .35, 1], 8); return []; },
  air(k) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.add(new T.TorusGeometry(4.2, .13, 5, 12, Math.PI / 2), PAL.bronze, 0, .1, 0, 0, a, 0); } k.tor(4.2, .2, PAL.bronze, 0, .15, 0, 1.57).cyl(.5, .8, .8, PAL.bronze, 0, 4.4, 0); return [[0, 3.7, 0, .28]]; },
  pilier(k, i) { const h = 7 + (i * 37 % 5) * 1.6; k.rb(2.8, .9, 2.8, .1, 0x8a8a76, 0, .45, 0).cyl(.95, 1.15, h, 0x9d9a83, 0, h / 2 + .8, 0, 0, 0, 0, 12).tor(1.1, .18, PAL.bronze, 0, 1.6, 0, 1.57).tor(1.02, .18, PAL.bronze, 0, h - .3, 0, 1.57); if (i % 3) k.rb(2.6, .7, 2.6, .1, 0x8a8a76, 0, h + 1.1, 0); k.sph(.8, PAL.mousse, .3, h * .5, .7, [.7, 1.8, .4], 8); return []; },
  clochebrisee(k) { bell(k, 1.5, .9, .5, 0, .55, .2); return []; },
};
function bell(k, s, x, y, z, rx = 0, rz = 0, c = PAL.bronze) { k.lat([[0, 1.55], [.35, 1.5], [.55, 1.25], [.62, .7], [.78, .25], [1.05, 0], [.95, .02], [.7, .3], [.5, .8], [0, 1.2]].map(([a, b]) => [a * s, b * s]), c, x, y, z, rx, 0, rz, 18).tor(1.02 * s, .07 * s, PAL.cuivre, x, y + .05, z, Math.PI / 2 + rx, 0, rz).sph(.2 * s, PAL.fer, x, y + .05, z, 1, 8); }
export function objModel(k, t) {
  if (t === 'treuil') k.rb(1.6, .4, 1.6, .06, PAL.boisS, 0, .2, 0).cyl(.55, .55, 1.4, PAL.boisC, 0, 1.2, 0, 0, 0, 1.57).cyl(.9, .9, .15, PAL.cuivre, .75, 1.2, 0, 0, 0, 1.57).cyl(.9, .9, .15, PAL.cuivre, -.75, 1.2, 0, 0, 0, 1.57).bar(.85, 1.2, 0, .85, 2.2, .4, .07, PAL.fer).chain(0, 1.7, 0, 0, 7, -1, .25);
  if (t === 'registre') k.cyl(.35, .5, 1.1, PAL.bois, 0, .55, 0).rb(1.1, .15, .8, .04, PAL.cuivre, 0, 1.2, 0, .35).rb(1, .12, .7, .03, PAL.sel, 0, 1.32, .02, .35);
  if (t === 'cloche') { k.bar(-1.4, 0, 0, -1, 3.6, 0, .18, PAL.bois).bar(1.4, 0, 0, 1, 3.6, 0, .18, PAL.bois).bar(-1.3, 3.5, 0, 1.3, 3.5, 0, .2, PAL.boisC); bell(k, .85, 0, 1.9, 0); }
  if (t === 'borne') k.cyl(.45, .6, 1.5, 0x9d9a83, 0, .75, 0, 0, 0, 0, 6).cyl(.6, .6, .12, PAL.bronze, 0, 1.55, 0, 0, 0, 0, 16).add(new T.ConeGeometry(.12, .8, 4), PAL.cuivre, 0, 1.68, 0, 1.57);
  if (t === 'grande') { for (const x of [-3.4, 3.4]) k.bar(x, 0, 0, x * .7, 9, 0, .45, PAL.bronze, 8); k.bar(-3, 8.8, 0, 3, 8.8, 0, .4, PAL.bronze, 8); bell(k, 2.8, 0, 3.6, 0); }
}
// ---------- personnages ----------
const pivot = (x, y, z, m, parent) => { const g = new T.Group(); g.position.set(x, y, z); g.add(m); parent.add(g); return g; };
const TIER = [[0x6b4a38, 0xc8b48c], [0x4f5f57, 0xb9553a], [0x2f4a4f, 0xd9a441], [0x3a2a3a, 0xf0e2c0]];
export function hero(cls, lvl = 1, o = {}) {
  const [c1, c2] = TIER[lvl >= 15 ? 3 : lvl >= 10 ? 2 : lvl >= 5 ? 1 : 0], cc = o.col ?? { briselame: 0xb8553a, harponnier: 0x4f7a63, poudrier: 0xc98a2b, chantemaree: 0x3f8f96, cartomage: 0x7a5a86, contrebandier: 0x55606b }[cls], big = cls === 'briselame' ? 1.2 : 1, skin = o.skin ?? PAL.peau;
  const g = new T.Group(), body = new T.Group(); body.position.y = 1; g.add(body); const K = () => new Kit();
  let k = K(); const robe = cls === 'chantemaree' || cls === 'cartomage';
  k.lat([[0, 0], [.34 * big, 0], [.3 * big, .18], [.36 * big, .5], [.38 * big, .72], [.2, .88], [0, .9]], cc, 0, 0, 0, 0, 0, 0, 12).tor(.33 * big, .06, c1, 0, .1, 0, 1.57).rb(.16, .16, .08, .03, c2, 0, .1, .34 * big);
  k.lat(robe ? [[.3, .1], [.42, -.4], [.55, -.82], [.5, -.82], [.3, 0]] : [[.33 * big, .1], [.44 * big, -.32], [.4 * big, -.32], [.3, .05]], robe ? cc : c1, 0, 0, 0, 0, 0, 0, 12);
  k.box(.09, .95, .05, c2, 0, .42, .33 * big, -.05, 0, .62);
  if (cls === 'briselame') for (const s of [-1, 1]) k.sph(.27, PAL.cuivreC, s * .47, .75, 0, [1, .8, 1.1], 10).tor(.24, .04, c2, s * .5, .68, 0, 1.57);
  if (cls === 'harponnier') k.tor(.4, .11, c2, 0, .78, 0, 1.45).tor(.3, .07, PAL.toile, -.28, .15, -.2, .3, .5); if (cls === 'poudrier') { for (let i = 0; i < 4; i++) k.cyl(.06, .06, .2, PAL.cuivre, -.2 + i * .13, .42 + i * .1, .36); k.cyl(.17, .17, .5, PAL.bois, 0, .4, -.4, 0, 0, 1.57); }
  if (cls === 'cartomage') { k.cyl(.08, .08, .7, PAL.sel, -.12, .5, -.38, 0, 0, .4).cyl(.08, .08, .7, 0xe2c79a, .1, .5, -.4, 0, 0, -.3); } if (cls === 'contrebandier') k.tor(.27, .12, PAL.cuivre, 0, .84, 0, 1.57); if (cls === 'chantemaree') k.tor(.34, .08, PAL.sel, 0, .78, .02, 1.4);
  body.add(k.mesh(MAT));
  k = K(); k.sph(.27, skin, 0, .2, 0, [.92, 1.05, .95], 14).sph(.05, PAL.encre, -.1, .22, .235, 1, 6).sph(.05, PAL.encre, .1, .22, .235, 1, 6).sph(.05, skin, 0, .15, .27, 1, 6); const hair = o.hair ?? { briselame: 0x3a2620, harponnier: 0xb5592f, poudrier: 0x5a4a3c, chantemaree: 0xe8dcc4, cartomage: 0x241f30, contrebandier: 0x2a2420 }[cls];
  k.sph(.29, hair, 0, .27, -.05, [1, .95, .95], 12);
  const hat = o.hat ?? cls;
  if (hat === 'briselame') k.lat([[.36, .2], [.33, .42], [.18, .58], [0, .62]], PAL.cuivreC, 0, 0, 0).box(.06, .3, .5, c2, 0, .58, -.03).box(.07, .24, .05, PAL.cuivreC, 0, .2, .32);
  if (hat === 'harponnier') k.lat([[.34, .28], [.31, .4], [.16, .52], [0, .54]], c1, 0, 0, 0).tor(.31, .06, c2, 0, .32, 0, 1.57).sph(.16, hair, 0, -.02, .16, [1.1, 1, .7], 8);
  if (hat === 'poudrier') { k.cyl(.55, .5, .05, c1, 0, .36, 0, .06).cyl(.24, .3, .3, c1, 0, .5, 0).tor(.29, .04, c2, 0, .4, 0, 1.57); for (const x of [-.12, .12]) k.cyl(.1, .1, .08, PAL.bronze, x, .24, .26, 1.57); }
  if (hat === 'chantemaree') { k.sph(.2, hair, 0, .28, -.28, [1, 1.3, .8], 8); for (const x of [-1, 1]) k.add(new T.ConeGeometry(.1, .4, 6), PAL.sel, x * .24, .5, -.02, 0, 0, -x * .5); }
  if (hat === 'cartomage') k.cyl(.5, .5, .04, c1, 0, .38, 0).lat([[.28, 0], [.2, .4], [.08, .7], [0, .72]], c1, 0, .38, 0, -.15).tor(.28, .05, c2, 0, .42, 0, 1.57);
  if (hat === 'contrebandier') k.lat([[.37, -.1], [.36, .3], [.2, .52], [0, .6]], cc, 0, 0, -.05).rb(.4, .18, .1, .04, c1, 0, .08, .24);
  const head = pivot(0, .95, 0, k.mesh(MAT), body);
  const arm = s => { k = K(); k.cyl(.11 * big, .1, .42, cc, 0, -.2, 0).sph(.13 * big, cc, 0, 0, 0, 1, 8).cyl(.1, .09, .34, c1, 0, -.5, 0).sph(.11, skin, 0, -.7, 0, 1, 8); return pivot(s * .42 * big, .7, 0, k.mesh(MAT), body); }, L = arm(-1), Rr = arm(1);
  const leg = s => { k = K(); k.cyl(.14 * big, .12, .5, robe ? cc : 0x5a5348, 0, -.25, 0).cyl(.13, .14, .42, c1, 0, -.68, 0).rb(.24, .16, .4, .06, PAL.boisS, 0, -.92, .06); return pivot(s * .18 * big, 0, 0, k.mesh(MAT), body); }, LL = leg(-1), LR = leg(1);
  k = K(); let off = null; const w = o.wep ?? cls;
  if (w === 'briselame') { k.cyl(.05, .05, 1.3, PAL.boisS, 0, .25, 0).rb(.42, .42, .6, .08, PAL.fer, 0, .95, 0).box(.46, .12, .64, c2, 0, .95, 0); off = K().cyl(.68, .68, .12, PAL.boisC, 0, 0, 0, Math.PI / 2, 0, 0, 20).tor(.68, .09, PAL.cuivre, 0, 0, .02).cyl(.26, .32, .16, PAL.bronze, 0, 0, .1, Math.PI / 2, 0, 0, 12); for (let i = 0; i < 8; i++) off.sph(.06, c2, Math.cos(i * .785) * .5, Math.sin(i * .785) * .5, .08, 1, 6); }
  if (w === 'harponnier') k.cyl(.045, .05, 2.6, PAL.bois, 0, .3, 0).add(new T.ConeGeometry(.13, .55, 4), PAL.sel, 0, 1.85, 0).box(.4, .06, .06, PAL.fer, 0, 1.55, 0).add(new T.ConeGeometry(.06, .25, 4), PAL.fer, .2, 1.45, 0, 0, 0, 3.1).tor(.1, .03, c2, 0, -.6, 0, 1.57);
  if (w === 'poudrier') k.cyl(.05, .06, 1.4, PAL.fer, 0, .55, 0).rb(.13, .75, .16, .04, PAL.bois, 0, -.05, 0).tor(.09, .03, c2, 0, .4, 0, 1.57).cyl(.1, .06, .15, PAL.cuivre, 0, 1.28, 0);
  if (w === 'chantemaree') k.cyl(.045, .045, 1.9, PAL.boisC, 0, .2, 0).add(new T.TorusGeometry(.26, .1, 6, 14, 5), PAL.sel, 0, 1.35, 0).add(new T.ConeGeometry(.2, .45, 8), 0xe7b9a4, .3, 1.35, 0, 0, 0, -1.2);
  if (w === 'cartomage') k.cyl(.035, .02, 1.1, PAL.bronze, -.12, .4, 0, 0, 0, .13).cyl(.035, .02, 1.1, PAL.bronze, .12, .4, 0, 0, 0, -.13).sph(.1, c2, 0, .95, 0, 1, 8).tor(.2, .03, c2, 0, .55, 0);
  if (w === 'contrebandier') { const d = q => q.cyl(.04, .04, .22, PAL.boisS, 0, 0, 0).box(.2, .04, .07, c2, 0, .12, 0).add(new T.ConeGeometry(.07, .62, 4), PAL.sel, 0, .45, 0); d(k); off = d(K()); }
  let wp = null; if (k.g.length) { wp = pivot(0, -.7, 0, k.mesh(MAT), Rr); wp.rotation.x = 1.45; } let sh = null; if (off) { sh = pivot(0, cls === 'briselame' ? -.55 : -.7, cls === 'briselame' ? .2 : 0, off.mesh(MAT), L); if (cls !== 'briselame') sh.rotation.x = 1.45; }
  // cape
  const cg = new T.PlaneGeometry(.75 * big, 1.25, 4, 5); cg.translate(0, -.62, 0); const cape = new T.Mesh(cg, new T.MeshStandardMaterial({ color: c1, side: 2, roughness: .9 })); cape.castShadow = true; cape.position.set(0, .82, -.3); if (cls !== 'poudrier' && !o.nocape) body.add(cape);
  const st = { w: 0, act: 0, kind: '', dead: 0 };
  return { g, body, head, L, R: Rr, st, play(kind) { st.act = 1; st.kind = kind; }, tick(dt, v, t) {
    st.w += v * dt * 1.55; const m = Math.min(1, v / 5), s = Math.sin(st.w) * m; LL.rotation.x = s * .85; LR.rotation.x = -s * .85; body.position.y = 1 + Math.abs(Math.cos(st.w)) * .07 * m + Math.sin(t * 2) * .012; body.rotation.x = m * .12; head.rotation.x = -m * .08; cape.rotation.x = .12 + m * .55 + Math.sin(t * 5) * .05 * (m + .3);
    let la = -s * .7, ra = s * .55 - .25, rz = 0, ry = 0; if (cls === 'briselame') la = -.5; if (st.act > 0) {
      st.act = Math.max(0, st.act - dt * (st.kind === 'ult' ? 1.5 : 3.2)); const q = 1 - st.act, sw = Math.sin(Math.min(1, q * 1.4) * Math.PI);
      if (st.kind === 'dodge') body.rotation.x = q * Math.PI * 2 * (q < 1 ? 1 : 0); else if (st.kind === 'ult') { ra = -2.9 * sw; la = -2.7 * sw; body.position.y += sw * .45; } else if (cls === 'poudrier' || robe) { ra = -1.45 * Math.min(1, st.act * 3); la = robe && st.kind === 'sk' ? -1.4 * sw : -1.1 * Math.min(1, st.act * 3); } else { ra = -2.5 * (1 - q) - .2; ry = (q - .5) * 1.4; if (cls === 'contrebandier') la = -1.8 * q; } }
    L.rotation.x += (la - L.rotation.x) * Math.min(1, dt * 22); Rr.rotation.x += (ra - Rr.rotation.x) * Math.min(1, dt * 22); body.rotation.y += (ry - body.rotation.y) * Math.min(1, dt * 18);
    if (st.dead) { body.rotation.x = -1.5; body.position.y = .3; } } };
}
export const NPCM = { odalie: ['harponnier', { col: 0xa9472f, hat: '', wep: '', hair: 0x9b9184, skin: 0x8a5a40 }], basile: ['cartomage', { col: 0xc9973f, wep: '', hat: 'poudrier', hair: 0x4a3326 }], fernoue: ['briselame', { col: 0x5a4a40, hat: '', wep: 'briselame', hair: 0x201a18, skin: 0xc98c68, nocape: 1 }], pepin: ['cartomage', { col: 0x6f8a55, wep: '', hair: 0xf0ebe0 }], amure: ['chantemaree', { col: 0xe9e2d2, hat: 'contrebandier', wep: '', skin: 0xb07a58 }] };

export function foe(type) {
  const g = new T.Group(), P = {}, K = () => new Kit(), glow = []; let k = K(); const lamp = (r, c, x, y, z, p = g) => { const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), GLOW(c)); m.position.set(x, y, z); p.add(m); glow.push(m); return m; };
  let tick = () => {};
  if (type === 'crabe') {
    k.sph(.95, 0xa8492f, 0, .85, 0, [1.25, .62, 1], 14).sph(.8, 0xc96b45, 0, 1.05, -.05, [1.15, .5, .9], 12); for (let i = 0; i < 6; i++) k.sph(.13, PAL.sel, Math.cos(i * 1.05) * .7, 1.3, Math.sin(i * 1.05) * .5 - .1, 1, 6); k.bar(0, 1.2, .3, 0, 2, .75, .05, PAL.boisS).bar(0, 2, .75, 0, 1.85, 1.15, .05, PAL.boisS); g.add(k.mesh(MAT)); lamp(.24, 0xffd98a, 0, 1.7, 1.2);
    P.l = []; for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, z = (i % 3 - 1) * .55; k = K().bar(0, 0, 0, s * .75, .25, 0, .1, 0x8f3b28).bar(s * .75, .25, 0, s * 1.15, -.75, 0, .08, 0x6f2d20); P.l.push(pivot(s * .85, .8, z, k.mesh(MAT), g)); }
    P.c = [-1, 1].map(s => { k = K().bar(0, 0, 0, s * .4, .1, .6, .13, 0x8f3b28).sph(.4, 0xc05a3a, s * .45, .15, 1, [.8, .7, 1.2], 10).add(new T.ConeGeometry(.17, .6, 5), 0xe5a06a, s * .33, .2, 1.55, 1.57).add(new T.ConeGeometry(.13, .5, 5), 0xe5a06a, s * .6, .1, 1.5, 1.57); return pivot(s * .8, .8, .5, k.mesh(MAT), g); });
    tick = (t, v, w) => { P.l.forEach((l, i) => l.rotation.z = Math.sin(t * 14 + i * 2) * .3 * Math.min(1, v)); P.c.forEach((c, i) => { c.rotation.x = -w * 1.1 + Math.sin(t * 2 + i) * .08; }); };
  } else if (type === 'pilleur' || type === 'jardinier') {
    const J = type === 'jardinier', h = hero(J ? 'chantemaree' : 'contrebandier', 1, J ? { col: 0x4f6b52, hat: '', wep: '', hair: 0x6f8a55, skin: 0x8fa58a } : { col: 0x7d6a4a, hat: 'harponnier', wep: 'contrebandier', hair: 0x3a2f28, skin: 0xa8a07c, nocape: 1 }); g.add(h.g); P.h = h; if (J) { h.g.scale.setScalar(1.45); k = K(); for (let i = 0; i < 7; i++) k.bar(0, .2, -.1, Math.cos(i * .9) * .7, .7 + (i % 3) * .25, Math.sin(i * .9) * .4 - .2, .07, i % 2 ? PAL.corail : PAL.corailB); h.head.add(k.mesh(MAT)); k = K().cyl(.05, .05, 2, PAL.boisS, 0, .3, 0).box(.8, .08, .08, PAL.fer, 0, 1.3, 0); for (let i = 0; i < 5; i++) k.add(new T.ConeGeometry(.04, .35, 4), PAL.fer, -.36 + i * .18, 1.45, 0); const r = pivot(0, -.7, 0, k.mesh(MAT), h.R); r.rotation.x = 1.4; lamp(.07, 0xf5e07a, -.1, .22, .25, h.head); lamp(.07, 0xf5e07a, .1, .22, .25, h.head); }
    tick = (t, v, w, dt) => { h.tick(dt, v, t); if (w) h.R.rotation.x = -2.5 * w; };
  } else if (type === 'anguille') {
    P.s = []; for (let i = 0; i < 9; i++) { k = K(); const r = .42 - i * .034; if (i) k.tor(r, .13, i % 2 ? PAL.fer : 0x5f7f86, 0, 0, 0).sph(r * .8, 0x3f6a72, 0, 0, 0, 1, 8); else k.sph(.55, 0x4a7780, 0, 0, .1, [.85, .8, 1.3], 12).add(new T.ConeGeometry(.12, .6, 4), 0xd8c27a, 0, .5, -.2, -.6).sph(.5, 0x9fc1b4, 0, -.15, .15, [.75, .5, 1.2], 10); const m = k.mesh(MAT); g.add(m); P.s.push(m); } lamp(.09, 0xaaf0ff, -.3, .16, .5, P.s[0]); lamp(.09, 0xaaf0ff, .3, .16, .5, P.s[0]);
    tick = (t, v, w) => P.s.forEach((m, i) => { m.position.set(Math.sin(t * 3 - i * .7) * .1 * i, 1.55 + Math.sin(t * 2.2 - i * .6) * .22 - i * .06 + w * (i ? 0 : .5), -i * .52); m.rotation.y = Math.cos(t * 3 - i * .7) * .3; });
  } else if (type === 'corail') { PROP.corail(k, 1); const m = k.mesh(MAT); m.scale.setScalar(.38); g.add(m); lamp(.22, 0x9df58a, 0, 1.4, 0); tick = t => glow[0].scale.setScalar(1 + Math.sin(t * 5) * .3); }
  else if (type === 'automate' || type === 'carillonneur') {
    const B = type === 'carillonneur'; const s = B ? 1.9 : 1.15; const b = new T.Group(); b.scale.setScalar(s); g.add(b); bell(k, .95, 0, .75, 0, 0, 0, B ? 0x6f6a4a : PAL.bronze); k.tor(.72, .06, PAL.cuivreC, 0, 1.45, 0, 1.57).cyl(.12, .12, .3, PAL.fer, 0, 2.3, 0); P.b = pivot(0, 0, 0, k.mesh(MAT), b);
    k = K(); if (B) { k.sph(.3, 0xd8d2bc, 0, .15, 0, [.9, 1.1, 1], 12).lat([[.34, .22], [.4, .5], [.3, .52], [.28, .25]], PAL.bronze, 0, 0, 0); for (let i = 0; i < 7; i++) k.add(new T.ConeGeometry(.06, .5, 4), PAL.cuivreC, Math.cos(i * .9) * .34, .7, Math.sin(i * .9) * .34); } else k.rb(.6, .5, .5, .1, PAL.cuivre, 0, .2, 0).tor(.18, .05, PAL.fer, 0, .2, .26); P.h = pivot(0, 2.4, 0, k.mesh(MAT), b); lamp(B ? .07 : .13, B ? 0x8af0d8 : 0xffb45a, B ? -.11 : 0, .2, .27, P.h); if (B) lamp(.07, 0x8af0d8, .11, .2, .27, P.h);
    P.a = [-1, 1].map(q => { k = K().sph(.24, PAL.cuivre, 0, 0, 0, 1, 8).bar(0, 0, 0, q * .2, -.8, 0, .12, PAL.fer).sph(.17, PAL.bronze, q * .2, -.8, 0, 1, 8).bar(q * .2, -.8, 0, q * .15, -1.35, .25, .1, PAL.fer); if (q > 0) k.bar(q * .15, -1.35, -.4, q * .15, -1.35, 1.4, .06, PAL.boisS).sph(.34, PAL.fer, q * .15, -1.35, 1.5, [1, 1, 1.2], 10); else k.sph(.2, PAL.bronze, q * .15, -1.4, .28, 1, 8); return pivot(q * .85, 1.95, 0, k.mesh(MAT), b); });
    P.g = [-1, 1].map(q => { k = K().bar(0, 0, 0, 0, -.7, 0, .13, PAL.fer).rb(.36, .2, .55, .06, PAL.bronze, 0, -.75, .08); return pivot(q * .35, .85, 0, k.mesh(MAT), b); });
    let ph = 0; tick = (t, v, w, dt) => { ph += v * dt * 1.4; P.g.forEach((l, i) => l.rotation.x = Math.sin(ph + i * Math.PI) * .6 * Math.min(1, v / 2)); P.b.rotation.z = Math.sin(t * (w ? 9 : 2)) * (w ? .12 : .04); P.a[1].rotation.x = -2.6 * w; P.a[0].rotation.x = -.4 * w; P.h.rotation.y = Math.sin(t * .8) * .25; };
  } else if (type === 'mere') {
    k.sph(1.5, 0x7a4a52, 0, 2.2, 0, [1.1, 1.15, 1], 16).sph(1.1, 0x9a5f5a, 0, 3.1, .3, [1.1, .9, 1], 14); for (let i = 0; i < 5; i++) k.tor(1.55 - Math.abs(i - 2) * .12, .13, PAL.toile, 0, 1.3 + i * .45, 0, 1.57 + Math.sin(i * 2) * .25, Math.cos(i) * .2); for (let i = 0; i < 9; i++) k.sph(.18, 0xd8b48a, Math.cos(i * .7) * 1.3, 3.4 + Math.sin(i * 2) * .3, Math.sin(i * .7) * 1, 1, 7); k.lat([[.9, 0], [1.05, .35], [.5, .8], [0, .95]], PAL.boisS, 0, 3.75, .1); g.add(k.mesh(MAT)); for (const x of [-.45, 0, .45]) lamp(.15, 0xf5d63a, x, 3.15 + (x ? 0 : .3), 1.32);
    P.t = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, seg = []; let par = g, y = 1.1, x = Math.cos(a) * 1.1, z = Math.sin(a) * 1.1; for (let j = 0; j < 5; j++) { const r = .36 - j * .06; k = K().cyl(r * .8, r, .95, j % 2 ? 0x8a5358 : 0x7a4a52, 0, .45, 0).sph(r, 0xc98a78, 0, 0, 0, 1, 7); if (i % 2 === 0 && j === 3) k.tor(.28, .1, PAL.toile, 0, .3, 0, 1.57); const p = pivot(x, y, z, k.mesh(MAT), par); if (!j) p.rotation.set(0, -a, -2); seg.push(p); par = p; x = 0; y = .9; z = 0; } P.t.push(seg); }
    tick = (t, v, w) => P.t.forEach((s, i) => { s[0].rotation.z = -1.95 + (i < 3 ? w * 1.7 : 0) + Math.sin(t * 2 + i) * .12; for (let j = 1; j < 5; j++) s[j].rotation.z = .22 + Math.sin(t * 2.4 - j * .8 + i) * .22; });
  }
  g.traverse(o => { if (o.isMesh && o.material !== MAT) o.castShadow = false; });
  const H = { crabe: 2.5, pilleur: 2.6, anguille: 2.7, jardinier: 4, corail: 2.2, automate: 3.6, mere: 5.6, carillonneur: 6 }[type]; return { g, tick, H, glow };
}
