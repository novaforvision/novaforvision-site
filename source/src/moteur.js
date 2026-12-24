// Le moteur : textures communes, rendu d'une salle, reflet, halo, pellicule, passage par l'étoile.
import * as THREE from 'three';
export const Q = new URLSearchParams(location.search), TEST = Q.has('test');
export const doigt = matchMedia('(pointer:coarse)').matches, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const mix = (a, b, t) => a + (b - a) * t, borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = x => x * x * (3 - 2 * x);
export const BASE = new URL(document.documentElement.dataset.base || './', location.href.split('#')[0].split('?')[0]).href;
const VER = ((document.currentScript && document.currentScript.src.match(/[?&]v=(\w+)/)) || [])[1] || '';
export const vers = u => BASE + u + (VER && u.startsWith('lieu/') ? '?v=' + VER : '');
export const POLICE = '"NOVA Titre"';
export let R = null;
export function ouvre(toile) {
  R = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', stencil: false });
  if (!R.capabilities.isWebGL2) throw new Error('WebGL2 absent');
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = false; R.info.autoReset = false;
}
// une carte graphique récente part directement à la finesse de l'écran
export const forte = () => { try { const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return !doigt && /Apple M\d|RTX|RX [67]\d|Arc/.test(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''); } catch (e) { return false; } };
/* ---------- textures ---------- */
const charge = new THREE.TextureLoader();
// les images sont décodées hors du fil principal : la page ne se fige pas quand une salle arrive
const ua = navigator.userAgent, bmp = typeof createImageBitmap === 'function' && (/Chrome\/|Firefox\/(9[89]|\d{3})/.test(ua) || +(/Version\/(\d+).*Safari/.exec(ua) || [])[1] >= 17);
export const bitmap = async u => { if (!bmp) return null; try { const r = await fetch(vers(u)); if (!r.ok) return null; return await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { return null; } };
export const image = (u, o = {}) => new Promise(async ok => { const b = o.garde ? null : await bitmap(u), t = b ? new THREE.Texture(b) : charge.load(vers(u), () => ok(t), undefined, () => ok(t)); if (b) { t.flipY = false; t.needsUpdate = true; } t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = o.repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = doigt ? 4 : 8; if (o.brut) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } if (o.garde) o.garde(t); if (b) ok(t); });
// rend la main au navigateur entre deux morceaux de travail : la page reste fluide
export const souffle = () => new Promise(r => setTimeout(r, 0));
// une image grise par source, empilées : on les range quatre par quatre dans une texture
export async function lumieres(u, W, H, nc) {
  const im = new Image(); im.decoding = 'async'; im.src = vers(u); await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), et = Math.ceil(nc / 4), D = new Uint8Array(W * H * et * 4);
  for (let k = 0; k < nc; k++) { x.drawImage(im, 0, k * H, W, H, 0, 0, W, H); const s = x.getImageData(0, 0, W, H).data, o = Math.floor(k / 4) * W * H * 4 + k % 4; for (let i = 0, n = W * H; i < n; i++) D[o + i * 4] = s[i * 4]; await souffle(); }
  const t = new THREE.DataTexture(D, W, H * et, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
export const U = { uT: { value: 0 }, uOuv: { value: 0 }, uLampe: { value: new THREE.Vector4(0, 2, 0, 0) }, uBlanc: { value: new THREE.Vector3(1, .97, .92) }, uSpots: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, tFum: { value: null }, uH: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, tMir: { value: null }, uMir: { value: new THREE.Matrix4() }, uHm: { value: 400 }, tAutre: { value: null }, tOndes: { value: null } };
// la fumée : un volume de bruit de 64 points de côté, trois tailles de volutes, sans couture
export async function fumee() {
  const N = 64, D = new Float32Array(N * N * N), h = (x, y, z, s) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; }, d5 = t => t * t * t * (t * (t * 6 - 15) + 10); let mi = 1e9, ma = -1e9;
  for (const [P, k] of [[4, .55], [8, .29], [16, .16]]) { const L = new Float32Array(P * P * P * 3); for (let i = 0; i < P * P * P; i++) { const a = h(i % P, (i / P | 0) % P, i / (P * P) | 0, P) * 6.28319, c = h(i % P, (i / P | 0) % P, i / (P * P) | 0, P + 99) * 2 - 1, q = Math.sqrt(1 - c * c); L[i * 3] = q * Math.cos(a); L[i * 3 + 1] = q * Math.sin(a); L[i * 3 + 2] = c; }
    const S = P / N; for (let z = 0; z < N; z++) { const pz = z * S, z0 = pz | 0, fz = pz - z0, wz = d5(fz); for (let y = 0; y < N; y++) { const py = y * S, y0 = py | 0, fy = py - y0, wy = d5(fy); for (let x = 0; x < N; x++) { const px = x * S, x0 = px | 0, fx = px - x0, wx = d5(fx); let v = 0; for (let e = 0; e < 8; e++) { const a = e & 1, b = e >> 1 & 1, c = e >> 2, j = (((z0 + c) % P) * P * P + ((y0 + b) % P) * P + (x0 + a) % P) * 3; v += (L[j] * (fx - a) + L[j + 1] * (fy - b) + L[j + 2] * (fz - c)) * (a ? wx : 1 - wx) * (b ? wy : 1 - wy) * (c ? wz : 1 - wz); } D[(z * N + y) * N + x] += v * k; } } if (z % 16 === 15) await souffle(); } }
  for (const v of D) { mi = Math.min(mi, v); ma = Math.max(ma, v); } const B = new Uint8Array(D.length); for (let i = 0; i < D.length; i++) B[i] = 255 * (D[i] - mi) / (ma - mi); const t = new THREE.Data3DTexture(B, N, N, N); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; U.tFum.value = t;
}
/* ---------- cibles et passes ---------- */
const T = THREE, hf = { type: T.HalfFloatType, depthBuffer: false }, cible = (o = {}) => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, ...o });
let brut, autre, avant, miroir, ech, rem, compo, volP, volA, volB;
const scene2 = new T.Scene(), cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene2.add(quad);
const v2 = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', p2 = (f, un) => new T.ShaderMaterial({ vertexShader: v2, fragmentShader: 'precision highp float; varying vec2 u; ' + f, uniforms: un, depthTest: false, depthWrite: false });
// quatre plans gris rangés 2 x 2 dans une image -> une matière (ton, rugosité, relief), avec ses niveaux de détail
const deplie = p2(`uniform sampler2D t; void main(){ vec2 a=u*.5; gl_FragColor=vec4(texture2D(t,a+vec2(0.,.5)).r,texture2D(t,a+vec2(.5,.5)).r,texture2D(t,a).r,texture2D(t,a+vec2(.5,0.)).r); }`, { t: { value: null } });
export async function matiere(n, lisse) { const t = await image(`lieu/t/${n}${doigt && /mur|dalle/.test(n) ? '-p' : ''}.webp`, { brut: 1 }), N = Math.min(t.image ? t.image.width / 2 : 8, doigt ? 1024 : 4096), c = new T.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: doigt ? 4 : 12 }); c.texture.colorSpace = T.NoColorSpace; deplie.uniforms.t.value = t; passe(deplie, c); R.setRenderTarget(null); t.dispose(); return c.texture; }
export const communes = () => { for (const n of ['tEtoile', 'tMur', 'tDalle', 'tTaches']) U[n] = U[n] || { value: null }; return Promise.all([fumee(), image('lieu/t/etoile.png', { brut: 1 }).then(t => U.tEtoile.value = t), ...[['tMur', 'mur'], ['tDalle', 'dalle'], ['tTaches', 'taches']].map(([k, n]) => matiere(n).then(t => U[k].value = t))]); };
const V2 = () => ({ value: new T.Vector2() }), N = () => ({ value: null });
const bas = p2(`uniform sampler2D t; uniform vec2 p; uniform float s; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=texture2D(t,u+p*vec2(1.,1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u-p).rgb; c/=8.; if(s>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.46,1.35,l)*(1.+1.5*smoothstep(1.2,1.5,l)); c=min(c,vec3(4.)); } gl_FragColor=vec4(c,1.); }`, { t: N(), p: V2(), s: { value: 0 } });
const haut = p2(`uniform sampler2D t,b; uniform vec2 p; uniform float k; void main(){ vec3 c=vec3(0.); for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,u+p*vec2(float(x),float(y))).rgb*w; } gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.); }`, { t: N(), b: N(), p: V2(), k: { value: .70 } });
const copie = p2(`uniform sampler2D t,h; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb+texture2D(h,u).rgb*.115,1.); }`, { t: N(), h: N() });
export const F = { t: N(), h: N(), tV: N(), tEtoile: { get value() { return U.tEtoile.value; } }, tMur: { get value() { return U.tMur ? U.tMur.value : null; } }, uT: U.uT, uN: { value: 0 }, uK: { value: 0 }, uSo: { value: 0 }, uV: { value: 0 }, uPc: { value: new T.Vector2(.5, .5) }, r: V2() };
const fini = p2(`uniform sampler2D t,h,tV,tEtoile,tMur; uniform float uT,uN,uK,uSo,uV; uniform vec2 r,uPc;
  float gr(vec2 p){ vec2 q=clamp(p,vec2(-8.9,-4.4),vec2(8.9,4.4)); vec4 e=texture2D(tEtoile,q/vec2(18.,9.)+.5); float f=e.r-.5; return mix(f,(e.g-.5)*12.,smoothstep(.3,.45,abs(f)))-length(p-q); }
  // grossie, la carte de l'étoile est moyennée sur neuf points : le tracé reste net et régulier
  float gl(vec2 p,float z){ float r=.055*smoothstep(3.,.5,z), s=gr(p); if(r<.001) return s; for(int i=0;i<8;i++){ float a=float(i)*.7854+.2; s+=gr(p+vec2(cos(a),sin(a))*r*(i%2==0?1.:.55)); } return s/9.; }
  vec3 courbe(vec3 c){ vec3 a=vec3(.62); return mix(c,a+(1.-a)*(1.-exp(-(c-a)/(1.-a))),step(a,c)); }
  void main(){ vec2 as=vec2(r.x/r.y,1.), d=(u-.5)*as; float q=dot(d,d); vec2 ca=(u-.5)*q*.00035; vec3 c=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b); c+=texture2D(h,u).rgb*.105; vec3 A=uV>.5?texture2D(tV,u).rgb:vec3(0.); // l'air de la salle, ajouté ici : l'image principale n'est pas redessinée pour lui
  // la salle s'éteint et passe en flou derrière les noms : la mise au point est sur le texte
  if(uSo>.002){ { vec3 b=c; float br=6.28318*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=1;i<=16;i++){ float k=float(i), a=k*2.39996+br, R=.0135*uSo*sqrt((k-.5)/16.); b+=texture2D(t,u+vec2(cos(a),sin(a))*R/as).rgb; } c=b/17.; } c+=A*uSo; vec2 z=(u-vec2(.5,.5))/vec2(.42,.34); float o=exp(-dot(z,z)); c*=mix(1.,mix(.20,.085,o),uSo); }
  c+=A*(1.-step(.002,uSo)*uSo); c*=1.-.46*smoothstep(.12,1.1,q); c=max(c-.0018,0.)*1.08; float l=dot(c,vec3(.3,.55,.15)); c*=(l+.012)/(l+.026); c=courbe(c); c*=1.-uK; if(uN>0.) c=mix(min(c*(1.+80.*uN*uN*uN),vec3(1.)),vec3(1.),smoothstep(.84,1.,uN));
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114))); }`, F);
// l'air est calculé à mi-définition : on le lisse sans déborder d'un objet sur l'autre, puis on l'ajoute à l'image
const liss = p2(`uniform sampler2D t; uniform vec2 p; void main(){ vec4 o=texture2D(t,u); vec3 c=o.rgb*.204; float w=.204; for(int i=1;i<5;i++){ float g=i==1?.180:i==2?.124:i==3?.067:.028; for(int k=-1;k<2;k+=2){ vec4 q=texture2D(t,u+p*float(i*k)); float a=g*exp(-abs(q.a-o.a)/(.05*o.a+.12)); c+=q.rgb*a; w+=a; } } gl_FragColor=vec4(c/w,o.a); }`, { t: N(), p: V2() });
const pose_ = p2(`uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,0.); }`, { t: N() }); Object.assign(pose_, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
// dernier passage : les bords sont lissés le long de leur tracé, puis un grain de pellicule très fin
const Z = { t: N(), r: F.r, ro: V2(), uT: U.uT }, lisse = p2(`uniform sampler2D t; uniform vec2 r,ro; uniform float uT;
  float al(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float L(vec2 p){ return texture2D(t,p).a; }
  void main(){ vec2 q=1./r; vec4 o=texture2D(t,u); vec3 c=o.rgb; float M=o.a,n=L(u+vec2(0.,q.y)),s=L(u-vec2(0.,q.y)),e=L(u+vec2(q.x,0.)),w=L(u-vec2(q.x,0.)); float hi=max(M,max(max(n,s),max(e,w))),lo=min(M,min(min(n,s),min(e,w))),d=hi-lo;
  if(d>max(.035,hi*.09)){ float nw=L(u+vec2(-q.x,q.y)),ne=L(u+q),sw=L(u-q),se=L(u+vec2(q.x,-q.y)); float bh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*M)+abs(ne+se-2.*e), bv=abs(nw+ne-2.*n)+2.*abs(w+e-2.*M)+abs(sw+se-2.*s); bool H=bh>=bv; float a=H?s:w,b=H?n:e; float ga=abs(a-M),gb=abs(b-M); bool A=ga>=gb; float g=.25*max(ga,gb), pas=H?q.y:q.x; if(A) pas=-pas; float mo=.5*((A?a:b)+M); vec2 p=u; if(H) p.y+=pas*.5; else p.x+=pas*.5; vec2 of=H?vec2(q.x,0.):vec2(0.,q.y);
    vec2 p1=p-of,p2=p+of; float e1=0.,e2=0.; bool f1=false,f2=false; float k=1.; for(int i=0;i<11;i++){ if(!f1){ e1=L(p1)-mo; f1=abs(e1)>=g; } if(!f2){ e2=L(p2)-mo; f2=abs(e2)>=g; } if(f1&&f2) break; k=i<4?1.:(i<8?2.:5.); if(!f1) p1-=of*k; if(!f2) p2+=of*k; }
    float d1=H?u.x-p1.x:u.y-p1.y,d2=H?p2.x-u.x:p2.y-u.y; bool pr=d1<d2; float x=-min(d1,d2)/(d1+d2)+.5; bool bon=((pr?e1:e2)<0.)!=(M<mo); float dec=bon?x:0.; float mm=(2.*(n+s+e+w)+nw+ne+sw+se)/12.; float sb=clamp(abs(mm-M)/d,0.,1.); sb=(3.-2.*sb)*sb*sb; dec=max(dec,sb*sb*.55); vec2 z=u; if(H) z.y+=dec*pas; else z.x+=dec*pas; c=texture2D(t,z).rgb; }
  // les détails fins remontent, sans liseré : la force baisse là où le contraste est déjà fort
  vec3 cn=texture2D(t,u+vec2(0.,q.y)).rgb,cs=texture2D(t,u-vec2(0.,q.y)).rgb,ce=texture2D(t,u+vec2(q.x,0.)).rgb,cw=texture2D(t,u-vec2(q.x,0.)).rgb; vec3 mi=min(o.rgb,min(min(cn,cs),min(ce,cw))),ma=max(o.rgb,max(max(cn,cs),max(ce,cw))); vec3 kf=-sqrt(clamp(min(mi,1.-ma)/max(ma,vec3(.004)),0.,1.))*mix(.105,.155,step(r.x*1.05,ro.x)); c=clamp((c+(cn+cs+ce+cw)*kf)/(1.+4.*kf),mi,ma);
  float g=al(vec3(floor(gl_FragCoord.xy),floor(uT*24.)))-.5, l=dot(c,vec3(.33)); c+=g*(.017*(1.-l)+.006); gl_FragColor=vec4(c,1.); }`, Z);
// les ronds de la pluie sur le sol, deux motifs de 16 cases qui se raccordent : xy pour les grands, zw pour les petits
const ondes = p2(`uniform float uT; vec2 alea2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
  vec2 rond(vec2 p,float cel,float dens,float vit){ vec2 s=vec2(0.), id=floor(p/cel); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=id+vec2(float(x),float(y)), c=mod(g,16.); vec2 h=alea2(c); float ph=uT*vit+h.x*13.7+h.y*5.3; float k=floor(ph); vec2 r=alea2(c+mod(k,97.)*17.13); if(r.x>dens) continue; vec2 o=(g+.15+.7*alea2(c+mod(k,97.)*3.71+5.))*cel; float f=fract(ph); vec2 e=p-o; float d=length(e)+1e-4; float R=f*cel*.95; float w=(d-R)/(.018+.02*f); s+=e/d*sin(w*2.2)*exp(-w*w*.55)*(1.-f)*(1.-f); } return s; }
  void main(){ gl_FragColor=vec4(rond(u*4.8,.30,.85,1.7),rond(u*3.04,.19,.80,2.3)); }`, { uT: U.uT }); let cOndes = null;
export const eco = { air: 1, pluie: 1, miroir: 1, sol: 1 }; // pour mesurer ce que coûte chaque chose (Maj + Alt + M, puis 1 à 5)
const passe = (m, c) => { quad.material = m; R.setRenderTarget(c); R.render(scene2, cam2); };
export const vue = { L: 1, H: 1, dpr: 1, ecran: TEST && !Q.has('def') ? 1 : Math.min(devicePixelRatio || 1, doigt ? 1.75 : 2), portrait: false };
// derrière les noms, la salle est floue et presque noire. Sur téléphone, on la calcule alors en demi-définition, dans des cibles à part, prêtes d'avance : l'image est la même, quatre fois moins de points, et rien n'est refait au passage
export const leger = { v: false }; let brutP, miroirP, compoP, cB, cM;
export function taille(dpr) {
  if (!brut) { brut = cible({ samples: TEST && !Q.has('aa') ? 0 : 4 }); autre = cible(); avant = cible({ depthBuffer: false }); miroir = cible({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); ech = Array.from({ length: 6 }, () => new T.WebGLRenderTarget(8, 8, hf)); rem = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(8, 8, hf)); compo = new T.WebGLRenderTarget(8, 8, { depthBuffer: false }); volP = new T.WebGLRenderTarget(8, 8, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(8, 8, T.UnsignedIntType) }); volA = new T.WebGLRenderTarget(8, 8, hf); volB = new T.WebGLRenderTarget(8, 8, hf); Z.t.value = compo.texture; U.tMir.value = miroir.texture; U.tAutre.value = autre.texture; F.tV.value = avant.texture; }
  if (dpr) vue.dpr = dpr; vue.L = innerWidth; vue.H = innerHeight; vue.portrait = vue.L < vue.H; const { L, H } = vue; const ec = Math.max(vue.dpr, Math.min(vue.ecran, vue.dpr * 1.7)); R.setPixelRatio(ec); R.setSize(L, H, false); Z.ro.value.set(Math.round(L * ec), Math.round(H * ec)); const w = Math.round(L * vue.dpr), h = Math.round(H * vue.dpr);
  { const s = TEST && !Q.has('aa') ? 0 : eco.ms || (vue.dpr >= 1.5 ? 2 : 4); if (brut.samples !== s) { brut.samples = s; brut.dispose(); } } brut.setSize(w, h); autre.setSize(Math.max(2, Math.round(w * .75)), Math.max(2, Math.round(h * .75))); avant.setSize(w, h); const kr = Math.min(.5, 1 / vue.dpr), hm = Math.max(2, Math.round(h * kr)); miroir.setSize(Math.max(2, Math.round(w * kr)), hm); compo.setSize(w, h); const kv = Math.min(doigt ? .4 : .5, .54 / vue.dpr); for (const c of [volP, volA, volB]) c.setSize(Math.max(2, Math.round(w * kv)), Math.max(2, Math.round(h * kv))); U.uHm.value = hm; let a = L, b = H; ech.forEach((e, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); e.setSize(a, b); if (i < 5) rem[i].setSize(a, b); }); F.r.value.set(w, h);
  if (doigt) { if (!brutP) { brutP = cible({ samples: 0 }); compoP = new T.WebGLRenderTarget(8, 8, { depthBuffer: false }); miroirP = cible({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); } const m = x => Math.max(2, Math.round(x * .5)); brutP.setSize(m(w), m(h)); compoP.setSize(m(w), m(h)); miroirP.setSize(m(miroir.width), m(miroir.height)); }
  cB = brut; cM = miroir;
}
/* ---------- rendre une salle dans une cible ---------- */
const mir = new T.PerspectiveCamera(), regard = new T.Vector3(), biais = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
// d'abord la profondeur seule : chaque point visible n'est ensuite calculé qu'une fois
const prof = new T.ShaderMaterial({ vertexShader: 'invariant gl_Position; void main(){ vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }', colorWrite: false, side: T.FrontSide });
const prof2 = prof.clone(); prof2.side = T.DoubleSide;
const peint = (S, cam) => { S.monde.overrideMaterial = prof; cam.layers.set(1); R.render(S.monde, cam); S.monde.overrideMaterial = null; cam.layers.set(0); R.render(S.monde, cam); };
// l'air d'une salle : la profondeur en petit, les rayons, deux lissages, puis l'ajout
let nImg = 0; const inv = new T.Matrix4();
function souffleAir(S, cam, c) {
  if (c === cB) F.uV.value = 0;
  const m = S.volume; if (!m || !eco.air) return; R.setRenderTarget(volP); R.setClearColor(0, 1); R.clear(); S.monde.overrideMaterial = prof; cam.layers.set(1); R.render(S.monde, cam); S.monde.overrideMaterial = prof2; cam.layers.set(2); R.render(S.monde, cam); S.monde.overrideMaterial = null; cam.layers.set(0);
  const q = m.uniforms; q.uProf.value = volP.depthTexture; q.uInv.value.copy(inv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).invert(); q.uOeil.value.copy(cam.position); q.uImg.value = nImg = (nImg + 1) % 64; passe(m, volA); liss.uniforms.t.value = volA.texture; liss.uniforms.p.value.set(1 / volA.width, 0); passe(liss, volB); liss.uniforms.t.value = volB.texture; liss.uniforms.p.value.set(0, 1 / volA.height); passe(liss, volA); if (c === cB) { F.tV.value = volA.texture; F.uV.value = 1; } else { pose_.uniforms.t.value = volA.texture; passe(pose_, c); }
}
// prépare une salle avant d'y entrer : chaque matière est dessinée une fois, en tout petit, une par image. Aucun à-coup au passage
let mini, mini2; export async function chauffe(S, cam, attends) {
  if (S.chaud || !S.monde.children.length) return; S.chaud = true; mini = mini || cible({ samples: brut.samples }); mini2 = mini2 || cible(); const vu = new Set();
  for (const o of [...S.monde.children]) { const m = o.material, k = m.fragmentShader + m.side + m.blending + m.transparent; if (vu.has(k)) continue; vu.add(k); await attends(); const l = S.monde.children, v = l.map(q => q.visible); l.forEach(q => q.visible = q === o); const cible_ = R.getRenderTarget(); R.setRenderTarget(mini); R.clear(); R.render(S.monde, cam); R.setRenderTarget(mini2); R.clear(); R.render(S.monde, cam); R.setRenderTarget(cible_); l.forEach((q, i) => q.visible = v[i]); }
  if (S.volume) { await attends(); const c = R.getRenderTarget(); S.volume.uniforms.uProf.value = volP.depthTexture; passe(S.volume, mini2); R.setRenderTarget(c); }
}
function salleVers(S, cam, c) {
  if (S.averse) { if (!cOndes) { const n = doigt ? 384 : 768; cOndes = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 4 }); U.tOndes.value = cOndes.texture; } passe(ondes, cOndes); S.averse.visible = !!eco.pluie; }
  cam.getWorldDirection(regard); mir.position.set(cam.position.x, -cam.position.y, cam.position.z); mir.up.set(0, -1, 0); if (Math.abs(regard.y) > .985) mir.up.set(0, 0, -1); mir.lookAt(cam.position.x + regard.x, -cam.position.y - regard.y, cam.position.z + regard.z); mir.updateMatrixWorld(); mir.near = cam.near; mir.far = cam.far; mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  U.uMir.value.copy(biais).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse); if (eco.miroir) { S.reflet(true); U.uRes.value.set(cM.width, cM.height); R.setRenderTarget(cM); R.setClearColor(0, 1); R.clear(); peint(S, mir); S.reflet(false); }
  U.uRes.value.set(c.width, c.height); R.setRenderTarget(c); R.clear(); peint(S, cam); souffleAir(S, cam, c);
}
export function rendre(S, cam, suite) { // suite : { S, cam } la salle qu'on aperçoit par l'étoile
  const l = leger.v = doigt && F.uSo.value > .92, uH = U.uH.value, co = l ? compoP : compo; cB = l ? brutP : brut; cM = l ? miroirP : miroir; U.tMir.value = cM.texture; U.uHm.value = cM.height; F.r.value.set(cB.width, cB.height); Z.t.value = co.texture; if (l) U.uH.value = uH * .5;
  if (suite) { const a = U.tAutre.value; U.tAutre.value = rem[4].texture; salleVers(suite.S, suite.cam, autre); U.tAutre.value = a; } salleVers(S, cam, cB); U.uH.value = uH;
  let src = cB; ech.forEach((e, i) => { bas.uniforms.t.value = src.texture; bas.uniforms.p.value.set(.5 / e.width, .5 / e.height); bas.uniforms.s.value = i ? 0 : 1; passe(bas, e); src = e; });
  for (let i = 4; i >= 0; i--) { haut.uniforms.t.value = src.texture; haut.uniforms.b.value = ech[i].texture; haut.uniforms.p.value.set(1 / src.width, 1 / src.height); passe(haut, rem[i]); src = rem[i]; }
  F.t.value = cB.texture; F.h.value = rem[0].texture; passe(fini, co); passe(lisse, null);
}
/* ---------- le passage : une étoile noire à plat, tracée au pixel près ---------- */
// la distance au contour, calculée une seule fois à partir du vrai tracé, en haute précision
let tSd = null; export function traceEtoile(pts) {
  const n = pts.length, P = []; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; P.push(new T.Vector4(a[0], a[1], b[0], b[1])); }
  const m = p2(`uniform vec4 P[${n}]; void main(){ vec2 p=(u-.5)*vec2(18.,9.); float d=1e9, s=1.; for(int i=0;i<${n};i++){ vec2 a=P[i].xy,b=P[i].zw,e=b-a,w=p-a; float k=clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.); vec2 q=w-e*k; d=min(d,dot(q,q)); bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; } gl_FragColor=vec4(-s*sqrt(d),0.,0.,1.); }`, { P: { value: P } });
  tSd = new T.WebGLRenderTarget(2048, 1024, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); passe(m, tSd); R.setRenderTarget(null); m.dispose(); NU.t.value = tSd.texture;
}
const NU = { t: N(), f: N(), ro: Z.ro, c0: F.uPc, uT: U.uT, q: { value: 0 }, at: { value: 0 } }; export const nuitq = NU.q, attente = NU.at;
const nuit = p2(`uniform sampler2D t,f; uniform vec2 ro,c0; uniform float uT,q,at;
  float al(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float b1(float x,float k){ float i=floor(x),g=fract(x); g=g*g*(3.-2.*g); return mix(fract(sin(mod(i,k)*127.1)*43758.5),fract(sin(mod(i+1.,k)*127.1)*43758.5),g); }
  float sd(vec2 p){ vec2 a=clamp(p,vec2(-8.95,-4.45),vec2(8.95,4.45)); return texture2D(t,a/vec2(18.,9.)+.5).r-length(p-a); }
  void main(){ vec2 as=vec2(ro.x/ro.y,1.), P=(u-c0)*as; float px=1./ro.y, r=max(length(P),1e-4), z=pow(2.,mix(6.4,-2.7,q)), k=1./(z*2.); vec2 p=P*z*2.; float s=sd(p)*k, e=q*q;
    vec3 c=texture2D(f,c0+(u-c0)*(1.-.045*e)).rgb*(1.-.80*e), B=vec3(1.,.972,.93);
    float vie=smoothstep(0.,.10,q)*(1.-smoothstep(.72,.98,q)), an=atan(P.y,P.x)/6.28318+.5;
    // les rayons partent du bord de l'étoile vers l'extérieur : longs, fins, inégaux, à peine visibles
    // deux nappes tournent en sens contraire : les rayons balayent, s'allongent, se croisent et s'éteignent. La lumière file vers l'extérieur le long de chacun
    float n1=b1(an*64.+uT*2.6,64.), n2=b1(an*150.-uT*5.2+7.,150.), n3=b1(an*23.+3.-uT*1.15,23.), n4=b1(an*41.+uT*1.7+11.,41.), ray=.07+2.7*pow(n1*.42+n2*.22+n3*.44,3.6)*(.62+.38*sin(r*13.-uT*10.5+n4*12.)), lg=.34+.62*n4, L=0., j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uT*7.);
    if(vie>.001){ for(int i=0;i<32;i++){ float x=(float(i)+j)/32.; float d=sd(p*(1.-x*lg))*k; float w=.006+r*lg/32.; L+=exp(-d*d/(w*w))*(1.-x)*(1.-x)*min(1.,.012/w+.35); } L=1.-exp(-L*.085); }
    float m=smoothstep(-px*.75,px*.75,s), dh=1.-m; c+=B*L*ray*dh*vie*.40;
    // un cheveu de lumière sur le tracé, plus vif par endroits
    float vf=.24+1.25*pow(n3*.55+n4*.45,2.2), h=s/(px*.62); c=c*dh+B*vie*vf*(exp(-h*h*.5)*.85+exp(-abs(s)/.0035)*.13+exp(-max(-s,0.)/.030)*.045*dh);
    if(at>.002){ float s1=sd(P*2.*26.)/52., h1=s1/(px*.62); c+=B*at*(exp(-h1*h1*.5)+exp(-abs(s1)/.004)*.16); }
    float g=al(vec3(floor(gl_FragCoord.xy),floor(uT*24.)))-.5; c+=g*(.017*(1.-dot(c,vec3(.33)))+.006); gl_FragColor=vec4(c,1.); }`, NU);
// l'image du moment est gardée telle qu'affichée. Pendant le passage, une seule passe à plat est dessinée : aucune salle n'est calculée
let garde = null; export function fige() { if (!garde) garde = new T.WebGLRenderTarget(8, 8, { depthBuffer: false }); garde.setSize(Z.ro.value.x, Z.ro.value.y); passe(lisse, garde); NU.f.value = garde.texture; }
export function rendreFige() { passe(nuit, null); }
export function noircit() { R.setRenderTarget(avant); R.setClearColor(0, 1); R.clear(); }
