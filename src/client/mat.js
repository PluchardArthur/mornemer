// Matériaux réalistes générés au chargement : 12 matières (clarté, relief, rugosité) projetées sur trois axes.
import * as T from 'three';
export const L = { bois: 0, metal: 1, pierre: 2, tissu: 3, peau: 4, enduit: 5, organique: 6, ecaille: 7, pont: 8, vase: 9, croute: 10, dalle: 11 };
export const U = { t: { value: 0 }, sea: { value: -34 }, tex: { value: null } };
export const SUN = new T.Vector3(.62, .34, -.71).normalize();
const H = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, md = (a, p) => ((a % p) + p) % p;
const vn = (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = md(i, px), b = md(i + 1, px), c = md(j, py), d = md(j + 1, py); return (H(a, c) * (1 - f) + H(b, c) * f) * (1 - g) + (H(a, d) * (1 - f) + H(b, d) * f) * g; };
const fb = (u, v, fx, fy, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(u * fx + i * 7, v * fy + i * 3, fx, fy); fx *= 2; fy *= 2; a *= .5; } return s / (1 - Math.pow(.5, o)); };
const wo = (u, v, n) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const X = md(i + p, n), Y = md(j + q, n), dx = i + p + .15 + .7 * H(X, Y + 91) - x, dy = j + q + .15 + .7 * H(X + 57, Y) - y, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; id = H(X + 5, Y + 9); } else if (d < b) b = d; } return [a, b - a, id]; };
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// chaque matière renvoie [hauteur, clarté, rugosité]
const F = [
  (u, v) => { const w = fb(u, v, 4, 2, 3), g = fb(u + w * .05, v, 56, 3, 3), c = ss(.62, .74, fb(u + w * .03, v, 22, 2, 3)); return [g * .5 - c * .6, .42 + g * .36 + w * .2 - c * .3, .62 + g * .25]; },
  (u, v) => { const d = fb(u, v, 9, 9, 4), s = fb(u, v, 90, 6, 2), p = ss(.5, .72, fb(u + .3, v, 5, 5, 5)); return [d * .55 + p * .12, .5 + d * .25 + s * .1 - p * .14, .28 + p * .42 + s * .12]; },
  (u, v) => { const n = fb(u, v, 5, 7, 6), e = wo(u + n * .05, v, 5)[1], r = Math.abs(fb(u, v, 4, 4, 5) - .5) * 2, k = ss(0, .09, e); return [n * .8 + r * .35 + k * .18, .3 + n * .45 + k * .14 - r * .06, .78 + n * .2]; },
  (u, v) => { const a = Math.sin(u * 6.2832 * 40), b = Math.sin(v * 6.2832 * 40), n = fb(u, v, 5, 5, 4); return [a * b * .1 + n * .42, .46 + a * b * .05 + n * .28, .84 + n * .14]; },
  (u, v) => { const n = fb(u, v, 40, 40, 2), m = fb(u, v, 5, 5, 3); return [n * .13, .56 + m * .13 + n * .04, .46 + n * .16]; },
  (u, v) => { const n = fb(u, v, 6, 6, 5), c = 1 - ss(0, .03, wo(u + n * .06, v, 4)[1]); return [n * .5 - c * .25, .52 + n * .22 - c * .2, .85]; },
  (u, v) => { const [a, , i] = wo(u, v, 14), n = fb(u, v, 8, 8, 4); return [(1 - a) * .5 + n * .35, .4 + (1 - a) * .18 + n * .24 + i * .06, .42 + a * .3]; },
  (u, v) => { const r = v * 8, j = Math.floor(r), x = u * 8 + (j % 2) * .5, i = md(Math.floor(x), 8), fx = x - Math.floor(x) - .5, fy = r - j, e = Math.abs(fx) * 2, k = H(i + 3, j + 11), n = fb(u, v, 24, 24, 3), g = ss(.86, .99, e); return [(1 - fy) * .65 * (1 - e * e * .3) - g * .4 + n * .12, .4 + k * .2 + n * .18 - g * .2 - ss(.82, 1, fy) * .22, .42 + n * .3]; },
  (u, v) => { const r = v * 8, j = Math.floor(r), fy = r - j, x = u * 2 + H(j, 4) * 2, i = Math.floor(x), fx = x - i, k = H(md(i, 2) + 9, j + 21), g = fb(u + k, v, 5, 90, 3), w = fb(u, v, 5, 5, 4), e = Math.min(ss(0, .055, fy), ss(0, .055, 1 - fy), ss(0, .007, fx), ss(0, .007, 1 - fx)), nl = Math.min(1, Math.hypot((Math.min(fx, 1 - fx) - .035) * 4.5, Math.min(Math.abs(fy - .25), Math.abs(fy - .75))) * 17); return [e * .55 + g * .16 + w * .12 - (1 - ss(.6, 1, nl)) * .12, (.3 + k * .17 + g * .26 + w * .13) * (.32 + .68 * e) * (.55 + .45 * ss(.5, 1, nl)), .6 + g * .22 - w * .12]; },
  (u, v) => { const n = fb(u, v, 5, 5, 6), [a, , i] = wo(u, v, 18), p = i > .62 ? ss(.42, .1, a) : 0, r = fb(u + n * .1, v, 6, 26, 3); return [n * .6 + p * .3 + r * .14, .36 + n * .34 + p * (.1 + i * .1), .74 - p * .25 + n * .12]; },
  (u, v) => { const n = fb(u, v, 7, 7, 5), k = 1 - ss(.02, .15, wo(u + n * .04, v + n * .04, 6)[1]); return [k * .45 + n * .32, .54 + k * .16 + n * .2, .55 + n * .35]; },
  (u, v) => { const r = v * 6, j = Math.floor(r), fy = r - j, x = u * 6 + (j % 2) * .5, i = md(Math.floor(x), 6), fx = x - Math.floor(x), n = fb(u, v, 8, 8, 5), q = n * .035, e = Math.min(ss(.02, .1, fy + q), ss(.02, .1, 1 - fy + q), ss(.02, .1, fx + q), ss(.02, .1, 1 - fx + q)), k = H(i, j + 40); return [e * .6 + n * .38, (.32 + k * .18 + n * .32) * (.42 + .58 * e), .68 + n * .2 - e * .08]; },
];
const SC = [1.5, 1.1, 4, .42, .45, 3.2, 1, 2.6, 4.6, 6.5, 7, 7.5], BP = [.03, .02, .3, .009, .003, .06, .045, .11, .1, .32, .2, .16];
export function makeTextures(N = 512) {
  const D = new Uint8Array(N * N * 4 * F.length), h = new Float32Array(N * N), k = N / 24;
  F.forEach((f, l) => {
    const o = l * N * N * 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = f(x / N, y / N), i = y * N + x; h[i] = r[0]; D[o + i * 4] = Math.max(0, Math.min(1, r[1])) * 255; D[o + i * 4 + 3] = Math.max(.04, Math.min(1, r[2])) * 255; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, gx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], gy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; D[o + i * 4 + 1] = Math.max(0, Math.min(255, 128 + gx * k * 127)); D[o + i * 4 + 2] = Math.max(0, Math.min(255, 128 + gy * k * 127)); }
  });
  const t = new T.DataArrayTexture(D, N, N, F.length); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; U.tex.value = t; return t;
}
const arr = a => `float[${a.length}](${a.map(v => v.toFixed(4)).join()})`;
const V0 = '\nattribute vec3 aO;attribute vec4 aN;varying vec3 vO,vK,vW;varying float vL,vUp;', V1 = '\nvO=aO;vK=aN.xyz;vL=aN.w;vW=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normalize(mat3(modelMatrix)*objectNormal).y;';
const F0 = `
varying vec3 vO,vK,vW;varying float vL,vUp;uniform highp sampler2DArray tx;uniform float sea,t;vec3 gG;float gR,gM,gP;
const float SC[12]=${arr(SC)};const float BP[12]=${arr(BP)};
vec3 bmp(vec3 p,vec3 n,vec3 g,float fd){vec3 sx=dFdx(p),sy=dFdy(p),R1=cross(sy,n),R2=cross(n,sx);float d=dot(sx,R1)*fd;vec3 G=sign(d)*(dot(g,dFdx(vO))*R1+dot(g,dFdy(vO))*R2);return normalize(abs(d)*n-G);}`;
const F1 = `
{int l=int(vL+.5);float s=1./SC[l];vec3 b=pow(abs(vK)+.001,vec3(5.));b/=b.x+b.y+b.z;vec4 X=texture(tx,vec3(vO.zy*s,l)),Y=texture(tx,vec3(vO.xz*s,l)),Z=texture(tx,vec3(vO.xy*s,l));vec4 c=X*b.x+Y*b.y+Z*b.z;
gG=(vec3(0.,X.z-.502,X.y-.502)*b.x+vec3(Y.y-.502,0.,Y.z-.502)*b.y+vec3(Z.y-.502,Z.z-.502,0.)*b.z)*s*BP[l]*24.;gR=c.a;gM=l==1?.88:0.;gP=0.;
vec3 A=diffuseColor.rgb*c.r*1.75;float mac=texture(tx,vec3(vW.xz*.021,9.)).r+texture(tx,vec3(vW.zx*.0063+.3,2.)).r;
if(l==1){float p=smoothstep(.46,.66,c.a);A=mix(A*1.2,vec3(.11,.21,.18)*c.r*1.8,p*.62);gM*=1.-p*.75;}
if(l>=8){A*=.62+mac*.46;gP=smoothstep(1.0,1.14,mac)*(l==10?.25:l==8?.5:.85)*smoothstep(.93,.99,vUp);A*=1.-gP*.5;gR=mix(min(gR*1.12+.16,1.),.2,gP);gG*=1.-gP*.93;}
else if(l!=4){float w=smoothstep(.3,.95,vUp)*.42;gR*=1.-w;A*=1.-w*.32;}
if(l==0||l==2||l==11||l==8){float mo=smoothstep(.62,.8,texture(tx,vec3(vW.xz*.09+vW.y*.05,6.)).r+mac*.12)*smoothstep(.1,.9,vUp)*(l==8?.3:.8);A=mix(A,vec3(.055,.075,.022)*(c.r+.4),mo);}
float uw=smoothstep(sea+.3,sea-.5,vW.y),ca=pow(abs(sin(vW.x*.9+t+sin(vW.z*.8+t*.7))*sin(vW.z*1.1-t*.8+sin(vW.x*.7))),.4);A*=mix(vec3(1.),vec3(.35,.75,.8)*(1.7-ca*.9),uw);
float shore=smoothstep(sea+1.6,sea,vW.y)*(1.-uw);gR=mix(gR,.12,shore);A*=1.-shore*.4;diffuseColor.rgb=A;}`;
export function layered(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: .8, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.tx = U.tex; s.uniforms.sea = U.sea; s.uniforms.t = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + V0).replace('#include <project_vertex>', '#include <project_vertex>' + V1);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + F0).replace('#include <color_fragment>', '#include <color_fragment>' + F1).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;').replace('#include <normal_fragment_maps>', 'normal=bmp(-vViewPosition,normal,gG,faceDirection);');
  };
  m.customProgramCacheKey = () => 'couches' + (o.side || 0); return m;
}
// brouillard atmosphérique : plus dense vers la mer, doré du côté du soleil
const CH = T.ShaderChunk; CH.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFR;\n#endif'; CH.fog_vertex = '#ifdef USE_FOG\nvFR=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif'; CH.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFR;uniform float fogNear,fogFar;\n#endif';
export const FOGF = `float fd=length(vFR),fh=cameraPosition.y+vFR.y;float ff=1.-exp(-pow(fd/fogFar*(1.+1.5*exp(-max(fh+16.,0.)/16.)),1.25));vec3 fc=mix(fogColor,vec3(.5,.28,.15),pow(max(dot(vFR/fd,vec3(${SUN.toArray().map(v => v.toFixed(4))})),0.),6.)*.5);`;
CH.fog_fragment = `#ifdef USE_FOG\n{${FOGF}gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(ff,0.,1.));}\n#endif`;
