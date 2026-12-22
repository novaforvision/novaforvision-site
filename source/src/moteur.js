// Le moteur : textures communes, rendu d'une salle, reflet, halo, pellicule, passage par l'étoile.
import * as THREE from 'three';
export const Q = new URLSearchParams(location.search), TEST = Q.has('test');
export const doigt = matchMedia('(pointer:coarse)').matches, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const mix = (a, b, t) => a + (b - a) * t, borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = x => x * x * (3 - 2 * x);
export const BASE = new URL(document.documentElement.dataset.base || './', location.href.split('#')[0].split('?')[0]).href;
export const vers = u => BASE + u;
export const POLICE = '"NOVA Titre"';
export let R = null;
export function ouvre(toile) {
  R = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', stencil: false });
  if (!R.capabilities.isWebGL2) throw new Error('WebGL2 absent');
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = false; R.info.autoReset = false;
}
/* ---------- textures ---------- */
const charge = new THREE.TextureLoader();
export const image = (u, o = {}) => new Promise(ok => { const t = charge.load(vers(u), () => ok(t), undefined, () => ok(t)); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = o.repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = doigt ? 4 : 8; if (o.brut) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } if (o.garde) o.garde(t); });
// rend la main au navigateur entre deux morceaux de travail : la page reste fluide
export const souffle = () => new Promise(r => setTimeout(r, 0));
// une image grise par source, empilées : on les range quatre par quatre dans une texture
export async function lumieres(u, W, H, nc) {
  const im = new Image(); im.decoding = 'async'; im.src = vers(u); await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), et = Math.ceil(nc / 4), D = new Uint8Array(W * H * et * 4);
  for (let k = 0; k < nc; k++) { x.drawImage(im, 0, k * H, W, H, 0, 0, W, H); const s = x.getImageData(0, 0, W, H).data, o = Math.floor(k / 4) * W * H * 4 + k % 4; for (let i = 0, n = W * H; i < n; i++) D[o + i * 4] = s[i * 4]; await souffle(); }
  const t = new THREE.DataTexture(D, W, H * et, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
export const U = { uT: { value: 0 }, uOuv: { value: 0 }, uPas: { value: doigt ? 16 : 24 }, uLampe: { value: new THREE.Vector4(0, 2, 0, 0) }, uBlanc: { value: new THREE.Vector3(1, .97, .92) }, uSpot: { value: new THREE.Vector4(0, 0, 0, 0) }, uH: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, tMir: { value: null }, uMir: { value: new THREE.Matrix4() }, uHm: { value: 400 }, tAutre: { value: null } };
/* ---------- cibles et passes ---------- */
const T = THREE, hf = { type: T.HalfFloatType, depthBuffer: false }, cible = (o = {}) => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, ...o });
let brut, autre, avant, miroir, ech, rem, compo;
const scene2 = new T.Scene(), cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene2.add(quad);
const v2 = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', p2 = (f, un) => new T.ShaderMaterial({ vertexShader: v2, fragmentShader: 'precision highp float; varying vec2 u; ' + f, uniforms: un, depthTest: false, depthWrite: false });
// quatre plans gris rangés 2 x 2 dans une image -> une matière (ton, rugosité, relief), avec ses niveaux de détail
const deplie = p2(`uniform sampler2D t; void main(){ vec2 a=u*.5; gl_FragColor=vec4(texture2D(t,a+vec2(0.,.5)).r,texture2D(t,a+vec2(.5,.5)).r,texture2D(t,a).r,texture2D(t,a+vec2(.5,0.)).r); }`, { t: { value: null } });
export async function matiere(n, lisse) { const t = await image(`lieu/t/${n}${doigt && /mur|dalle/.test(n) ? '-p' : ''}.webp`, { brut: 1 }), N = Math.min(t.image ? t.image.width / 2 : 8, doigt ? 1024 : 4096), c = new T.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: doigt ? 4 : 12 }); c.texture.colorSpace = T.NoColorSpace; deplie.uniforms.t.value = t; passe(deplie, c); R.setRenderTarget(null); t.dispose(); return c.texture; }
export const communes = () => { for (const n of ['tEtoile', 'tMur', 'tDalle', 'tTaches']) U[n] = U[n] || { value: null }; return Promise.all([image('lieu/t/etoile.png', { brut: 1 }).then(t => U.tEtoile.value = t), ...[['tMur', 'mur'], ['tDalle', 'dalle'], ['tTaches', 'taches']].map(([k, n]) => matiere(n).then(t => U[k].value = t))]); };
const V2 = () => ({ value: new T.Vector2() }), N = () => ({ value: null });
const bas = p2(`uniform sampler2D t; uniform vec2 p; uniform float s; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=texture2D(t,u+p*vec2(1.,1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u-p).rgb; c/=8.; if(s>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.34,1.25,l)*(1.+2.1*smoothstep(1.15,1.5,l)); c=min(c,vec3(5.)); } gl_FragColor=vec4(c,1.); }`, { t: N(), p: V2(), s: { value: 0 } });
const haut = p2(`uniform sampler2D t,b; uniform vec2 p; uniform float k; void main(){ vec3 c=vec3(0.); for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,u+p*vec2(float(x),float(y))).rgb*w; } gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.); }`, { t: N(), b: N(), p: V2(), k: { value: .85 } });
const copie = p2(`uniform sampler2D t,h; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb+texture2D(h,u).rgb*.115,1.); }`, { t: N(), h: N() });
export const F = { t: N(), h: N(), tV: N(), tEtoile: { get value() { return U.tEtoile.value; } }, uT: U.uT, uN: { value: 0 }, uK: { value: 0 }, uP: { value: 1 }, uPc: { value: new T.Vector2(.5, .5) }, r: V2() };
const fini = p2(`uniform sampler2D t,h,tV,tEtoile; uniform float uT,uN,uK,uP; uniform vec2 r,uPc;
  float al(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float gr(vec2 p){ vec2 q=clamp(p,vec2(-8.9,-4.4),vec2(8.9,4.4)); vec4 e=texture2D(tEtoile,q/vec2(18.,9.)+.5); float f=e.r-.5; return mix(f,(e.g-.5)*12.,smoothstep(.3,.45,abs(f)))-length(p-q); }
  vec3 courbe(vec3 c){ vec3 a=vec3(.62); return mix(c,a+(1.-a)*(1.-exp(-(c-a)/(1.-a))),step(a,c)); }
  void main(){ vec2 as=vec2(r.x/r.y,1.), d=(u-.5)*as; float q=dot(d,d); vec2 ca=(u-.5)*q*.0011; vec3 c=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b); c+=texture2D(h,u).rgb*.115;
  if(uP<1.){ // le passage : l'étoile s'ouvre sur l'endroit suivant
    float e=uP*uP*(3.-2.*uP); float z=pow(2.,mix(8.,-6.4,pow(uP,1.15))); vec2 p=(u-uPc)*as*z*2.; float s=gr(p)/z*.5; vec2 uv=uPc+(u-uPc)*(1.-.16*e); vec3 v=texture2D(tV,uv).rgb*(1.-.55*e); float px=1.5/r.y; float m=smoothstep(-px,px,s); float bo=exp(-abs(s)/.006)*1.5+exp(-abs(s)/.045)*.40; c=mix(v,c,m)+vec3(1.,.97,.92)*bo*(1.-smoothstep(.72,1.,uP))*smoothstep(0.,.06,uP); }
  c*=1.-.42*smoothstep(.12,1.1,q); c=max(c-.0022,0.)*1.05; c=courbe(c); c*=1.-uK; if(uN>0.) c=mix(min(c*(1.+5.*uN)+uN*uN*uN*.8,vec3(1.)),vec3(1.),smoothstep(.62,1.,uN));
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114))); }`, F);
// dernier passage : les bords sont lissés le long de leur tracé, puis un grain de pellicule très fin
const Z = { t: N(), r: F.r, uT: U.uT }, lisse = p2(`uniform sampler2D t; uniform vec2 r; uniform float uT;
  float al(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float L(vec2 p){ return texture2D(t,p).a; }
  void main(){ vec2 q=1./r; vec4 o=texture2D(t,u); vec3 c=o.rgb; float M=o.a,n=L(u+vec2(0.,q.y)),s=L(u-vec2(0.,q.y)),e=L(u+vec2(q.x,0.)),w=L(u-vec2(q.x,0.)); float hi=max(M,max(max(n,s),max(e,w))),lo=min(M,min(min(n,s),min(e,w))),d=hi-lo;
  if(d>max(.035,hi*.09)){ float nw=L(u+vec2(-q.x,q.y)),ne=L(u+q),sw=L(u-q),se=L(u+vec2(q.x,-q.y)); float bh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*M)+abs(ne+se-2.*e), bv=abs(nw+ne-2.*n)+2.*abs(w+e-2.*M)+abs(sw+se-2.*s); bool H=bh>=bv; float a=H?s:w,b=H?n:e; float ga=abs(a-M),gb=abs(b-M); bool A=ga>=gb; float g=.25*max(ga,gb), pas=H?q.y:q.x; if(A) pas=-pas; float mo=.5*((A?a:b)+M); vec2 p=u; if(H) p.y+=pas*.5; else p.x+=pas*.5; vec2 of=H?vec2(q.x,0.):vec2(0.,q.y);
    vec2 p1=p-of,p2=p+of; float e1=0.,e2=0.; bool f1=false,f2=false; float k=1.; for(int i=0;i<11;i++){ if(!f1){ e1=L(p1)-mo; f1=abs(e1)>=g; } if(!f2){ e2=L(p2)-mo; f2=abs(e2)>=g; } if(f1&&f2) break; k=i<4?1.:(i<8?2.:5.); if(!f1) p1-=of*k; if(!f2) p2+=of*k; }
    float d1=H?u.x-p1.x:u.y-p1.y,d2=H?p2.x-u.x:p2.y-u.y; bool pr=d1<d2; float x=-min(d1,d2)/(d1+d2)+.5; bool bon=((pr?e1:e2)<0.)!=(M<mo); float dec=bon?x:0.; float mm=(2.*(n+s+e+w)+nw+ne+sw+se)/12.; float sb=clamp(abs(mm-M)/d,0.,1.); sb=(3.-2.*sb)*sb*sb; dec=max(dec,sb*sb*.55); vec2 z=u; if(H) z.y+=dec*pas; else z.x+=dec*pas; c=texture2D(t,z).rgb; }
  float g=al(vec3(floor(u*r),floor(uT*24.)))-.5, l=dot(c,vec3(.33)); c+=g*(.030*(1.-l)+.008); gl_FragColor=vec4(c,1.); }`, Z);
