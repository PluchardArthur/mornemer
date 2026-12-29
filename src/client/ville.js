// La ville : sol calculé depuis la carte, immeubles instanciés, enseignes, pluie, circulation. Les néons suivent l'état des relais.
import * as T from 'three';
import { RELAIS, DISTRIB, RAIL, COEUR, BASE } from '../shared/world.js';

const S = 512, W = 132; // texture de distance : W unités sur S texels
const LI = { toits: 0, blvd: 1, metro: 2 }, KI = { ruelle: 9, breche: 9, marche: 9, arene: 16, base: 10, coeur: 11, periph: 12, brume: 13, panne: 14, foule: 15 };
export const GLSLN = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const secteur = (w, c, x, z) => { if (!c.lane) return KI[c.k]; const V = w.voies[c.lane], s = V.proj(x, z), r = RELAIS[c.lane].map(p => V.proj(...p)); return LI[c.lane] * 3 + (s > (r[0] + r[1]) / 2 ? 0 : s > (r[1] + r[2]) / 2 ? 1 : 2); };
const FOG = `vec3 brume(vec3 c,vec3 wp){float d=length(wp.xz-foc);return mix(c,vec3(.014,.006,.045),smoothstep(26.,74.,d)*.9);}`;

const ENS = [['NOUILLES', '24 h sur 24'], ['AIR+', 'respirez mieux'], ['OZONE'], ['RÉGIE', 'vous aime'], ['GREFFES', 'sans rendez-vous'], ['CLUB', 'SPECTRE'], ['OXY', 'bar'], ['PRÊT', 'sur organe'], ['LOUER', 'un ciel'], ['RÊVES', 'd’occasion'], ['KARAOKÉ'], ['ÂMES', 'sauvegarde'], ['BOOM', 'livraison'], ['MÉTRO'], ['SOMMEIL', '9,99 / nuit'], ['PLUIE', 'offerte']];
function atlas() { // 16 enseignes verticales sur une seule texture
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
  ENS.forEach((e, i) => { const x = i % 8 * 128, y = (i >> 3) * 512, inv = i % 3 === 0; g.save(); g.beginPath(); g.rect(x, y, 128, 512); g.clip(); if (inv) { g.fillStyle = '#fff'; g.globalAlpha = .8; g.fillRect(x + 8, y + 8, 112, 496); g.globalAlpha = 1; g.fillStyle = '#000'; } else { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, 108, 492); g.fillStyle = '#fff'; } const L = [...e[0]], p = Math.min(92, 440 / L.length); g.font = `900 ${p * .98}px "Big Shoulders Display"`; L.forEach((l, j) => g.fillText(l, x + 64, y + 256 + (j - (L.length - 1) / 2) * p * .98)); if (e[1]) { g.save(); g.translate(x + 24, y + 256); g.rotate(-Math.PI / 2); g.font = '700 17px Overpass'; g.fillText(e[1], 0, 0); g.restore(); } g.restore(); });
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

