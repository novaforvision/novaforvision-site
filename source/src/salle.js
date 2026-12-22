// Une salle : ses murs, son sol mouillé, ses écrans, sa lumière. Tout vient du plan calculé (lieu/plan-*.json).
import * as THREE from 'three';
import * as G from './nuances.js';
import { U, vers, lumieres, doigt, borne, R } from './moteur.js';
import etoile from './star.json';
const V3 = a => new THREE.Vector3(...a);
const hasard = (() => { let s = 4711; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const dansEtoile = (x, y) => { let c = false; for (let i = 0, j = etoile.length - 1; i < etoile.length; j = i++) { const a = etoile[i], b = etoile[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export { etoile, hasard };
const REGLAGES = {
  nef: { amb: 2.2, fais: .016, portee: 13, bras: .85, brume: .0085, z0: 0, eau: 0, soleil: 1.4, mouille: 0 },
  puits: { amb: 8, fais: .030, portee: 24.5, bras: .5, brume: .006, z0: -.9, eau: .55, soleil: 5, mouille: .3, dalle: 8.6 },
  atelier: { amb: 2.2, fais: .010, portee: 26, bras: .8, brume: .0085, z0: -.9, eau: -.02, soleil: 1.5, mouille: 0 },
  rotonde: { amb: 5, fais: .010, portee: 9, bras: .5, brume: .0062, z0: 1e4, eau: .22, soleil: 1.6, mouille: 0 },
  galerie: { amb: 2.2, fais: .014, portee: 14, bras: .8, brume: .0085, z0: -.9, eau: .02, soleil: 1.4, mouille: 0 },
  sortie: { amb: 8, fais: .020, portee: 40, bras: .35, brume: .006, z0: -.9, eau: .12, soleil: 9, mouille: 1, db: [0, -.313, .95] }
};
// une texture de mots, une ligne par mot
export function mots(liste, haut = 440, H = 512) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = H * liste.length; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; const ec = H / 512;
  liste.forEach((m, i) => { if (!m) return; x.save(); x.font = '600 200px Geist'; const q = x.measureText(m), w = q.width, h = q.actualBoundingBoxAscent; x.translate(512, i * H + 476 * ec); x.scale(Math.min(960 / w, 2.6), haut * ec / h); x.fillText(m, 0, 0); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; return t;
}
export class Salle {
  constructor(id) { this.id = id; this.monde = new THREE.Scene(); this.pretes = null; this.ecrans = {}; this.caches = []; this.vide = true; }
  async charge(marques = []) {
    if (this.pretes) return this.pretes; return this.pretes = (async () => {
      const p = this.plan = await (await fetch(vers(`lieu/plan-${this.id}.json`))).json(), r = this.r = REGLAGES[this.id], n = this.n = p.N, e = p.etoile; this.lum = p.lum;
      const tL = { value: await lumieres(`lieu/lum-${this.id}.webp`, p.W, p.H, n + 2) }, zero = () => new THREE.Vector3();
      this.US = { ...U, tL, uC: { value: p.lum.map(zero) }, uS: { value: p.lum.map(s => new THREE.Vector3(s.x, s.y, s.z)) }, uN: { value: p.lum.map(s => new THREE.Vector3(Math.sin(s.r), 0, Math.cos(s.r))) }, uU: { value: p.lum.map(s => new THREE.Vector3(Math.cos(s.r), 0, -Math.sin(s.r))) }, uW: { value: p.lum.map(s => new THREE.Vector2(s.w / 2, s.h / 2)) },
        uEO: { value: V3(e.O) }, uEX: { value: V3(e.X) }, uEY: { value: V3(e.Y) }, uEN: { value: V3(e.N) }, uDB: { value: V3(r.db || e.db) }, uEe: { value: e.ech }, uCS: { value: zero() }, uSoleil: { value: r.soleil }, uFais: { value: r.fais }, uPortee: { value: r.portee }, uBras: { value: r.bras }, uBrume: { value: r.brume }, uZ0: { value: r.z0 }, uMouille: { value: r.mouille }, uNoir: { value: 0 }, uAmb: { value: r.amb } };
      this.o = { entree: this.id === 'nef', pluie: this.id === 'puits' }; const o = this.o, par = m => p.charts.filter(c => c.mat === m);
      this.pose(this.bloc(par('beton')), this.mat(G.beton(n, o))); const noirs = par('noir'); if (noirs.length) this.pose(this.bloc(noirs), this.mat(G.beton(n, o), { uNoir: { value: 1 } }));
      for (const c of par('perce')) this.pose(this.perce(c), this.mat(G.beton(n, o), {}, { side: THREE.DoubleSide }));
      // l'étoile de la salle : lumière, ou vue sur la suite
      this.uLueur = { value: 0 }; this.uAd = { value: 1 }; this.uVoir = { value: 0 }; const pl = this.fond = this.pose(this.pleine(e), this.mat(G.lueur(n, {}), { uLueur: this.uLueur, uAd: this.uAd, uVoir: this.uVoir }, { side: THREE.DoubleSide })); pl.position.copy(V3(e.N)).multiplyScalar(e.N[1] ? -.02 : -.7);
      if (!e.N[1]) { this.uTl = { value: .5 }; this.pose(this.epaisseur(e.O[2], e.O[1], e.ech), this.mat(G.tranche(n, o), { uZt: { value: e.O[2] }, uTl: this.uTl }, { side: THREE.DoubleSide })); }
      // le sol
      this.marques = marques.length ? marques : [{ t: '', x: 0, z: 999, w: 1, d: 1 }]; const H = this.marques.length > 7 ? 300 : 512; const tM = this.tMots = { value: mots(this.marques.map(m => m.t), 440, H) }, uMot = { value: this.marques.map(m => new THREE.Vector4(m.x, m.z, m.w, m.d)) }, uMotR = { value: this.marques.map(m => new THREE.Vector2(Math.cos(m.r || 0), Math.sin(m.r || 0))) }; this.uMot = uMot; this.uMotR = uMotR; this.HM = H;
      const da = new THREE.Vector4(0, 0, 0, 0); if (r.dalle) { const s = e.O[1] / -e.db[1]; da.set(e.O[0] + e.db[0] * s, e.O[2] + e.db[2] * s, r.dalle, 0); this.dalle = da; }
      const ms = this.mat(G.sol(n, { ...o, mots: this.marques.length }), { tMots: tM, uMot, uMotR, uFlou: { value: 1 }, uEau: { value: r.eau }, uDalle: { value: da } }); this.caches.push(this.pose(this.bloc(par('sol')), ms));
      if (o.entree) { const d = new THREE.PlaneGeometry(92, 60); d.rotateX(-Math.PI / 2); d.translate(0, 0, 29.1); d.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(8), 2)); this.caches.push(this.pose(d, ms)); }
      // les écrans
      this.touches = []; for (const s of p.ecrans || []) { const E = this.ecrans[s.id] = { ...s, f: null, force: { value: 1 }, coupe: { value: -1 }, plein: { value: 0 }, tex: { value: null }, tex2: { value: null }, cadre: { value: new THREE.Vector4(0, 0, 1, 1) }, cadre2: { value: new THREE.Vector4(0, 0, 1, 1) }, eteint: 1 };
        const m = E.m = this.pose(new THREE.PlaneGeometry(s.w, s.h), this.mat(G.film(n, o), { tFilm: E.tex, tFilm2: E.tex2, uForce: E.force, uCoupe: E.coupe, uPlein: E.plein, uDim: { value: new THREE.Vector2(s.w, s.h) }, uCadre: E.cadre, uCadre2: E.cadre2 })); m.position.set(s.x + Math.sin(s.r) * (s.e / 2 + .004), s.y, s.z + Math.cos(s.r) * (s.e / 2 + .004)); m.rotation.y = s.r; m.updateMatrixWorld(); m.userData.e = E; this.touches.push(m); }
      this.poussiere(); if (o.pluie) this.pluie(); return this;
    })();
  }
  mat(f, plus = {}, o = {}) { return new THREE.ShaderMaterial({ vertexShader: G.vert, fragmentShader: f, uniforms: { ...this.US, ...plus }, ...o }); }
  pose(g, m) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.monde.add(o); return o; }
  bloc(liste) {
    const P = [], N = [], L = [], I = [], W = this.plan.W, H = this.plan.H; let k = 0;
    for (const c of liste) { const [ox, oy, oz] = c.o, u = c.u, v = c.v; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(ox + u[0] * a + v[0] * b, oy + u[1] * a + v[1] * b, oz + u[2] * a + v[2] * b); N.push(...(c.nu ? c.nu[a] : c.n)); L.push((c.ax + .5 + a * (c.w - 1)) / W, (c.ay + .5 + b * (c.h - 1)) / H); }
      const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = x[0] * c.n[0] + x[1] * c.n[1] + x[2] * c.n[2] > 0; I.push(...(s ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(i => i + k)); k += 4; }
    return this.geo(P, N, L, I);
  }
  geo(P, N, L, I, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv2', new THREE.Float32BufferAttribute(L, 2)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g; }
  // un point d'un mur -> sa place dans la carte de lumière
  carte(c, q) { const d = [q.x - c.o[0], q.y - c.o[1], q.z - c.o[2]], pr = w => (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); return [(c.ax + .5 + borne(pr(c.u)) * (c.w - 1)) / this.plan.W, (c.ay + .5 + borne(pr(c.v)) * (c.h - 1)) / this.plan.H]; }
  perce(c) {
    const e = this.plan.etoile, O = V3(e.O), X = V3(e.X), Y = V3(e.Y), co = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const q = V3(c.o).addScaledVector(V3(c.u), a).addScaledVector(V3(c.v), b).sub(O); return new THREE.Vector2(q.dot(X), q.dot(Y)); });
    const s = new THREE.Shape(co), t = new THREE.Path(); etoile.forEach(([x, y], i) => i ? t.lineTo(x * e.ech, y * e.ech) : t.moveTo(x * e.ech, y * e.ech)); t.closePath(); s.holes.push(t); const g = new THREE.ShapeGeometry(s), p = g.attributes.position, P = [], N = [], L = [], q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { q.copy(O).addScaledVector(X, p.getX(i)).addScaledVector(Y, p.getY(i)); P.push(q.x, q.y, q.z); N.push(...c.n); L.push(...this.carte(c, q)); } return this.geo(P, N, L, [...g.index.array]);
  }
  pleine(e) { const g = new THREE.ShapeGeometry(new THREE.Shape(etoile.map(([x, y]) => new THREE.Vector2(x * e.ech * 1.01, y * e.ech * 1.01)))), p = g.attributes.position, O = V3(e.O), X = V3(e.X), Y = V3(e.Y), q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { q.copy(O).addScaledVector(X, p.getX(i)).addScaledVector(Y, p.getY(i)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }
  epaisseur(z, y, k, d = .9) { const P = [], N = [], I = [], n = etoile.length; for (let i = 0; i < n; i++) { const [a, b] = etoile[i].map(q => q * k), [c, f] = etoile[(i + 1) % n].map(q => q * k), j = i * 4, l = Math.hypot(c - a, f - b) || 1; P.push(a, b + y, z, c, f + y, z, c, f + y, z - d, a, b + y, z - d); for (let q = 0; q < 4; q++) N.push((f - b) / l, -(c - a) / l, 0); I.push(j, j + 1, j + 2, j, j + 2, j + 3); } return this.geo(P, N, new Float32Array(n * 8), I); }
  // des lettres sur un mur : creusées dans le béton, ou peintes
  lettres({ texte, x, y, z, n, w, h, creux = 0, lignes }) {
    const N = V3(n), T = new THREE.Vector3(0, 1, 0).cross(N).normalize(), C = new THREE.Vector3(x, y, z); let ch = null, bd = 1e9; for (const c of this.plan.charts) { if (c.mat !== 'beton') continue; const m = V3(c.n); if (m.dot(N) < .99) continue; const d = Math.abs(C.clone().sub(V3(c.o)).dot(N)); if (d > .05) continue; const q = C.clone().sub(V3(c.o)), U_ = V3(c.u), V_ = V3(c.v), a = q.dot(U_) / U_.lengthSq(), b = q.dot(V_) / V_.lengthSq(); if (a < 0 || a > 1 || b < 0 || b > 1) continue; if (d < bd) { bd = d; ch = c; } } if (!ch) return null;
    const P = [], L = [], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const [a, b] of uv) { const q = C.clone().addScaledVector(T, (a - .5) * w).addScaledVector(new THREE.Vector3(0, 1, 0), (b - .5) * h).addScaledVector(N, .006); P.push(q.x, q.y, q.z); L.push(...this.carte(ch, q)); }
    const H = 2048, k = Math.min(1, 2048 / (H * w / h)), c = document.createElement('canvas'); c.height = Math.round(Math.min(H, 2048 * h / w)); c.width = Math.round(c.height * w / h); const cx = c.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, c.width, c.height); cx.fillStyle = '#fff'; cx.textBaseline = 'alphabetic'; const li = lignes || [texte], lh = c.height / li.length;
    cx.font = '600 200px Geist'; try { cx.letterSpacing = '-7px'; } catch (e) {} const cap = cx.measureText('H').actualBoundingBoxAscent, ec = Math.min(...li.map(t => Math.min(c.width * .985 / cx.measureText(t).width, lh * (lignes ? .73 : .9) / cap)));
    li.forEach((t, i) => { cx.save(); cx.textAlign = lignes ? 'left' : 'center'; cx.translate(lignes ? c.width * .006 : c.width / 2, (i + (lignes ? .97 : .95)) * lh); cx.scale(ec, ec); cx.fillText(t, 0, 0); cx.restore(); }); if (creux) { cx.filter = 'blur(1.2px)'; cx.drawImage(c, 0, 0); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; const m = this.pose(this.geo(P, [...n, ...n, ...n, ...n], L, [0, 1, 2, 0, 2, 3], uv.flat()), this.mat(G.lettres(this.n, this.o), { tMot: { value: t }, uPeint: { value: creux ? 0 : 1 }, uProf: { value: creux }, uLignes: { value: li.length }, uAllume: { value: 0 }, uTaille: { value: new THREE.Vector2(w, h) } })); m.renderOrder = 1; return m;
  }
  repeint(l) { this.marques.forEach((m, i) => { if (l[i] !== undefined) m.t = l[i]; }); const t = this.tMots.value; this.tMots.value = mots(this.marques.map(m => m.t), 440, this.HM); t.dispose(); }
  poussiere() { const N = doigt ? 900 : 2400, A = [], S = []; for (let i = 0; i < N * 3; i++) { A.push(hasard()); S.push(hasard()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(S, 3)); const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.US, vertexShader: G.airV(this.n, this.o), fragmentShader: G.airF })); o.frustumCulled = false; o.renderOrder = 6; this.monde.add(o); this.caches.push(o); }
  pluie() {
    const e = this.plan.etoile, N = doigt ? 2200 : 6500, O = [], S = [], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    while (O.length < N * 3) { const x = (hasard() - .5) * 14.6, y = (hasard() - .5) * 5.6, d = dansEtoile(x, y); if (!d && hasard() > .035) continue; O.push(e.O[0] + x * e.ech, hasard() * e.O[1], e.O[2] - y * e.ech); S.push(hasard(), hasard(), hasard()); }
    g.setAttribute('ou', new THREE.InstancedBufferAttribute(new Float32Array(O), 3)); g.setAttribute('h', new THREE.InstancedBufferAttribute(new Float32Array(S), 3)); g.instanceCount = N; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...this.US, uHaut: { value: e.O[1] } }, vertexShader: G.pluieV(this.n, this.o), fragmentShader: G.pluieF })); m.frustumCulled = false; m.renderOrder = 5; this.monde.add(m); this.averse = m;
  }
  reflet(oui) { for (const o of this.caches) o.visible = !oui; if (this.enReflet) this.enReflet(oui); }
  montre(id, f, o = {}) { const E = this.ecrans[id]; if (!E) return; E.f = f; E.m.visible = !!f || o.garde; if (f) { E.tex = f.tex; E.m.material.uniforms.tFilm = f.tex; E.m.material.uniforms.uCadre = o.cadre ? { value: o.cadre } : f.cadre; E.eteint = o.force ?? 1; } if (o.f2) { E.f2 = o.f2; E.m.material.uniforms.tFilm2 = o.f2.tex; E.m.material.uniforms.uCadre2 = o.f2.cadre; } }
  // couleurs des sources
  eclaire(dt, tout) { const C = this.US.uC.value, k = C.map(() => 0), a = tout ? 1 : 1 - Math.exp(-dt * 7); this._t = this._t || C.map(() => new THREE.Vector3()); this._t.forEach(v => v.set(0, 0, 0)); for (const id in this.ecrans) { const E = this.ecrans[id]; k[E.lum]++; if (E.f) { let v = E.f.vise; if (E.coupe.value > -.5 && E.f2) v = v.clone().lerp(E.f2.vise, 1 - E.coupe.value); this._t[E.lum].addScaledVector(v, E.eteint); } E.force.value += ((E.eteint * 1.05) - E.force.value) * a; } C.forEach((c, i) => { if (k[i]) this._t[i].multiplyScalar(1 / k[i]); c.lerp(this._t[i], a); }); }
  // les films proches jouent, les autres se reposent
  joue(cam, portee = 38, large = 3) { const d = new THREE.Vector3(), w = cam.getWorldDirection(new THREE.Vector3()); for (const id in this.ecrans) { const E = this.ecrans[id]; if (!E.f) continue; d.set(E.x, E.y, E.z).sub(cam.position); const l = d.length(), v = d.dot(w); if (l < portee + 24) E.f.image(); if (l < portee && v > -large && E.eteint > .02) E.f.joue(); else E.f.pause(); } }
  repos() { for (const id in this.ecrans) { const f = this.ecrans[id].f; if (f) f.pause(); } }
}
