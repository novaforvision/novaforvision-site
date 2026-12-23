// Le poste de travail devant l'étoile : le bureau assis-debout, le tabouret, le portable et celui qui monte.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as G from './nuances.js';
import { vers, matiere, image, doigt, calme } from './moteur.js';
// les cotes, en mètres. Repère du poste : il est assis en (0, 0, 0) et regarde vers -z
export const COTES = { H: .727, bL: 1.62, bP: .76, bE: .026, bz: -.515, bx: 0, px: -.055, pz: -.37, pL: .357, pP: .248, ouvre: 1.92, assise: .463, tz: .042,
  // celui qui est assis : quatre volumes pour l'ombre de contact, la place du logo (centre, taille), et les repères du mouvement (cou y, cou z, taille, bout des doigts z)
  caps: [[[0, .56, .07], [0, 1.0, .05], .16], [[0, 1.12, -.03], [0, 1.22, -.06], .11], [[-.25, .80, -.02], [-.10, .775, -.36], .05], [[.25, .80, -.02], [.10, .775, -.36], .05]], logo: [-.004, .925, .335, .1256], corps: [1.08, .03, .50, -.42] };
const NOIR = [.020, .020, .021], ACIER = [.026, .026, .027], ALU = [.60, .605, .615], TOUCHE = [.012, .012, .013], VERRE = [.004, .004, .005], CUIR = [.018, .018, .019], GOMME = [.010, .010, .010];
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
class Lot {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.V = []; this.I = []; }
  // une pièce : sa forme, sa place, sa couleur, sa rugosité, sa part de métal, et son motif (1 : clavier)
  met(g, m, al, ru, me = 0, mo = 0) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, k = this.P.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(...al, ru); this.K.push(me, mo); this.V.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (g.index) for (const i of g.index.array) this.I.push(i + k); else for (let i = 0; i < p.count; i++) this.I.push(i + k); g.dispose(); return this; }
  boite(w, h, d, r, m, ...o) { return this.met(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m, ...o); }
  tour(profil, m, seg, ...o) { return this.met(new THREE.LatheGeometry(profil.map(q => new THREE.Vector2(...q)), seg), m, ...o); }
  // une plaque aux coins ronds, posée à plat, chanfreinée
  plaque(w, d, e, r, ch, m, ...o) { const s = new THREE.Shape(), a = w / 2 - ch, b = d / 2 - ch, q = Math.max(r - ch, .0005); s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.absarc(a - q, -b + q, q, -Math.PI / 2, 0); s.lineTo(a, b - q); s.absarc(a - q, b - q, q, 0, Math.PI / 2); s.lineTo(-a + q, b); s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); s.lineTo(-a, -b + q); s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(e - 2 * ch, .0002), bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, ch); g.rotateX(-Math.PI / 2); return this.met(g, m, ...o); }
  fini() { const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', this.P, 3); F('normal', this.N, 3); F('bo', this.C, 4); F('uv2', this.K, 2); F('uv', this.V, 2); g.setIndex(this.I); return g; }
}
export function meuble(C = COTES) {
  const L = new Lot(), yT = C.H - C.bE;
  // le plateau, puis le cadre d'acier et les deux colonnes à trois étages
  L.plaque(C.bL, C.bP, C.bE, .018, .0022, M4(C.bx, yT, C.bz), NOIR, .42);
  const e = C.bL / 2 - .27; for (const q of [-1, 1]) L.boite(.045, .04, C.bP * .82, .004, M4(C.bx + q * e, yT - .021, C.bz), ACIER, .46, .5);
  for (const z of [-.055, .055]) L.boite(2 * e, .036, .028, .003, M4(C.bx, yT - .024, C.bz + z), ACIER, .46, .5);
  for (const q of [-1, 1]) { const x = C.bx + q * e, b = .028; let y = b; for (const [w, d, h] of [[.082, .056, .30], [.072, .046, .20], [.062, .036, yT - .04 - b - .50]]) { L.boite(w, h, d, .005, M4(x, y + h / 2, C.bz), ACIER, .38, .55); y += h; }
    L.boite(.078, b, .66, .006, M4(x, b / 2 + .004, C.bz), ACIER, .44, .5); for (const z of [-.28, .28]) L.tour([[0, 0], [.021, 0], [.021, .007], [0, .007]], M4(x, 0, C.bz + z), 18, GOMME, .8); }
  // le boîtier du moteur et la commande qui monte et descend
  L.boite(.20, .045, .095, .008, M4(C.bx - e + .14, yT - .062, C.bz), ACIER, .5, .3); L.boite(.105, .017, .05, .004, M4(C.bx + C.bL / 2 - .16, yT - .0095, C.bz + C.bP / 2 - .022), NOIR, .35);
  // le tabouret : assise ronde, vérin, étoile à cinq branches sur roulettes
  const s = C.assise, z = C.tz; L.tour([[0, s - .075], [.165, s - .075], [.178, s - .070], [.186, s - .055], [.188, s - .034], [.182, s - .014], [.165, s - .003], [.12, s], [0, s]], M4(0, 0, z), 48, CUIR, .46);
  L.tour([[0, s - .092], [.10, s - .092], [.105, s - .075], [0, s - .075]], M4(0, 0, z), 28, ACIER, .5, .4); L.tour([[0, .20], [.0145, .20], [.0145, s - .09], [0, s - .09]], M4(0, 0, z), 20, [.30, .30, .31], .22, 1);
  L.tour([[0, .082], [.026, .082], [.030, .10], [.026, .235], [.020, .245], [0, .245]], M4(0, 0, z), 24, ACIER, .42, .4);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .35, r = .27, c = Math.cos(a), n = Math.sin(a); L.boite(.25, .026, .040, .008, M4(c * .145, .092, z - n * .145, 0, a, -.06), ACIER, .42, .4); L.tour([[0, .055], [.006, .055], [.006, .085], [0, .085]], M4(c * r, 0, z - n * r), 10, ACIER, .4, .6);
    for (const k of [-1, 1]) { const w = new THREE.CylinderGeometry(.026, .026, .017, 20); w.rotateX(Math.PI / 2); L.met(w, M4(c * r + k * .013 * Math.sin(a + .9), .026, z - n * r + k * .013 * Math.cos(a + .9), 0, a + .9, 0), GOMME, .5); } }
  return L.fini();
}
// le portable 16 pouces, aluminium clair : socle, clavier noir, écran ouvert
export function portable(C = COTES) {
  const L = new Lot(), y = C.H, zc = C.pz, w = C.pL, d = C.pP, eb = .0115, el = .0048, zh = zc - d / 2 + .004; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.tour([[0, 0], [.009, 0], [.009, .0018], [0, .0018]], M4(C.px + i * (w / 2 - .028), y, zc + j * (d / 2 - .028)), 14, GOMME, .8);
  L.plaque(w, d, eb, .011, .0016, M4(C.px, y + .0016, zc), ALU, .34, 1); const yp = y + .0016 + eb;
  const cl = new THREE.PlaneGeometry(.284, .118); cl.rotateX(-Math.PI / 2); L.met(cl, M4(C.px, yp + .0003, zc - .042), TOUCHE, .5, 0, 1); const pt = new THREE.PlaneGeometry(.156, .098); pt.rotateX(-Math.PI / 2); L.met(pt, M4(C.px, yp + .0002, zc + .070), ALU.map(v => v * .94), .26, 1, 2);
  for (const q of [-1, 1]) { const g = new THREE.PlaneGeometry(.022, .116); g.rotateX(-Math.PI / 2); L.met(g, M4(C.px + q * .1585, yp + .0003, zc - .042), ALU, .4, 1, 3); }
  const ch = new THREE.CylinderGeometry(.0052, .0052, w * .80, 16); ch.rotateZ(Math.PI / 2); L.met(ch, M4(C.px, yp - .0005, zh), [.03, .03, .032], .4, .6);
  // l'écran tourne autour de sa charnière
  const pli = M4(C.px, yp + .001, zh, Math.PI / 2 - C.ouvre, 0, 0), dal = new THREE.Matrix4().makeRotationX(Math.PI / 2), a = new THREE.Matrix4().multiplyMatrices(pli, new THREE.Matrix4().makeTranslation(0, d / 2, 0)).multiply(dal);
  L.plaque(w, d, el, .011, .0014, new THREE.Matrix4().multiplyMatrices(a, new THREE.Matrix4().makeTranslation(0, -el, 0)), ALU, .34, 1); L.plaque(w - .003, d - .003, .0007, .010, .0002, a, VERRE, .09);
  const W = .3456, H = .2234, img = new THREE.PlaneGeometry(W, H), mi = new THREE.Matrix4().multiplyMatrices(pli, new THREE.Matrix4().makeTranslation(0, d / 2 + .0008, .0010)); img.applyMatrix4(mi);
  const O = new THREE.Vector3(0, 0, 0).applyMatrix4(mi), X = new THREE.Vector3(1, 0, 0).transformDirection(mi), Y = new THREE.Vector3(0, 1, 0).transformDirection(mi), N = new THREE.Vector3(0, 0, 1).transformDirection(mi);
  return { corps: L.fini(), ecran: img, O, X, Y, N, W, H };
}
const tex = (u, m) => { const t = u; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = m; t.needsUpdate = true; return t; };
// il est assis en (x, 0, z), tourné de r, agrandi k fois. Tout est chargé avant de paraître. Renvoie de quoi l'animer
export async function poste(S, x, z, r, k = 1, C = COTES) {
  const [tm, tl, tp, b] = await Promise.all([image('lieu/t/montage.webp'), image('lieu/t/logo-dos.webp'), matiere('nathan', 1), fetch(vers('lieu/nathan.json')).then(q => q.json()).then(j => Uint8Array.from(atob(j.b), c => c.charCodeAt(0)).buffer)]); tex(tm, doigt ? 4 : 16); tex(tl, doigt ? 4 : 16);
  const M = new THREE.Matrix4().makeRotationY(r).scale(new THREE.Vector3(k, k, k)).setPosition(x, 0, z), P = portable(C), v4 = (a, w) => new THREE.Vector4(...a, w);
  const U = { uPos: { value: M.clone().invert() }, uMO: { value: P.O }, uMX: { value: P.X }, uMY: { value: P.Y }, uMN: { value: P.N }, uMW: { value: new THREE.Vector2(P.W / 2, P.H / 2) }, uMC: { value: new THREE.Vector3() }, uBu: { value: new THREE.Vector4(C.bx, C.bz, C.bL / 2, C.bP / 2) }, uBh: { value: C.H }, uFond: { value: .03 }, tMontage: { value: tm }, uClavier: { value: .30 }, uCap: { value: C.caps.map(c => v4(c[0], c[2])) }, uCap2: { value: C.caps.map(c => v4(c[1], 0)) } };
  const pose = (g, f, plus = {}, o = {}) => { const m = S.pose(g, new THREE.ShaderMaterial({ vertexShader: (o.vit ? '#define VIVANT\n' : '') + G.posteV, fragmentShader: f, uniforms: { ...S.US, ...U, ...plus }, side: o.side || THREE.FrontSide })); m.matrixAutoUpdate = false; m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; return m; };
  // le mobilier et le portable, en un seul objet
  const g = new THREE.BufferGeometry(), a = meuble(C), c = P.corps, nb = a.attributes.position.count; for (const n of ['position', 'normal', 'bo', 'uv2', 'uv']) { const A = a.attributes[n], B = c.attributes[n], t = new Float32Array(A.array.length + B.array.length); t.set(A.array); t.set(B.array, A.array.length); g.setAttribute(n, new THREE.BufferAttribute(t, A.itemSize)); } g.setIndex([...a.index.array, ...[...c.index.array].map(i => i + nb)]); pose(g, G.objet(S.n, S.o));
  const E = { uAllu: { value: 0 }, uTete: { value: .3 }, tFilm: { value: null }, uCadre: { value: new THREE.Vector4(0, 0, 1, 1) } }; pose(P.ecran, G.moniteur(S.n, S.o), E);
  const V4 = () => ({ value: new THREE.Vector4() }), A = { uGeste: { value: new THREE.Vector3() }, uBassin: V4(), uJambes: V4(), uPieds: V4(), uDoigts: V4(), uMain: { value: new THREE.Vector2() } }; pose(assis(b), G.tissu(S.n, S.o), { tPeau: { value: tp }, tLogo: { value: tl }, uLogo: { value: new THREE.Vector4(...C.logo) }, uEncre: { value: 1 }, uCorps: { value: new THREE.Vector4(...C.corps) }, ...A }, { vit: 1, side: THREE.DoubleSide });
  vie(A, 0); return S.poste = { U, E, lieu: new THREE.Vector3(x, 1.1 * k, z), vie: (n, joue) => vie(A, n, joue) };
}
// Ses gestes. Une seule partition d'une minute et demie, qui boucle : elle dit quand un doigt frappe, quand la main glisse, quand le talon tombe. L'image et le son la lisent tous les deux, ils ne peuvent pas se décaler
const lisse = x => x * x * x * (x * (x * 6 - 15) + 10), b01 = x => x < 0 ? 0 : x > 1 ? 1 : x, TOUR = 96, TEMPS = .536; // TEMPS : il bat la mesure à 112 à la minute
const tient = (n, per, dec, d, L) => { const q = (n + dec) / per, i = Math.floor(q), f = lisse(b01((q - i) * per / d)), m = L.length, a = L[((i - 1) % m + m) % m], b = L[(i % m + m) % m]; return a + (b - a) * f; };
const fois = (n, per, dec, d) => { const u = (n + dec) % per; return u < d ? Math.sin(Math.PI * u / d) ** 2 : 0; };
const PART = (() => {
  let g = 90210; const r = () => (g = g * 16807 % 2147483647) / 2147483647, T = [], M = [], TG = [], TD = [], S = [], dit = (t, q, f = 1) => S.push({ t: (t + TOUR) % TOUR, q, f });
  const touche = (t, z, f) => { T.push({ t, z }); dit(t, 'touche', f); };
  // il monte : des raccourcis à la main gauche, un passage sur le pavé puis un clic, une phrase tapée, et des silences où il regarde
  for (let n = 1.2; n < TOUR - 7;) { const u = r();
    if (u < .38) for (let k = 1 + (r() * 3 | 0); k--;) { touche(n, r() < .5 ? 0 : 1, .8 + .4 * r()); n += .15 + r() * .24; }
    else if (u < .70) { const d = .45 + r() * .5; M.push({ t: n, d, x: (r() - .5) * .05, z: (r() - .4) * .04 }); dit(n + .04, 'glisse', .7 + .5 * r()); n += d + .07 + r() * .14; T.push({ t: n, z: 3 }); dit(n, 'clic', .85 + .3 * r()); if (r() < .22) { n += .42; T.push({ t: n, z: 3 }); dit(n, 'clic', .8); } n += .25; }
    else if (u < .92) { M.push({ t: n - .28, d: .26, x: -.012, z: -.055 }); for (let k = 4 + (r() * 7 | 0); k--;) { touche(n, r() * 3 | 0, .7 + .5 * r()); n += .09 + r() * .13 + (r() < .16 ? .17 : 0); } }
    n += .45 + r() * r() * 2.8; }
  // le pied : il bat la mesure, puis il s'arrête, et il change de place entre deux
  const bat = (L, t, k) => { for (let i = 0; i < k; i++) { const q = t + i * TEMPS + (r() - .5) * .022; L.push(q); dit(q, 'talon', (.72 + .28 * r()) * (i % 2 ? .8 : 1)); } };
  [[5.7, 9], [29.7, 6], [41.7, 12], [65.7, 7], [77.7, 10]].forEach(([t, k]) => bat(TG, t, k)); [[16.5, 5], [52.4, 7], [84.6, 5]].forEach(([t, k]) => bat(TD, t, k));
  for (let t = 4; t < TOUR; t += 12) { dit(t + .16, 'frotte', .9); dit(t + .67, 'pose'); } for (let t = 10; t < TOUR; t += 16) { dit(t + .16, 'frotte'); dit(t + .67, 'pose', .9); }
  for (let t = 6.2; t < TOUR; t += 9.6) { dit(t + .08, 'tissu'); dit(t + .42, 'siege'); } for (let t = 5.3; t < TOUR; t += 6.4) dit(t + .10, 'jean', .7); for (let t = 3.4; t < TOUR; t += 8) dit(t + .10, 'jean', .6);
  M.sort((a, b) => a.t - b.t); return { T, M, TG, TD, S: S.sort((a, b) => a.t - b.t) };
})();
// le doigt se lève juste avant de frapper, le talon monte puis tombe pile au moment du son
const monte = (m, L, av, h, t = q => q) => { for (const e of L) { const d = t(e) - m; if (d >= 0 && d < av) { const p = 1 - d / av; return h * lisse(b01(p / .58)) * (1 - lisse(b01((p - .72) / .28))); } } return 0; };
let avant = -1;
function vie(A, n, joue) {
  if (calme) return; const m = n % TOUR;
  if (joue && avant >= 0 && n > avant && n - avant < .4) { const a = avant % TOUR; for (const e of PART.S) if (a < m ? e.t > a && e.t <= m : e.t > a || e.t <= m) joue(e.q, e.f); } avant = n;
  // la tête : l'écran, le clavier, un coup d'œil sur le côté
  A.uGeste.value.set(tient(n, 3.7, 1.2, .7, [0, .09, -.05, .02, .13, -.07, .04]) + .012 * Math.sin(n * 1.13), tient(n, 4.3, .4, .85, [.02, .30, .05, -.26, 0, .12, -.10, .40, -.04]) + .018 * Math.sin(n * .71), tient(n, 5.9, 2.2, 1.1, [0, .07, -.05, .02, -.08]));
  // il se recale sur le tabouret : il se soulève à peine, glisse, se redresse ou s'avance
  const r = fois(n, 9.6, 3.4, 1.25); A.uBassin.value.set(tient(n, 9.6, 3.4, 1.2, [0, .020, -.014, .008, -.022]), .017 * r, tient(n, 9.6, 3.4, 1.3, [0, -.085, .05, .10, -.03]), tient(n, 9.6, 3.4, 1.35, [0, .055, -.045, .03, -.06, .015]) + .010 * Math.sin(n * .37));
  // les jambes : le talon bat la mesure, un genou s'ouvre, un pied change de place
  A.uJambes.value.set(monte(m, PART.TG, .44, .034), monte(m, PART.TD, .44, .030), tient(n, 6.4, 1.1, .9, [0, .035, .010, -.020, .045]), tient(n, 8, 4.6, .9, [0, -.018, .040, .012]));
  A.uPieds.value.set(tient(n, 12, 8, .75, [0, .060, -.010, .085]), tient(n, 16, 6, .75, [0, .075, .020, -.015]), .022 * fois(n, 12, 8, .75), .022 * fois(n, 16, 6, .75));
  // les doigts : deux à gauche, un à droite, et l'appui sur le pavé
  const z = k => monte(m, PART.T.filter(e => e.z === k), .12, 1, e => e.t), cl = PART.T.some(e => e.z === 3 && m >= e.t && m - e.t < .16); A.uDoigts.value.set(z(0), z(1), z(2), cl ? 1 : 0);
  let x = 0, y = 0; for (const e of PART.M) { if (e.t > m) break; const f = lisse(b01((m - e.t) / e.d)); x += (e.x - x) * f; y += (e.z - y) * f; } A.uMain.value.set(x, y);
}
// le fichier du personnage : places, matière, triangles, normales et part de peau, ombre propre
function assis(b) {
  const [k, ni] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); let o = 8; const P = new Int16Array(b, o, k * 3); o += k * 6; const u = new Uint16Array(b, o, k * 2); o += k * 4; const I = new Uint16Array(b, o, ni); o += ni * 2; const N = new Int8Array(b, o, k * 4); o += k * 4; const A = new Uint8Array(b, o, k), p = new Float32Array(k * 3), n = new Float32Array(k * 3), f = new Float32Array(k * 2);
  for (let i = 0; i < k; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 3 + j] / 32767 * 1.5; n[i * 3 + j] = N[i * 4 + j] / 127; } f[i * 2] = N[i * 4 + 3] / 127; f[i * 2 + 1] = A[i] / 255; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('uv2', new THREE.BufferAttribute(f, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