export class Ville {
  constructor(sc, w) {
    this.sc = sc; this.w = w; this.g = new T.Group(); sc.add(this.g); this.pow = new Float32Array(17); this.cible = new Float32Array(17); this.pow.fill(0); this.pow[10] = this.cible[10] = 1;
    this.U = { t: { value: 0 }, foc: { value: new T.Vector2() }, pow: { value: this.pow }, train: { value: 0 }, noir: { value: 0 }, onde: { value: new T.Vector4(0, 0, -1, 0) }, sdf: { value: null }, sec: { value: null } };
    this.bake(); this.sol(); this.immeubles(); this.enseignes(); this.pluie(); this.trafic(); this.foule(); this.rame(); this.bornes();
  }
  bake() {
    const a = new Uint16Array(S * S), b = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = ((i + .5) / S - .5) * W, z = ((j + .5) / S - .5) * W, n = this.w.near(x, z), o = (j * S + i) * 4; a[o / 4] = T.DataUtils.toHalfFloat(n.d); let c = n.c; if (n.d < 0) { for (const k of this.w.caps) if (['brume', 'panne', 'foule'].includes(k.k) && Math.hypot(x - k.a[0], z - k.a[1]) < k.w) c = k; if (!c.lane) for (const k of this.w.caps) if (k.lane && this.dc(x, z, k) < -.4) c = k; } b[o] = secteur(this.w, c, x, z) * 14 + 7; b[o + 3] = 255; }
    const m = (d, f) => { const t = d === a ? new T.DataTexture(d, S, S, T.RedFormat, T.HalfFloatType) : new T.DataTexture(d, S, S); t.minFilter = t.magFilter = f; t.needsUpdate = true; return t; }; this.U.sdf.value = m(a, T.LinearFilter); this.U.sec.value = m(b, T.NearestFilter);
  }
  dc(x, z, c) { const dx = c.b[0] - c.a[0], dz = c.b[1] - c.a[1], t = Math.max(0, Math.min(1, ((x - c.a[0]) * dx + (z - c.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - c.a[0] - dx * t, z - c.a[1] - dz * t) - c.w; }
  sol() {
    const m = new T.ShaderMaterial({
      uniforms: this.U, vertexShader: 'varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform float t,train,noir;uniform vec2 foc;uniform float pow[17];uniform vec4 onde;uniform sampler2D sdf,sec;varying vec3 wp;${GLSLN}${FOG}
      vec3 neon(float p){return mix(vec3(1.,.03,.13),vec3(.0,.62,1.),p);}
      void main(){vec2 p=wp.xz,uv=p/${W}.+.5;float d=texture2D(sdf,uv).r;if(d>.3)discard;vec2 ju=(vec2(h21(floor(p*44.)),h21(floor(p*44.)+9.))-.5)*.8;int s=int(texture2D(sec,uv+ju/132.).r*255./14.);float P=pow[s];
        bool voie=s<9;float n=vn(p*.9),n2=vn(p*5.);vec3 c=vec3(.017,.013,.045)*(.7+.6*n)+n2*.005;vec3 ne=voie||s==10||s==11?neon(P):vec3(.36,.08,1.);if(s==12)ne=vec3(1.,.5,.03);
        if(s<3){vec2 q=abs(fract(p/3.)-.5);float j=smoothstep(.47,.5,max(q.x,q.y));c=mix(vec3(.030,.024,.075)*(.75+.5*h21(floor(p/3.))),vec3(.004),j);}
        else if(s<6){float u=(p.x-p.y)*.7071,v=(p.x+p.y)*.7071;float l=smoothstep(.16,.08,abs(abs(v)-2.6))*step(.45,fract(u/3.4));c+=vec3(.55,.5,.7)*l*.2;float pz=step(fract(u/22.),.12)*step(.5,fract(v/1.5))*step(abs(v),4.9);c+=vec3(.5,.5,.65)*pz*.09;}
        else if(s<9){vec2 q=fract(p*vec2(.7,.7));float j=step(.93,max(q.x,q.y));c=mix(vec3(.014,.026,.05)*(.8+.4*n),vec3(.003,.006,.012),j);
          float r=abs(p.y-${RAIL.z.toFixed(1)});if(r<2.2&&p.x>${(RAIL.x0 - 6).toFixed(1)}){c*=.45;c+=vec3(.5)*smoothstep(.12,.05,abs(r-.9))*.7;c+=vec3(.12,.1,.1)*step(.7,fract(p.x*.8))*step(r,1.4);c+=vec3(1.,.75,.1)*smoothstep(.16,.08,abs(p.y-${(RAIL.z - 2).toFixed(1)}))*(.35+train*2.*step(.5,fract(t*4.-p.x*.1)));}}
        if(s==12||s==16){float u=(p.x+p.y)*.7071,v=(p.x-p.y)*.7071;float a=fract((u-abs(v)*.8)/4.-t*.45);if(s==12)c+=vec3(1.,.6,.1)*smoothstep(.0,.05,a)*smoothstep(.22,.14,a)*smoothstep(3.6,3.,abs(v))*.32;}
        if(s==16){vec2 q=p-(length(p)<14.?vec2(0.):(p.x<0.?vec2(-26.):vec2(26.)));float r=length(q);c+=vec3(1.,.2,.8)*(smoothstep(.14,.04,abs(r-7.4))+smoothstep(.1,.03,abs(r-6.8))*step(.5,fract(atan(q.y,q.x)*3.82)))*.5;}
        if(s==13){float f=vn(p*.6+vec2(t*.3,0.))*vn(p*1.3-t*.2);c+=vec3(.9,.25,1.)*f*.55;}
        if(s==14){float f=step(.93,h21(vec2(floor(t*7.),3.)));c*=.35+f*.9;}
        if(s==15){vec2 q=fract(p/1.6)-.5;c+=vec3(.2,.8,.9)*smoothstep(.09,.04,length(q))*(.5+.5*sin(t*3.+floor(p.x/1.6)+floor(p.y/1.6)*2.))*.5;}
        if(s==10){float r=length(p-vec2(${BASE}.));c+=vec3(.05,.8,1.)*smoothstep(.1,.03,abs(fract(r/3.)-.5))*.12;c+=vec3(1.,.82,.25)*smoothstep(.15,.05,abs(r-9.))*.8;}
        if(s==11){vec2 q=fract(p/2.)-.5;c+=vec3(1.,.1,.2)*smoothstep(.44,.5,max(abs(q.x),abs(q.y)))*.22*(1.+sin(t*2.+p.x*.4));}
        float fl=.85+.15*step(.08,h21(vec2(floor(t*9.),float(s))));float allu=voie?mix(.75*fl,1.,P):.6;
        c+=ne*exp(-abs(d+.05)*1.1)*.2*allu;c+=ne*smoothstep(.2,.03,abs(d+.12))*1.15*allu;
        float fla=smoothstep(.55,.75,vn(p*.33+7.));float ref=vn(vec2(p.x*2.5,p.y*.35+t*.12))*fla;c+=ne*ref*.12*allu+vec3(.3,.12,.6)*ref*.035;c+=fla*pow2(vn(p*9.+vec2(t*5.,t*4.)))*.05;
        if(onde.z>0.){float r=length(p-onde.xy);c+=vec3(.1,.9,1.)*smoothstep(3.,0.,abs(r-onde.z))*onde.w*1.4;}
        c*=1.-noir*smoothstep(5.,13.,length(p-foc))*.86;gl_FragColor=vec4(brume(c,wp),1.);}`.replace('void main(){vec2 p=wp', 'float pow2(float x){return x*x*x;}void main(){vec2 p=wp'),
    }); m.fragmentShader = m.fragmentShader.replaceAll('uniform float pow[17]', 'uniform float pw[17]').replace('float P=pow[s]', 'float P=pw[s]'); m.uniforms = { ...this.U, pw: this.U.pow };
    const p = new T.Mesh(new T.PlaneGeometry(W, W).rotateX(-Math.PI / 2), m); this.g.add(p);
    const bas = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: this.U, vertexShader: 'varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `uniform float t,noir;uniform vec2 foc;varying vec3 wp;${GLSLN}${FOG}void main(){vec2 p=wp.xz;vec2 q=abs(fract(p/7.)-.5);float l=smoothstep(.42,.5,max(q.x,q.y));float f=step(.55,fract(p.x*.22+t*.8*(mod(floor(p.y/7.),2.)*2.-1.)));vec3 c=vec3(.006,.003,.02)+mix(vec3(1.,.22,.04),vec3(.12,.12,1.),h21(floor(p/7.)))*l*(.05+.3*f);gl_FragColor=vec4(brume(c,wp)*(1.-noir*.8),1.);}` })); bas.position.y = -16; this.g.add(bas);
  }
  immeubles() {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; this.face = [];
    const pas = 3.7; for (let z = -92; z < 92; z += pas) for (let x = -92; x < 92; x += pas) {
      const px = x + (r() - .5) * 1.1, pz = z + (r() - .5) * 1.1, a = 2 + r() * 1.5, b = 2 + r() * 1.5, n = this.w.near(px, pz), lib = n.d - Math.hypot(a, b) / 2; if (lib < .12) continue;
      const loin = Math.max(0, Math.max(Math.abs(px), Math.abs(pz)) - 60), sud = pz > 57 || (Math.abs(px) < 60 && pz > 50 && n.d < 9);
      let h; if (n.c.k === 'toits' && n.d < 15) h = -2.2 - r() * 7; else h = .7 + Math.min(7.5, lib * (.55 + r() * .5)) + (r() < .1 ? 1.5 : 0) + (sud ? 0 : loin * .45 * r()); if (sud) h = Math.min(h, 1.2 + lib * .5);
      const sec = secteur(this.w, n.c, px, pz); L.push([px, pz, a, b, h, sec, r()]); if (h > 2.1 && n.d < 9) this.face.push([px, pz + b / 2, h, sec, r(), a]);
    }
    const g = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), at = new Float32Array(L.length * 4), dim = new Float32Array(L.length * 3), M = new T.Matrix4(); g.setAttribute('at', new T.InstancedBufferAttribute(at, 4)); g.setAttribute('dim', new T.InstancedBufferAttribute(dim, 3));
    const m = new T.ShaderMaterial({ uniforms: { ...this.U, pw: this.U.pow }, vertexShader: 'attribute vec4 at;attribute vec3 dim;varying vec4 A;varying vec3 wp,N,lp,D;void main(){A=at;D=dim;N=normal;lp=position;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform float t,noir;uniform vec2 foc;uniform float pw[17];varying vec4 A;varying vec3 wp,N,lp,D;${GLSLN}${FOG}
      void main(){int s=int(A.x+.5);float P=s<9||s>9&&s<12?pw[s]:.55,R=A.y;vec3 base=mix(vec3(.026,.016,.066),vec3(.014,.022,.056),R);vec3 c;vec3 pal=R<.33?vec3(1.,.08,.5):R<.66?vec3(.02,.6,1.):vec3(1.,.5,.08);
        if(N.y>.5){vec2 q=lp.xz*D.xz,b=D.xz*.5-abs(q);float e=min(b.x,b.y);c=base*(1.25+.5*vn(wp.xz*2.));c*=mix(.55,1.,step(.12,e));vec2 g=fract(q*1.3+R*5.);c+=step(.62,g.x)*step(.55,g.y)*step(.4,h21(floor(q*1.3+R*5.)))*.05;float tr=smoothstep(.10,.03,abs(e-.09));c+=mix(vec3(1.,.08,.2)*.5,pal,P)*tr*step(.62,fract(R*7.3))*(.2+.6*P);float an=step(length(q-vec2(.3)),.13)*step(.7,fract(R*3.1));c+=vec3(1.,.1,.15)*an*(.5+.5*sin(t*3.+R*40.))*2.;}
        else{float u=(abs(N.x)>.5?wp.z:wp.x)*1.7,v=wp.y*1.9;vec2 id=floor(vec2(u,v)),f=fract(vec2(u,v));float w=step(.18,f.x)*step(f.x,.82)*step(.25,f.y)*step(f.y,.75);float on=step(.42,h21(id+R*91.));vec3 wc=mix(vec3(1.,.12,.2)*.28,mix(pal,vec3(1.,.7,.35),.5*h21(id+3.)),smoothstep(0.,1.,P*1.4-h21(id)*.4));c=base*(N.z>.5?.95:.6)*(.35+.65*smoothstep(-14.,4.,wp.y))+wc*w*on*(.16+.42*P);}
        c*=1.-noir*.8;gl_FragColor=vec4(brume(c,wp),1.);}` });
    const I = this.im = new T.InstancedMesh(g, m, L.length); L.forEach(([x, z, a, b, h, sec, q], i) => { M.makeScale(a, h + 16, b).setPosition(x, -16, z); I.setMatrixAt(i, M); at.set([sec, q, 0, 0], i * 4); dim.set([a, h + 16, b], i * 3); }); I.frustumCulled = false; this.L = L; this.M = M; this.g.add(I);
  }
  /** Le Titan ouvre des passages : les immeubles sur le chemin s'effondrent. */
  breche() { this.bake(); const M = new T.Matrix4(); this.L.forEach(([x, z, a, b], i) => { if (this.w.sdf(x, z) < Math.hypot(a, b) / 2) { M.makeScale(a, 12, b).setPosition(x, -30, z); this.im.setMatrixAt(i, M); } }); this.im.instanceMatrix.needsUpdate = true; }
  enseignes() {
    const F = this.face.filter((f, i) => this.w.sdf(f[0], f[1] + 3.2) < 1.5 && f[4] < .62), g = new T.PlaneGeometry(1, 1), at = new Float32Array(F.length * 4); g.setAttribute('at', new T.InstancedBufferAttribute(at, 4));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...this.U, pw: this.U.pow, map: { value: atlas() } }, vertexShader: 'attribute vec4 at;varying vec4 A;varying vec2 q;varying vec3 wp;void main(){A=at;q=uv;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform float t,noir;uniform vec2 foc;uniform float pw[17];uniform sampler2D map;varying vec4 A;varying vec2 q;varying vec3 wp;${GLSLN}void main(){int s=int(A.x+.5);float P=s<9||s>9&&s<12?pw[s]:.8;float k=A.y;vec2 u=(vec2(mod(k,8.),1.-floor(k/8.))+vec2(q.x,q.y))*vec2(.125,.5);float gl=step(.985,h21(vec2(floor(t*8.),k+A.z)));u.x+=gl*.01*sin(q.y*40.);float a=texture2D(map,u).r;vec3 c=A.z<.33?vec3(1.,.2,.7):A.z<.6?vec3(.1,.85,1.):A.z<.8?vec3(1.,.75,.15):vec3(.45,1.,.3);c=mix(vec3(.6,.05,.1)*step(.4,h21(vec2(floor(t*6.),k))),c,P);float d=length(wp.xz-foc);gl_FragColor=vec4(c*a*(.9-gl*.5)*(.85+.15*sin(q.y*180.))*(1.-smoothstep(30.,70.,d))*(1.-noir*.85),1.);}` });
    const I = new T.InstancedMesh(g, m, F.length), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(); F.forEach((f, i) => { const h = Math.min(5.2, f[2] * .95 + 1.4), l = h * .27; P.set(f[0] + (f[4] - .3) * f[5], f[2] * .5 + h * .28, f[1] + .3); Q.setFromEuler(new T.Euler(-.25, 0, 0)); M.compose(P, Q, Z.set(l, h, 1)); I.setMatrixAt(i, M); at.set([f[3], Math.floor(f[4] / .62 * 16), (f[4] * 37) % 1, 0], i * 4); }); I.frustumCulled = false; this.g.add(I);
  }
  pluie() {
    const n = 900, a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = Math.random() * 60 - 30, y = Math.random() * 24, z = Math.random() * 50 - 25; a.set([x, y, z, x + .06, y + 1, z], i * 6); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
    this.pl = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.U, vertexShader: 'uniform float t;uniform vec2 foc;varying float v;void main(){vec3 p=position;float k=fract(p.x*13.7)*.0;float y=mod(p.y-t*30.,24.);float top=step(.5,fract(p.y));vec2 o=mod(p.xz-foc+vec2(30.,25.),vec2(60.,50.))-vec2(30.,25.);p=vec3(o.x+foc.x,y+k,o.y+foc.y);v=.17;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(y>22.8)v=0.;}', fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(.55,.6,1.,1.)*v;}' })); this.pl.frustumCulled = false; this.g.add(this.pl);
  }
  trafic() { // voitures volantes dans le vide sous les Toits et au loin
    const n = 90, I = this.vo = new T.InstancedMesh(new T.BoxGeometry(1.5, .3, .6), new T.MeshBasicMaterial({ color: 0xffffff }), n); this.vd = []; const c = new T.Color(); for (let i = 0; i < n; i++) { const a = i % 2; this.vd.push([a, (Math.random() * 2 - 1) * 90, i % 3 ? -6 - Math.random() * 4 : 9 + Math.random() * 4, i % 3 ? (a ? -1 : 1) * (54 + Math.random() * 10) * (a ? 1 : -1) : (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 14), (Math.random() < .5 ? -1 : 1) * (7 + Math.random() * 9)]); I.setColorAt(i, c.setHex(this.vd[i][4] > 0 ? 0xff3a30 : 0xbfe8ff).multiplyScalar(1.6)); } I.frustumCulled = false; this.g.add(I);
  }
  foule() { // passants holographiques
    const g = new T.CapsuleGeometry(.24, .9, 2, 6).translate(0, .8, 0), n = 34; this.fo = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.U, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec3 p;void main(){float l=.5+.5*sin(p.y*30.-t*6.);gl_FragColor=vec4(vec3(.15,.75,.9)*(.12+.3*l),1.);}' }), n); this.fp = Array.from({ length: n }, () => [Math.random() * 6.28, 1 + Math.random() * 5.2, (Math.random() < .5 ? -1 : 1) * (.08 + Math.random() * .12)]); this.fo.frustumCulled = false; this.g.add(this.fo);
  }
  rame() {
    const G = new T.Group(); for (let i = 0; i < 3; i++) { const v = new T.Mesh(new T.BoxGeometry(8.2, 2.7, 2.7), new T.MeshToonMaterial({ color: 0x2b2350 })); v.position.set(-4.4 - i * 8.7, 1.6, 0); G.add(v); for (const y of [1.9]) { const f = new T.Mesh(new T.BoxGeometry(7.4, .7, 2.76), new T.MeshBasicMaterial({ color: 0xffd9a0 })); f.position.set(v.position.x, y, 0); G.add(f); } const l = new T.Mesh(new T.BoxGeometry(8.2, .12, 2.8), new T.MeshBasicMaterial({ color: 0xff2e6d })); l.position.set(v.position.x, .7, 0); G.add(l); const to = new T.Mesh(new T.BoxGeometry(7.6, .1, .3), new T.MeshBasicMaterial({ color: 0x23e5ff })); to.position.set(v.position.x, 3, 0); G.add(to); }
    const ph = new T.Mesh(new T.PlaneGeometry(16, 5).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float w=abs(q.y-.5)*2.;float a=(1.-q.x)*smoothstep(.3+q.x*.7,0.,w);gl_FragColor=vec4(vec3(1.,.9,.6)*a*.8,1.);}' })); ph.position.set(8, .1, 0); G.add(ph); G.position.z = RAIL.z; G.visible = false; this.tr = G; this.g.add(G);
  }
  bornes() { this.di = DISTRIB.map(([x, z]) => { const m = new T.Mesh(new T.BoxGeometry(1.1, 2, .8), new T.MeshToonMaterial({ color: 0x1d5a4a })), e = new T.Mesh(new T.BoxGeometry(.8, 1.1, .82), new T.MeshBasicMaterial({ color: 0x2effb0 })); m.position.set(x, 1, z); e.position.y = .2; m.add(e); m.e = e; this.g.add(m); return m; }); }
  maj(dt, s, foc, blackout) {
    const U = this.U; U.t.value += dt; U.foc.value.set(foc.x, foc.z); U.noir.value += ((blackout ? 1 : 0) - U.noir.value) * Math.min(1, dt * 2.5); const t = U.t.value;
    if (s) { for (const v in LI) for (let i = 0; i < 3; i++) this.cible[LI[v] * 3 + i] = s.relais[v][i].team ? 0 : 1; U.train.value = s.train.t < 3 || s.train.x !== null ? 1 : 0; this.tr.visible = s.train.x !== null; if (this.tr.visible) this.tr.position.x = s.train.x; this.di.forEach((d, i) => { d.e.visible = !((s.dt?.[DISTRIB[i].join(',')] || 0) > s.t); }); }
    for (let i = 0; i < 17; i++) this.pow[i] += (this.cible[i] - this.pow[i]) * Math.min(1, dt * 1.6); if (U.onde.value.z >= 0) { U.onde.value.z += dt * 26; U.onde.value.w = Math.max(0, 1 - U.onde.value.z / 45); if (U.onde.value.z > 45) U.onde.value.z = -1; }
    const M = new T.Matrix4(); this.vd.forEach((v, i) => { v[1] += v[4] * dt; if (Math.abs(v[1]) > 92) v[1] = -92 * Math.sign(v[4]); if (v[0]) M.makeRotationY(Math.PI / 2).setPosition(v[3], v[2], v[1]); else M.makeTranslation(v[1], v[2], v[3]); this.vo.setMatrixAt(i, M); }); this.vo.instanceMatrix.needsUpdate = true;
    this.fp.forEach((f, i) => { const a = f[0] + t * f[2]; M.makeTranslation(11 + Math.sin(a) * f[1], Math.abs(Math.sin(t * 5 + i)) * .06, 33.5 + Math.cos(a) * f[1]); this.fo.setMatrixAt(i, M); }); this.fo.instanceMatrix.needsUpdate = true;
  }
  eclat(x, z) { this.U.onde.value.set(x, z, 0, 1); }
  vide() { this.sc.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
}
export { COEUR };
