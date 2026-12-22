// Une salle : ses murs, son sol mouillé, ses écrans, sa lumière. Tout vient du plan calculé (lieu/plan-*.json).
import * as THREE from 'three';
import * as G from './nuances.js';
import { U, vers, lumieres, doigt, borne, matiere, POLICE } from './moteur.js';
import etoile from './star.json';
const V3 = a => new THREE.Vector3(...a);
const hasard = (() => { let s = 4711; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const dansEtoile = (x, y) => { let c = false; for (let i = 0, j = etoile.length - 1; i < etoile.length; j = i++) { const a = etoile[i], b = etoile[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export { etoile, hasard };
export const PLUS = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const REGLAGES = {
  nef: { gain: .82, amb: 1.25, fais: .0125, portee: 13, bras: .7, brume: .0046, z0: 0, eau: 0, soleil: 1.2, mouille: 0, flou: .010, rim: .30 },
  puits: { gain: .85, amb: 27, fais: .017, portee: 62, bras: .35, brume: .0036, z0: -.9, eau: .13, soleil: 13, mouille: .5, flou: .013, rim: .9 },
  atelier: { gain: .66, amb: 1.2, fais: .009, portee: 30, bras: .7, brume: .0040, z0: -.9, eau: -.005, soleil: 1.3, mouille: 0, flou: .010, rim: .35 },
  rotonde: { gain: .70, amb: 1.7, fais: .008, portee: 9, bras: .5, brume: .0036, z0: 1e4, eau: .06, soleil: 1.3, mouille: 0, flou: .010, rim: .3 },
  galerie: { gain: .55, amb: 1.0, fais: .012, portee: 14, bras: .7, brume: .0044, z0: -.9, eau: .015, soleil: 1.2, mouille: 0, flou: .010, rim: .35 },
  sortie: { amb: 3.4, fais: .0145, portee: 40, bras: .30, brume: .004, z0: -.9, eau: .03, soleil: 6, mouille: 1, db: [0, -.313, .95], flou: .009, rim: .55 }
};
// une texture de mots, une ligne par mot
export function mots(liste, haut = 440, H = 512) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = H * liste.length; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; const ec = H / 512;
  liste.forEach((m, i) => { if (!m) return; x.save(); x.font = '700 200px ' + POLICE; const q = x.measureText(m), w = q.width, h = q.actualBoundingBoxAscent; x.translate(512, i * H + 476 * ec); x.scale(Math.min(960 / w, 2.6), haut * ec / h); x.fillText(m, 0, 0); x.restore(); });
  // les bords sont adoucis ici, puis retaillés au pixel près à l'affichage : les lettres restent nettes de près
  const f = document.createElement('canvas'); f.width = c.width; f.height = c.height; const y = f.getContext('2d'); let k = 0; for (const r of [0, 1.1, 2.1]) for (let i = 0; i < (r ? 8 : 1); i++) { y.globalAlpha = 1 / ++k; y.drawImage(c, Math.cos(i * .7854 + r) * r, Math.sin(i * .7854 + r) * r); }
  const t = new THREE.CanvasTexture(f); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; return t;
}
// la part de l'image que prend un écran, vue de la caméra
const _m = new THREE.Matrix4(), _d = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector4();
const surface = E => { const cx = Math.cos(E.r || 0) * E.w / 2, cz = -Math.sin(E.r || 0) * E.w / 2; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, dos = 0; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { _p.set(E.x + cx * i, E.y + E.h / 2 * j, E.z + cz * i, 1).applyMatrix4(_m); if (_p.w < .05) { dos++; continue; } const x = _p.x / _p.w, y = _p.y / _p.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (dos === 4) return 0; if (dos) return .5; return Math.max(0, Math.min(1.05, x1) - Math.max(-1.05, x0)) * Math.max(0, Math.min(1.05, y1) - Math.max(-1.05, y0)) / 4; };
export class Salle {
  constructor(id) { this.id = id; this.monde = new THREE.Scene(); this.pretes = null; this.ecrans = {}; this.caches = []; this.vide = true; }
  async charge(marques = []) {
    if (this.pretes) return this.pretes; return this.pretes = (async () => {
      const p = this.plan = await (await fetch(vers(`lieu/plan-${this.id}.json`))).json(), r = this.r = REGLAGES[this.id], n = this.n = p.N, e = p.etoile; this.lum = p.lum;
      const tL = { value: await lumieres(`lieu/lum-${this.id}.webp`, p.W, p.H, n + 2) }, zero = () => new THREE.Vector3();
      this.US = { ...U, tL, uC: { value: p.lum.map(zero) }, uS: { value: p.lum.map(s => new THREE.Vector3(s.x, s.y, s.z)) }, uN: { value: p.lum.map(s => new THREE.Vector3(Math.sin(s.r), 0, Math.cos(s.r))) }, uU: { value: p.lum.map(s => new THREE.Vector3(Math.cos(s.r), 0, -Math.sin(s.r))) }, uW: { value: p.lum.map(s => new THREE.Vector2(s.w / 2, s.h / 2)) },
        uEO: { value: V3(e.O) }, uEX: { value: V3(e.X) }, uEY: { value: V3(e.Y) }, uEN: { value: V3(e.N) }, uDB: { value: V3(r.db || e.db) }, uEe: { value: e.ech }, uCS: { value: zero() }, uSoleil: { value: r.soleil }, uFlou: { value: r.flou }, uRim: { value: r.rim }, uFais: { value: r.fais }, uPortee: { value: r.portee }, uBras: { value: r.bras }, uBrume: { value: r.brume }, uZ0: { value: r.z0 }, uMouille: { value: r.mouille }, uNoir: { value: 0 }, uAmb: { value: r.amb / (p.ge || 1) }, uTL: { value: new THREE.Vector2(p.W, p.H * Math.ceil((n + 2) / 4)) } };
      this.o = { entree: this.id === 'nef', pluie: this.id === 'puits', fin: !doigt, spots: this.id === 'atelier' ? 6 : 1 }; const o = this.o, par = m => p.charts.filter(c => c.mat === m);
      this.pose(this.bloc(par('beton')), this.mat(G.beton(n, o))); const noirs = par('noir'); if (noirs.length) this.pose(this.bloc(noirs), this.mat(G.beton(n, o), { uNoir: { value: 1 } }));
      for (const c of par('perce')) this.pose(this.perce(c), this.mat(G.beton(n, { ...o, perce: 1 }), {}, { side: THREE.DoubleSide }));
      // l'étoile de la salle : lumière, ou vue sur la suite
      this.uLueur = { value: 0 }; this.uAd = { value: 1 }; this.uVoir = { value: 0 }; this.uImage = { value: 0 }; const pl = this.fond = this.pose(this.pleine(e), this.mat(G.lueur(n, {}), { uLueur: this.uLueur, uAd: this.uAd, uVoir: this.uVoir, uImage: this.uImage, tFilm: { value: null }, uCadre: { value: new THREE.Vector4(0, 0, 1, 1) } }, { side: THREE.DoubleSide })); pl.position.copy(V3(e.N)).multiplyScalar(e.N[1] ? -.02 : -.7);
      if (!e.N[1]) { this.uTl = { value: .5 }; this.pose(this.epaisseur(e.O[2], e.O[1], e.ech), this.mat(G.tranche(n, o), { uEp: { value: .9 }, uTl: this.uTl }, { side: THREE.DoubleSide })); }
      // le sol
      this.marques = marques.length ? marques : [{ t: '', x: 0, z: 999, w: 1, d: 1 }]; const H = this.marques.length > 7 ? 300 : 512; const tM = this.tMots = { value: mots(this.marques.map(m => m.t), 440, H) }, uMot = { value: this.marques.map(m => new THREE.Vector4(m.x, m.z, m.w, m.d)) }, uMotR = { value: this.marques.map(m => new THREE.Vector2(Math.cos(m.r || 0), Math.sin(m.r || 0))) }; this.uMot = uMot; this.uMotR = uMotR; this.HM = H; this.uMotE = { value: this.marques.map(() => new THREE.Vector2(0, 0)) };
      const ms = this.mat(G.sol(n, { ...o, mots: this.marques.length }), { tMots: tM, uMot, uMotR, uMotE: this.uMotE, uEau: { value: r.eau } }); this.caches.push(this.pose(this.bloc(par('sol')), ms));
      if (o.entree) { const d = new THREE.PlaneGeometry(92, 60); d.rotateX(-Math.PI / 2); d.translate(0, 0, 29.1); d.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(8), 2)); this.caches.push(this.pose(d, ms)); }
      // les écrans
      this.touches = []; for (const s of p.ecrans || []) { const E = this.ecrans[s.id] = { ...s, f: null, force: { value: 1 }, coupe: { value: -1 }, plein: { value: 0 }, tex: { value: null }, tex2: { value: null }, cadre: { value: new THREE.Vector4(0, 0, 1, 1) }, cadre2: { value: new THREE.Vector4(0, 0, 1, 1) }, eteint: 1 };
        const m = E.m = this.pose(new THREE.PlaneGeometry(s.w, s.h), this.mat(G.film(n, o), { tFilm: E.tex, tFilm2: E.tex2, uForce: E.force, uCoupe: E.coupe, uPlein: E.plein, uDim: { value: new THREE.Vector2(s.w, s.h) }, uCadre: E.cadre, uCadre2: E.cadre2 })); m.position.set(s.x + Math.sin(s.r) * (s.e / 2 + .004), s.y, s.z + Math.cos(s.r) * (s.e / 2 + .004)); m.rotation.y = s.r; m.updateMatrixWorld(); m.userData.e = E; this.touches.push(m); }
      // les sources qui partagent un canal de lumière : on prend celle qui est devant la caméra
      this.sources = p.lum.map(s => [s]); for (const a of p.alt || []) this.sources[a.lum].push(a); this.choix = p.lum.map(() => 0);
      if (p.tubes) this.tubes(p.tubes); if (p.voiture) this.voiture(...p.voiture).catch(() => {});
      if (p.rails) this.rails(p.rails); this.poussiere(); if (o.pluie) this.pluie();
      this.volume = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: G.volume(n, o), depthTest: false, depthWrite: false, uniforms: { ...this.US, uProf: { value: null }, uInv: { value: new THREE.Matrix4() }, uOeil: { value: new THREE.Vector3() }, uPas: { value: doigt ? 20 : 40 }, uImg: { value: 0 } } }); return this;
    })();
  }
  mat(f, plus = {}, o = {}) { return new THREE.ShaderMaterial({ vertexShader: G.vert, fragmentShader: f, uniforms: { ...this.US, ...plus }, ...o }); }
  pose(g, m, devant) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; if (!m.transparent && !devant) o.layers.enable(m.side === THREE.FrontSide ? 1 : 2); this.monde.add(o); return o; }
  bloc(liste) {
    const P = [], N = [], L = [], I = [], BO = [], TU = [], TV = [], W = this.plan.W, H = this.plan.H; let k = 0;
    for (const c of liste) { const [ox, oy, oz] = c.o, u = c.u, v = c.v; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(ox + u[0] * a + v[0] * b, oy + u[1] * a + v[1] * b, oz + u[2] * a + v[2] * b); N.push(...(c.nu ? c.nu[a] : c.n)); L.push((c.ax + .5 + a * (c.w - 1)) / W, (c.ay + .5 + b * (c.h - 1)) / H); if (c.bz) { const lu = Math.hypot(...u), lv = Math.hypot(...v), pu = c.t && !u[0] && !u[2] && oy < .02 ? 10 : 0, pv = !v[0] && !v[2] && oy < .02 ? 10 : 0; BO.push(a * lu + pu, b * lv + pv, lu + pu, lv + pv); TU.push(...u.map(x => x / lu)); TV.push(...v.map(x => x / lv)); } else { BO.push(0, 0, 0, 0); TU.push(0, 0, 0); TV.push(0, 0, 0); } }
      const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = x[0] * c.n[0] + x[1] * c.n[1] + x[2] * c.n[2] > 0; I.push(...(s ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(i => i + k)); k += 4; }
    const g = this.geo(P, N, L, I); g.setAttribute('bo', new THREE.Float32BufferAttribute(BO, 4)); g.setAttribute('tu', new THREE.Float32BufferAttribute(TU, 3)); g.setAttribute('tv', new THREE.Float32BufferAttribute(TV, 3)); return g;
  }
  geo(P, N, L, I, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv2', new THREE.Float32BufferAttribute(L, 2)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g; }
  // un point d'un mur -> sa place dans la carte de lumière
  carte(c, q) { const d = [q.x - c.o[0], q.y - c.o[1], q.z - c.o[2]], pr = w => (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); return [(c.ax + .5 + borne(pr(c.u)) * (c.w - 1)) / this.plan.W, (c.ay + .5 + borne(pr(c.v)) * (c.h - 1)) / this.plan.H]; }
  // tubes et chemins de câbles sous le plafond
  tubes(liste) {
    const pf = this.plan.charts.find(c => c.nom === 'plafond'), Y = this.plan.Y, q = new THREE.Vector3(), lot = (plat, dans) => { const P = [], N = [], L = [], I = [], Q = []; let k = 0;
      const pose = (p, n, u = 0) => { P.push(...p); N.push(...n); q.set(...p); L.push(...this.carte(pf, q)); Q.push(u, 0); }, quad = () => { I.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; };
      const boite = (x, y, z, a, b, c) => { for (const [n, s, t] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => pose([x + (n[0] + s[0] * i + t[0] * j) * a, y + (n[1] + s[1] * i + t[1] * j) * b, z + (n[2] + s[2] * i + t[2] * j) * c], n, (i + 1) / 2)); quad(); } };
      const cyl = (x, y, r, z0, z1, n = 18) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, A = [Math.sin(a), Math.cos(a), 0], B = [Math.sin(b), Math.cos(b), 0]; pose([x + A[0] * r, y + A[1] * r, z0], A); pose([x + A[0] * r, y + A[1] * r, z1], A); pose([x + B[0] * r, y + B[1] * r, z1], B); pose([x + B[0] * r, y + B[1] * r, z0], B); quad(); } };
      dans(boite, cyl); return this.pose(this.geo(P, N, L, I, Q), this.mat(G.metal(this.n, this.o), { uPlat: { value: plat } }, { side: THREE.DoubleSide })); };
    lot(0, (boite, cyl) => { for (const t of liste) { const pas = t.r > .2 ? 4.25 : 3.4; if (t.r) { cyl(t.x, t.y, t.r, t.z0, t.z1, t.r > .2 ? 30 : 16); for (let z = t.z0 - 1.6; z > t.z1; z -= pas) { cyl(t.x, t.y, t.r * 1.05 + .008, z, z - .05, t.r > .2 ? 30 : 16); boite(t.x, (t.y + t.r + Y) / 2, z - .025, .007, (Y - t.y - t.r) / 2, .007); } } else { for (const c of [-1, 1]) boite(t.x + c * t.w / 2, t.y + t.h / 2, (t.z0 + t.z1) / 2, .003, t.h / 2, (t.z0 - t.z1) / 2); for (let z = t.z0 - 1.1; z > t.z1; z -= 2.55) { boite(t.x, t.y - .012, z, t.w / 2 + .04, .012, .02); for (const c of [-1, 1]) boite(t.x + c * (t.w / 2 + .03), (t.y + Y) / 2, z, .006, (Y - t.y) / 2, .006); } } } });
    for (const t of liste) if (t.w) lot(t.w, boite => boite(t.x, t.y, (t.z0 + t.z1) / 2, t.w / 2, .003, (t.z0 - t.z1) / 2));
  }
  // la voiture sous sa housse
  async voiture(x, z, r) {
    const [b, t] = await Promise.all([fetch(vers('lieu/voiture.json')).then(q => q.json()).then(j => Uint8Array.from(atob(j.b), c => c.charCodeAt(0)).buffer), matiere('voiture', 1)]), [k, ni] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); let o = 8; const P = new Int16Array(b, o, k * 3); o += k * 6; const u = new Uint16Array(b, o, k * 2); o += k * 4; const I = new Uint16Array(b, o, ni); o += ni * 2; const N = new Int8Array(b, o, k * 4), p = new Float32Array(k * 3), n = new Float32Array(k * 3), f = new Float32Array(k * 2);
    for (let i = 0; i < k; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 3 + j] / 32767 * 2.4; n[i * 3 + j] = N[i * 4 + j] / 127; } f[i * 2] = N[i * 4 + 3] / 127; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('uv2', new THREE.BufferAttribute(f, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = this.auto = this.pose(g, this.mat(G.housse(this.n, this.o), { tHousse: { value: t } }, { side: THREE.DoubleSide })); m.position.set(x, 0, z); m.rotation.y = r;
  }
  perce(c) {
    const e = this.plan.etoile, O = V3(e.O), X = V3(e.X), Y = V3(e.Y), co = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const q = V3(c.o).addScaledVector(V3(c.u), a).addScaledVector(V3(c.v), b).sub(O); return new THREE.Vector2(q.dot(X), q.dot(Y)); });
    const s = new THREE.Shape(co), t = new THREE.Path(); etoile.forEach(([x, y], i) => i ? t.lineTo(x * e.ech, y * e.ech) : t.moveTo(x * e.ech, y * e.ech)); t.closePath(); s.holes.push(t); const g = new THREE.ShapeGeometry(s), p = g.attributes.position, P = [], N = [], L = [], q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { q.copy(O).addScaledVector(X, p.getX(i)).addScaledVector(Y, p.getY(i)); P.push(q.x, q.y, q.z); N.push(...c.n); L.push(...this.carte(c, q)); } return this.geo(P, N, L, [...g.index.array]);
  }
  pleine(e) { const g = new THREE.ShapeGeometry(new THREE.Shape(etoile.map(([x, y]) => new THREE.Vector2(x * e.ech * 1.01, y * e.ech * 1.01)))), p = g.attributes.position, O = V3(e.O), X = V3(e.X), Y = V3(e.Y), q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { q.copy(O).addScaledVector(X, p.getX(i)).addScaledVector(Y, p.getY(i)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }
  epaisseur(z, y, k, d = .9) {
    const n = etoile.length, E = etoile.map(p => [p[0] * k, p[1] * k]), S = [], nx = [], ny = []; let al = 0; for (let i = 0; i < n; i++) { const a = E[i], b = E[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; S.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l, l]); }
    const P = [], N = [], I = [], Q = []; let j = 0; for (let i = 0; i < n; i++) { const a = E[i], b = E[(i + 1) % n], s = S[i], p = S[(i - 1 + n) % n], q = S[(i + 1) % n], m = (u, v) => { const c = u[0] * v[0] + u[1] * v[1]; if (c < .8) return [u[0], u[1]]; const x = u[0] + v[0], w = u[1] + v[1], l = Math.hypot(x, w); return [x / l, w / l]; }, na = m(s, p), nb = m(s, q);
      P.push(a[0], a[1] + y, z, b[0], b[1] + y, z, b[0], b[1] + y, z - d, a[0], a[1] + y, z - d); N.push(...na, 0, ...nb, 0, ...nb, 0, ...na, 0); Q.push(al, 0, al + s[2], 0, al + s[2], d, al, d); al += s[2]; I.push(j, j + 1, j + 2, j, j + 2, j + 3); j += 4; }
    return this.geo(P, N, new Float32Array(n * 8), I, Q);
  }
  // garde-corps et mains courantes : acier fin, éclairé comme le mur derrière lui
  rails(liste) {
    const P = [], N = [], L = [], I = [], Q = []; let k = 0; const q = new THREE.Vector3(), mur = { g: this.plan.charts.find(c => c.nom === 'gauche'), d: this.plan.charts.find(c => c.nom === 'droite') };
    const boite = (ch, x, y, z, a, b, c) => { for (const [n, s, t] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { const p = [x + (n[0] + s[0] * i + t[0] * j) * a, y + (n[1] + s[1] * i + t[1] * j) * b, z + (n[2] + s[2] * i + t[2] * j) * c]; P.push(...p); N.push(...n); q.set(...p); L.push(...this.carte(ch, q)); Q.push(0, 0); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; } };
    for (const r of liste) { const ch = mur[r.x < 0 ? 'g' : 'd'], m = (r.z0 + r.z1) / 2, h = Math.abs(r.z0 - r.z1) / 2; for (const y of [1.02, .68, .36]) boite(ch, r.x, r.y + y, m, y > 1 ? .022 : .009, y > 1 ? .022 : .009, h); for (let z = r.z0 - .3; z > r.z1; z -= 1.43) boite(ch, r.x, r.y + .5, z, .012, .52, .02); }
    return this.pose(this.geo(P, N, L, I, Q), this.mat(G.metal(this.n, this.o), { uPlat: { value: 0 } }, { side: THREE.DoubleSide }));
  }
  // des lettres sur un mur : creusées dans le béton, ou peintes
  lettres({ texte, x, y, z, n, w, h, creux = 0, lignes }) {
    const N = V3(n), T = new THREE.Vector3(0, 1, 0).cross(N).normalize(), C = new THREE.Vector3(x, y, z); let ch = null, bd = 1e9; for (const c of this.plan.charts) { if (c.mat !== 'beton') continue; const m = V3(c.n); if (m.dot(N) < .99) continue; const d = Math.abs(C.clone().sub(V3(c.o)).dot(N)); if (d > .05) continue; const q = C.clone().sub(V3(c.o)), U_ = V3(c.u), V_ = V3(c.v), a = q.dot(U_) / U_.lengthSq(), b = q.dot(V_) / V_.lengthSq(); if (a < 0 || a > 1 || b < 0 || b > 1) continue; if (d < bd) { bd = d; ch = c; } } if (!ch) return null;
    const P = [], L = [], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const [a, b] of uv) { const q = C.clone().addScaledVector(T, (a - .5) * w).addScaledVector(new THREE.Vector3(0, 1, 0), (b - .5) * h).addScaledVector(N, .006); P.push(q.x, q.y, q.z); L.push(...this.carte(ch, q)); }
    const H = 2048, k = Math.min(1, 2048 / (H * w / h)), c = document.createElement('canvas'); c.height = Math.round(Math.min(H, 2048 * h / w)); c.width = Math.round(c.height * w / h); const cx = c.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, c.width, c.height); cx.fillStyle = '#fff'; cx.textBaseline = 'alphabetic'; const li = lignes || [texte], lh = c.height / li.length;
    cx.font = '700 200px ' + POLICE; try { cx.letterSpacing = '-7px'; } catch (e) {} const cap = cx.measureText('H').actualBoundingBoxAscent, ec = Math.min(...li.map(t => Math.min(c.width * .985 / cx.measureText(t).width, lh * (lignes ? .73 : .9) / cap)));
    li.forEach((t, i) => { cx.save(); cx.textAlign = lignes ? 'left' : 'center'; cx.translate(lignes ? c.width * .006 : c.width / 2, (i + (lignes ? .97 : .95)) * lh); cx.scale(ec, ec); cx.fillText(t, 0, 0); cx.restore(); }); if (creux) { cx.filter = 'blur(1.2px)'; cx.drawImage(c, 0, 0); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; const m = this.pose(this.geo(P, [...n, ...n, ...n, ...n], L, [0, 1, 2, 0, 2, 3], uv.flat()), this.mat(G.lettres(this.n, this.o), { tMot: { value: t }, uPeint: { value: creux ? 0 : 1 }, uProf: { value: creux }, uLignes: { value: li.length }, uAllume: { value: 0 }, uGroupe: { value: 1 }, uTaille: { value: new THREE.Vector2(w, h) } }), true); m.renderOrder = 1; return m;
  }
  repeint(l) { this.marques.forEach((m, i) => { if (l[i] !== undefined) m.t = l[i]; }); const t = this.tMots.value; this.tMots.value = mots(this.marques.map(m => m.t), 440, this.HM); t.dispose(); }
  poussiere() { const N = doigt ? 900 : 2400, A = [], S = []; for (let i = 0; i < N * 3; i++) { A.push(hasard()); S.push(hasard()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(S, 3)); const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...PLUS, uniforms: this.US, vertexShader: G.airV(this.n, this.o), fragmentShader: G.airF })); o.frustumCulled = false; o.renderOrder = 6; this.monde.add(o); this.caches.push(o); }
  pluie() {
    const e = this.plan.etoile, N = doigt ? 5200 : 15000, O = [], S = [], g = new THREE.InstancedBufferGeometry(), carre = b => [-.5, b, 0, .5, b, 0, .5, b + 1, 0, -.5, b + 1, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute(carre(-.5), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const tire = (n, O, S, haut) => { while (O.length < n * 3) { const x = (hasard() - .5) * 14.6, y = (hasard() - .5) * 5.6, d = dansEtoile(x, y); if (!d && hasard() > .05) continue; O.push(e.O[0] + x * e.ech, hasard() * haut, e.O[2] - y * e.ech); S.push(hasard(), hasard(), hasard()); } };
    tire(N, O, S, e.O[1]); g.setAttribute('ou', new THREE.InstancedBufferAttribute(new Float32Array(O), 3)); g.setAttribute('h', new THREE.InstancedBufferAttribute(new Float32Array(S), 3)); g.instanceCount = N; const o = { transparent: true, depthWrite: false, side: THREE.DoubleSide, ...PLUS };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...o, uniforms: { ...this.US, uHaut: { value: e.O[1] } }, vertexShader: G.pluieV(this.n, this.o), fragmentShader: G.pluieF })); m.frustumCulled = false; m.renderOrder = 5; this.monde.add(m); this.averse = m; m.n = N;
    const k = doigt ? 260 : 900, A = [], B = [], c = new THREE.InstancedBufferGeometry(); tire(k, A, B, 0); c.setAttribute('position', new THREE.Float32BufferAttribute(carre(-.5), 3)); c.setIndex([0, 1, 2, 0, 2, 3]); c.setAttribute('ou', new THREE.InstancedBufferAttribute(new Float32Array(A), 3)); c.setAttribute('h', new THREE.InstancedBufferAttribute(new Float32Array(B), 3)); c.instanceCount = k;
    const ec = new THREE.Mesh(c, new THREE.ShaderMaterial({ ...o, uniforms: this.US, vertexShader: G.eclatV(this.n, this.o), fragmentShader: G.eclatF })); ec.frustumCulled = false; ec.renderOrder = 5; this.monde.add(ec); this.caches.push(ec);
  }
  reflet(oui) { for (const o of this.caches) o.visible = !oui; if (this.averse) this.averse.geometry.instanceCount = oui ? this.averse.n / 4 | 0 : this.averse.n;  if (this.enReflet) this.enReflet(oui); }
  montre(id, f, o = {}) { const E = this.ecrans[id]; if (!E) return; E.f = f; E.m.visible = !!f || o.garde; if (f) { if (!f.ratio) { f.ratio = E.w / E.h; if (f.im) f.ajuste(f.im.width, f.im.height); } E.tex = f.tex; E.m.material.uniforms.tFilm = f.tex; E.m.material.uniforms.uCadre = o.cadre ? { value: o.cadre } : f.cadre; E.eteint = o.force ?? 1; } if (o.f2) { E.f2 = o.f2; E.m.material.uniforms.tFilm2 = o.f2.tex; E.m.material.uniforms.uCadre2 = o.f2.cadre; } }
  // couleurs des sources
  eclaire(dt, tout, cam) { if (cam) this.choix = this.sources.map((l, i) => { const k = l.length > 1 && cam.position.z < l[0].z - 3 ? 1 : 0; if (k !== this.choix[i]) { const s = l[k]; this.US.uS.value[i].set(s.x, s.y, s.z); this.US.uN.value[i].set(Math.sin(s.r), 0, Math.cos(s.r)); this.US.uU.value[i].set(Math.cos(s.r), 0, -Math.sin(s.r)); this.US.uW.value[i].set(s.w / 2, s.h / 2); this._saut = true; } return k; }); const C = this.US.uC.value, k = C.map(() => 0), a = tout ? 1 : 1 - Math.exp(-dt * (this.vif ? 26 : 7)); this._t = this._t || C.map(() => new THREE.Vector3()); this._t.forEach(v => v.set(0, 0, 0)); for (const id in this.ecrans) { const E = this.ecrans[id]; if (this.sources[E.lum].length > 1 && (E.z < this.sources[E.lum][0].z - 40 ? 1 : 0) !== this.choix[E.lum]) { E.force.value += ((E.eteint * 1.05) - E.force.value) * a; continue; } k[E.lum]++; if (E.f) { let v = E.f.vise; if (E.coupe.value > -.5 && E.f2) v = v.clone().lerp(E.f2.vise, 1 - E.coupe.value); this._t[E.lum].addScaledVector(v, E.eteint * (E.jour ?? 1)); } E.force.value += ((E.eteint * (E.jour ?? 1) * 1.05) - E.force.value) * a; } C.forEach((c, i) => { if (k[i]) this._t[i].multiplyScalar((this.r.gain || 1) / k[i]); c.lerp(this._t[i], a); }); }
  // seuls les films qu'on voit vraiment jouent, les plus grands à l'image d'abord. Les autres restent sur leur dernière image
  joue(cam, portee = 38, large = 3, n = doigt ? 2 : 3) { const w = cam.getWorldDirection(_w), l = [], now = performance.now(); _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    for (const id in this.ecrans) { const E = this.ecrans[id], f = E.f; if (!f || f === this.fondFilm) continue; _d.set(E.x, E.y, E.z).sub(cam.position); const loin = _d.length(); if (loin < portee + 24) f.image(); const a = loin < portee && _d.dot(w) > -large && E.eteint > .02 ? surface(E) : 0; if (a > .0008) { f.vuA = now; l.push([a * (.15 + E.eteint) * (f.v && !f.v.paused ? 1.35 : 1), f]); } else f.pause(); }
    l.sort((a, b) => b[0] - a[0]); const oui = new Set(l.slice(0, n).map(q => q[1])); for (const [, f] of l) oui.has(f) ? f.joue() : f.pause(); }
  repos() { for (const id in this.ecrans) { const f = this.ecrans[id].f; if (f) f.pause(); } }
}