const passe = (m, c) => { quad.material = m; R.setRenderTarget(c); R.render(scene2, cam2); };
export const vue = { L: 1, H: 1, dpr: 1, portrait: false };
export function taille(dpr) {
  if (!brut) { brut = cible({ samples: TEST && !Q.has('aa') ? 0 : 4 }); autre = cible(); avant = cible({ depthBuffer: false }); miroir = cible({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); ech = Array.from({ length: 6 }, () => new T.WebGLRenderTarget(8, 8, hf)); rem = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(8, 8, hf)); compo = new T.WebGLRenderTarget(8, 8, { depthBuffer: false }); Z.t.value = compo.texture; U.tMir.value = miroir.texture; U.tAutre.value = autre.texture; F.tV.value = avant.texture; }
  if (dpr) vue.dpr = dpr; vue.L = innerWidth; vue.H = innerHeight; vue.portrait = vue.L < vue.H; const { L, H } = vue; R.setPixelRatio(vue.dpr); R.setSize(L, H, false); const w = Math.round(L * vue.dpr), h = Math.round(H * vue.dpr);
  brut.setSize(w, h); autre.setSize(Math.max(2, Math.round(w * .75)), Math.max(2, Math.round(h * .75))); avant.setSize(w, h); miroir.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); compo.setSize(w, h); U.uHm.value = h >> 1; let a = w, b = h; ech.forEach((e, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); e.setSize(a, b); if (i < 5) rem[i].setSize(a, b); }); F.r.value.set(w, h);
}
/* ---------- rendre une salle dans une cible ---------- */
const mir = new T.PerspectiveCamera(), regard = new T.Vector3(), biais = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
// d'abord la profondeur seule : chaque point visible n'est ensuite calculé qu'une fois
const prof = new T.ShaderMaterial({ vertexShader: 'invariant gl_Position; void main(){ vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }', colorWrite: false, side: T.FrontSide });
const peint = (S, cam) => { S.monde.overrideMaterial = prof; cam.layers.set(1); R.render(S.monde, cam); S.monde.overrideMaterial = null; cam.layers.set(0); R.render(S.monde, cam); };
// prépare une salle avant d'y entrer : chaque matière est dessinée une fois, en tout petit, une par image. Aucun à-coup au passage
let mini, mini2; export async function chauffe(S, cam, attends) {
  if (S.chaud || !S.monde.children.length) return; S.chaud = true; mini = mini || cible({ samples: brut.samples }); mini2 = mini2 || cible(); const vu = new Set();
  for (const o of [...S.monde.children]) { const m = o.material, k = m.fragmentShader + m.side + m.blending + m.transparent; if (vu.has(k)) continue; vu.add(k); await attends(); const l = S.monde.children, v = l.map(q => q.visible); l.forEach(q => q.visible = q === o); const cible_ = R.getRenderTarget(); R.setRenderTarget(mini); R.clear(); R.render(S.monde, cam); R.setRenderTarget(mini2); R.clear(); R.render(S.monde, cam); R.setRenderTarget(cible_); l.forEach((q, i) => q.visible = v[i]); }
}
function salleVers(S, cam, c) {
  cam.getWorldDirection(regard); mir.position.set(cam.position.x, -cam.position.y, cam.position.z); mir.up.set(0, -1, 0); if (Math.abs(regard.y) > .985) mir.up.set(0, 0, -1); mir.lookAt(cam.position.x + regard.x, -cam.position.y - regard.y, cam.position.z + regard.z); mir.updateMatrixWorld(); mir.near = cam.near; mir.far = cam.far; mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  U.uMir.value.copy(biais).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse); const pas = U.uPas.value; U.uPas.value = 0; S.reflet(true); U.uRes.value.set(miroir.width, miroir.height); R.setRenderTarget(miroir); R.setClearColor(0, 1); R.clear(); peint(S, mir); S.reflet(false); U.uPas.value = pas;
  U.uRes.value.set(c.width, c.height); R.setRenderTarget(c); R.clear(); peint(S, cam);
}
export function rendre(S, cam, suite) { // suite : { S, cam } la salle qu'on aperçoit par l'étoile
  if (suite) { const a = U.tAutre.value; U.tAutre.value = rem[4].texture; salleVers(suite.S, suite.cam, autre); U.tAutre.value = a; } salleVers(S, cam, brut);
  let src = brut; ech.forEach((e, i) => { bas.uniforms.t.value = src.texture; bas.uniforms.p.value.set(1 / src.width, 1 / src.height); bas.uniforms.s.value = i ? 0 : 1; passe(bas, e); src = e; });
  for (let i = 4; i >= 0; i--) { haut.uniforms.t.value = src.texture; haut.uniforms.b.value = ech[i].texture; haut.uniforms.p.value.set(1 / src.width, 1 / src.height); passe(haut, rem[i]); src = rem[i]; }
  F.t.value = brut.texture; F.h.value = rem[0].texture; passe(fini, compo); passe(lisse, null);
}
// garde l'image actuelle pour le passage
export function fige() { copie.uniforms.t.value = brut.texture; copie.uniforms.h.value = rem[0].texture; passe(copie, avant); }
export function noircit() { R.setRenderTarget(avant); R.setClearColor(0, 1); R.clear(); }
