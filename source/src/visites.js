// Chaque page est une visite : des salles, un chemin de caméra, des arrêts. L'unité de temps est la hauteur d'écran défilée.
import * as THREE from 'three';
import { Salle } from './salle.js';
import { Troncon } from './parcours.js';
import { film } from './films.js';
import { entree } from './entree.js';
import { U, vue, borne, doux, mix, F as FIN } from './moteur.js';
import P from './projets.json';
export const LIEU = Object.fromEntries(['nef', 'puits', 'atelier', 'rotonde', 'galerie', 'sortie'].map(i => [i, new Salle(i)]));
const EN = document.documentElement.lang === 'en', ordre = Object.keys(P), boucle = i => film(P[i].pause, P[i].boucle), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const champ = () => { const t = Math.tan((vue.portrait ? 58 : 42) * Math.PI / 360); return { th: t * vue.L / vue.H, tv: t }; };
// un cadre devant un écran : angle vers le centre, recul, hauteur de l'œil, décalage du regard
function cadre(s, { an = .34, d = 11, y = 1.6, o = 1.4, ly = 0, xm = 5.2, plein = .56 }) {
  const { th } = champ(), c = Math.sign(s.x) || 1; if (vue.portrait) { const D = Math.min(s.w / (2 * th) / .97, 14.5), a = .34, x = borne(s.x - c * Math.sin(a) * D * .8, -xm, xm); return [[x, 1.75, s.z + Math.cos(a) * D], [s.x - c * .1, s.y + .05 - .62, s.z]]; }
  const D = Math.max(d, s.w / (2 * th) / plein * .9); return [[borne(s.x - c * Math.sin(an) * D, -xm, xm), y, s.z + Math.cos(an) * D], [s.x - c * o, 2.15 + ly, s.z]];
}
class Visite { constructor(page) { this.page = page; this.tr = []; this.ar = {}; this.max = 0; this.maj = () => {}; } arret(id, t, a = .62, b = .62) { this.ar[id] = { t, a, b }; if (t > this.max) this.max = t; return this; } }
let ent = null;
/* ---------- accueil : dehors, la nef, le puits, la sortie ---------- */
const NEF = ['oakley', 'loewe', 'ndrangetha', 'beymen-ski', 'wz', 'crame'];
const PLANS = [{ an: .30, d: 12.6, y: 1.65, o: 1.5 }, { an: .50, d: 13.6, y: 1.1, o: 2.6 }, { an: .42, d: 9.2, y: 2.0, o: 1.0 }, { an: .36, d: 13.2, y: 1.3, o: 2.3 }, { an: .20, d: 11.6, y: .62, o: 1.3 }, { an: .30, d: 14.2, y: 1.8, o: 3.1 }];
export async function accueil() {
  const N = LIEU.nef, W = LIEU.puits, Z = LIEU.sortie, c0 = -20; await N.charge(NEF.map((id, i) => ({ t: P[id].mot, x: (i % 2 ? -1 : 1) * 2.65 * .5, z: c0 - 17 * i + 4.6, w: 8.2, d: 4.4 })));
  if (!ent) { ent = entree(N); for (let i = 0; i < NEF.length; i++) { const c = i % 2 ? -1 : 1; N.lettres({ texte: `0${i + 1}`, x: -c * 6.5, y: 2.2, z: c0 - 17 * i, n: [c, 0, 0], w: 1.25, h: 1.15 }); } }
  NEF.forEach(id => { N.montre(id, boucle(id)); N.ecrans[id].pid = id; }); N.montre(NEF[0], boucle(NEF[0])); boucle(NEF[0]).image(); boucle(NEF[1]).image();
  const V = new Visite('accueil'), { th } = champ(), por = vue.portrait, Z1 = N.plan.Z1, eN = N.plan.ecrans, dz = Math.min(por ? 30 : 60, Math.max(16.5, 14 / (2 * th) / .84)), T0 = 2.5, DT = 1.85, a = new Troncon(N, 0, 0);
  a.clef(0, [0, .8, dz], [0, por ? 1.6 : 1.2, 0]).clef(1.05, [0, 3.2, 5.2], [0, 3.6, -8]).clef(1.55, [0, 3.68, .2], [.3, 3.2, -14]); V.arret('entree', 0, 1, .42);
  eN.forEach((s, i) => { const c = Math.sign(s.x), t = T0 + DT * i, [p, l] = cadre(s, PLANS[i]); a.clef(t, p, l, s.id); V.arret(s.id, t, .55, .5); const sv = eN[i + 1]; a.clef(t + DT * .53, [-c * 3.25, 1.45, s.z - .2], [sv ? sv.x * .8 : 0, sv ? 2.6 : 3.1, s.z - 16]); });
  const tE = T0 + DT * 5 + 1.95; a.clef(tE, [0, 1.75, Z1 + 16.5], [0, 3.1, Z1], 'clients'); V.arret('clients', tE, .5, .42); const tC = tE + 1.35; a.clef(tC - .42, [0, 3.35, Z1 + 4.6], [0, 3.75, Z1 - 9]).clef(tC, [0, 3.7, Z1], [0, 3.72, Z1 - 14]); a.k[a.k.length - 1].libre = 1; a.t1 = tC; V.tr.push(a);
  // le puits
  const b = new Troncon(W, tC, tC + 5.2), q = x => tC + x; b.clef(q(0), [0, 3.7, 0], [0, 3.72, -14]); b.k[0].libre = 1; b.clef(q(.5), [0, 3.7, -2.4], [0, 4.4, -17]).clef(q(1.25), por ? [0, 3.6, -1.6] : [.9, 4.3, -1.9], por ? [0, 4.2, -17] : [0, 1.5, -17.5], 'garder').clef(q(2.0), [por ? 0 : -2.6, 1.45, por ? -2 : -6.2], [0, 8.2, -33]).clef(q(2.75), [0, 1.5, por ? -1.6 : -6.6], [0, por ? 7.6 : 7.7, -34], 'oeil').clef(q(3.6), [.8, 1.75, -14.4], [.8, 9.5, -20.5]).clef(q(4.3), [1.0, 7.5, -17.2], [.6, 20, -19]).clef(q(5.2), [.2, 22.4, -17.6], [0, 34, -19.6]); V.arret('garder', q(1.25), .5, .45); V.arret('oeil', q(2.75), .55, .5); V.tr.push(b);
  // la sortie
  const cS = new Troncon(Z, q(5.2), q(6.6)); cS.clef(q(5.2), [0, 5.2, -1.6], [0, 9.6, -40]).clef(q(6.4), [por ? 0 : 2.4, 6.2, -2.6], [por ? 0 : -9.5, por ? 6.2 : 5.9, -40], 'fin'); V.arret('fin', q(6.4), .5, 9); V.tr.push(cS); V.max = q(6.4);
  V.plus = Promise.all([W.charge().then(() => prepuits(W)), Z.charge()]);
  V.maj = (t, S) => {
    ent.maj(t, S.ouvre, S.cam.position.z, S.poudre); const z = doux(borne((t - (tE - 2.6)) / 2)), pa = borne((S.cam.position.z - Z1 - 5) / 9); N.US.uCS.value.set(1, .97, .92).multiplyScalar(2.3 * z); N.uLueur.value = z * 2.2; N.uAd.value = pa; N.uTl.value = .55; const pret = W.averse ? 1 : 0; N.uVoir.value = pret; V.portail = pret && t < tC && t > tE - .2 ? { S: W, dy: N.plan.etoile.O[1] - 3.7, dz: Z1 } : null;
    puitsVit(W, t < tC ? .8 : 1); allume(doux(borne((t - tC - 1.7) / .8))); W.ecrans.mikail && (W.ecrans.mikail.eteint = W.ecrans.adem.eteint = 0); FIN.uN.value = t < q(5.2) ? Math.pow(borne((t - q(4.35)) / .8), 1.6) : Math.pow(1 - borne((t - q(5.2)) / .75), 1.6); sortieVit(Z);
    V.limite = pret ? 1e9 : tE; };
  V.proche = t => { let k = 0, d = 1e9; eN.forEach((s, i) => { const e = Math.hypot(0, (t - (T0 + DT * i)) * 9); if (e < d) { d = e; k = i; } }); return [k, d]; };
  return V;
}
let gravures = null;
function prepuits(W) { if (gravures) return; gravures = W.lettres({ lignes: EN ? ['AI PROPOSES.', 'THE EYE', 'DECIDES.'] : ['L’IA', 'PROPOSE.', 'L’ŒIL', 'DÉCIDE.'], x: 0, y: EN ? 9.6 : 10.2, z: -34, n: [0, 0, 1], w: (EN ? 17 : 15.5) * (vue.portrait ? .84 : 1), h: (EN ? 11.6 : 14.4) * (vue.portrait ? .84 : 1), creux: .34 }); W.lettres({ texte: 'NOVA', x: 0, y: 8.6, z: -.9, n: [0, 0, -1], w: 15, h: 4.6 });
  W.montre('mikail', film('media/boucles/ndrangetha.jpg', 'media/boucles/ndrangetha.mp4')); W.montre('adem', film('media/boucles/tea-storm.jpg', 'media/boucles/tea-storm.mp4')); }
const allume = k => { if (gravures) gravures.material.uniforms.uAllume.value = k; };
const puitsVit = (W, k) => { if (!W.US) return; W.US.uCS.value.set(1, .975, .94).multiplyScalar(2.5 * k); W.uLueur.value = 4.5 * k; W.uAd.value = 1; };
const sortieVit = Z => { if (!Z.US) return; Z.US.uCS.value.set(1, .97, .92).multiplyScalar(2.5); Z.uLueur.value = 3.6; Z.uAd.value = 1; Z.uTl.value = 1.2; };
/* ---------- projets : la rotonde ---------- */
export async function projets() {
  const S = LIEU.rotonde, n = ordre.length, a0 = 2 * Math.PI / n; await S.charge(ordre.map((id, i) => { const a = i * a0, r = 12.35; return { t: P[id].mot, x: Math.sin(a) * r, z: -Math.cos(a) * r, w: 5.7, d: 2.5, r: -a }; }));
  ordre.forEach((id, i) => { S.montre('p' + i, boucle(id)); S.ecrans['p' + i].pid = id; }); [0, 1, 2, 12].forEach(i => boucle(ordre[i]).image());
  const V = new Visite('projets'), T0 = 1.1, DT = .95; V.arret('intro', 0, 1, .5); ordre.forEach((id, i) => V.arret(id, T0 + DT * i, .46, .46)); V.max = T0 + DT * (n - 1);
  const { th } = champ(), por = vue.portrait, s = S.plan.ecrans[0], D = por ? s.w / (2 * th) / .97 : Math.max(10.4, s.w / (2 * th) / .47), R = 15.95, off = R - D;
  V.tr.push({ salle: S, t0: 0, t1: 1e9, place(t, p, l) { const u = Math.max(0, (t - T0) / DT), i = Math.floor(u), f = u - i, g = mix(f, doux(f), .82), a = (i + g) * a0, k = doux(borne(t / T0)); const sn = Math.sin(a), cs = -Math.cos(a), o = por ? 0 : 1.55; // le film se décale vers la droite, le texte a sa place
    const tx = Math.cos(a), tz = Math.sin(a); p.set(sn * off - tx * o * .35, por ? 1.7 : 1.62, cs * off - tz * o * .35); l.set(sn * R - tx * o, por ? 1.7 : 2.05, cs * R - tz * o); p.lerp(V3(sn * (off - 7.5), 4.1, cs * (off - 7.5)), (1 - k) * (1 - k)); l.y = mix(por ? 5.6 : -.7, l.y, k); } });
  V.maj = t => { const u = (t - T0) / DT, k = doux(borne(t / T0)); for (let i = 0; i < n; i++) { let d = Math.abs(u - i); d = Math.min(d, n - d); S.ecrans['p' + i].eteint = mix(.8, .20 + .80 * Math.exp(-d * d * 3.2), k); } S.US.uCS.value.set(1, .97, .92).multiplyScalar(.9); S.uLueur.value = 1.7; S.uAd.value = 1; FIN.uN.value = 0; }; V.proche = t => [Math.round(Math.max(0, (t - T0) / DT)) % 7, 3]; V.portee = 40; V.film = 0; return V;
}
/* ---------- les images d'un projet : la galerie ---------- */
export async function galerie(id) {
  const S = LIEU.galerie, p = P[id], im = p.paires.length ? p.paires : p.im.slice(0, 12); await S.charge([{ t: '', x: 0, z: -11.4, w: 8.6, d: 3.6 }]); S.repeint([p.mot]); const fl = p.boucle ? boucle(id) : film(p.aff); S.montre('film', fl); S.ecrans.film.pid = p.film ? id : null; fl.image();
  const ids = ordre.filter(i => P[i].im.length || P[i].paires.length), suite = ids[(ids.indexOf(id) + 1) % ids.length];
  for (let i = 0; i < 12; i++) { const E = S.ecrans['i' + i], u = im[i]; E.coupe.value = -1; E.f2 = null; E.pid = E.va = null; E.grand = 0; if (i === im.length) { const f = P[suite].boucle ? boucle(suite) : film(P[suite].aff); S.montre('i' + i, f); E.va = '#images-' + suite; continue; } if (!u) { S.montre('i' + i, null); E.f = null; E.m.visible = false; continue; } if (p.paires.length) { S.montre('i' + i, film(`media/paires/${u}-fini.jpg`), { f2: film(`media/paires/${u}-brut.jpg`) }); E.coupe.value = .5; film(`media/paires/${u}-brut.jpg`).image(); } else S.montre('i' + i, film(u)); E.m.visible = true; E.grand = 1; if (i < 2) E.f.image(); }
  const V = new Visite('galerie'), a = new Troncon(S, 0, 1e9), { th } = champ(), por = vue.portrait, e0 = S.plan.ecrans.find(e => e.id === 'film'), d0 = por ? 7.4 / (2 * th) / .97 : Math.max(10.2, 7.4 / (2 * th) / .56); V.id = id; V.nb = im.length;
  a.clef(0, [por ? 0 : 1.1, 1.6, e0.z + Math.min(d0, 15.6)], [por ? 0 : -1.0, por ? 1.7 : 2.0, e0.z], 'g0'); V.arret('g0', 0, 1, .5); a.clef(.85, [4.75, 1.5, e0.z + 1.5], [1.6, 2.1, -30]);
  im.forEach((u, i) => { const s = S.plan.ecrans.find(e => e.id === 'i' + i), c = Math.sign(s.x), t = 1.75 + i * .95; if (por) { const D = Math.min(11, s.w / (2 * th) / .97); a.clef(t, [c * 1.35, 1.7, s.z + D], [s.x - c * .1, 1.75, s.z], 'g' + (i + 1)); } else { const D = Math.min(6.8, Math.max(5.6, s.w / (2 * th) / .66)); a.clef(t, [borne(s.x - c * Math.sin(.42) * D, -4.6, 4.6), 1.55 + (i % 3) * .14, s.z + Math.cos(.42) * D], [s.x - c * .75, 1.95, s.z], 'g' + (i + 1)); } V.arret('g' + (i + 1), t, .47, .47); });
  const t = 1.75 + im.length * .95 + .05, sf = S.plan.ecrans.find(e => e.id === 'i' + im.length); if (sf) { const c = Math.sign(sf.x); a.clef(t, por ? [c * 1.35, 1.7, sf.z + Math.min(11, sf.w / (2 * th) / .97)] : [borne(sf.x - c * 2.9, -4.6, 4.6), 1.6, sf.z + 6.3], [por ? sf.x - c * .1 : sf.x - c * .9, por ? 1.2 : 1.75, sf.z], 'g-fin'); } else a.clef(t, [0, 1.6, S.plan.Z1 + 13.5], [por ? 0 : -1.6, 3.0, S.plan.Z1], 'g-fin'); V.arret('g-fin', t, .5, 9); V.max = t; V.tr.push(a);
  V.maj = (t, X) => { S.US.uCS.value.set(1, .97, .92).multiplyScalar(1.6); S.uLueur.value = 1.9; S.uAd.value = 1; S.uTl.value = .6; FIN.uN.value = 0; if (p.paires.length) for (let i = 0; i < im.length; i++) { const E = S.ecrans['i' + i], v = X.souris && !X.doigt ? borne(.5 + X.mx * .62) : .5 + .44 * Math.sin(X.now * .55 + i); E.coupe.value += (v - E.coupe.value) * .09; } }; V.proche = t => [Math.round(t) % 7, 3]; return V;
}
/* ---------- services : l'atelier ---------- */
export async function services() {
  const S = LIEU.atelier, et = S.plan ? S.plan.etapes : [-103.5, -109.5, -115.5, -121.5, -127.5, -133.5], xs = [-1.5, 1.5, -1.5, 1.5, -1.5, 1.5]; const M = EN ? ['AI', 'VFX', 'POST', 'LOOK', 'SHOOT'] : ['IA', 'VFX', 'MONTAGE', 'LOOK', 'TOURNAGE'];
  await S.charge([{ t: M[0], x: 1.3, z: -14.6, w: 6.4, d: 3.6 }, { t: M[1], x: -1.3, z: -32.6, w: 6.4, d: 3.6 }, { t: M[2], x: -.9, z: -50.4, w: 6.2, d: 3.4 }, { t: M[3], x: 0, z: -69.3, w: 6.2, d: 3.6 }, { t: M[4], x: 1.3, z: -86.6, w: 6.4, d: 3.6 }, ...et.map((z, i) => ({ t: String(i + 1), x: xs[i], z, w: 3.0, d: 3.5 }))]);
  const q = (i, v, r) => { const f = film(i, v); if (r) f.ratio = r; return f; }; S.montre('campagne', boucle('beymen-ski')); S.ecrans.campagne.pid = 'beymen-ski'; [['media/beymen-ski/05-960.jpg'], ['media/beymen-ski/04-960.jpg'], ['media/beymen-ski/02-960.jpg']].forEach(([u], i) => S.montre('still' + i, q(u, null, 1.5 / 2.6667))); S.montre('vfx', q('media/paires/feu-fini.jpg'), { f2: q('media/paires/feu-brut.jpg') }); S.ecrans.vfx.coupe.value = .5; q('media/paires/feu-brut.jpg').image();
  for (let i = 0; i < 7; i++) S.montre('plan' + i, q(`media/boucles/plan-${i}.jpg`)); ['media/beymen/02-960.jpg', 'media/beymen/06-960.jpg', 'media/beymen/11-960.jpg'].forEach((u, i) => S.montre('univers' + i, q(u, null, .8))); S.montre('tournage', boucle('back')); S.ecrans.tournage.pid = 'back'; S.ecrans.campagne.f.image();
  const V = new Visite('services'), a = new Troncon(S, 0, 1e9), por = vue.portrait, E = id => S.plan.ecrans.find(e => e.id === id), { th } = champ(), xm = 4.4; const ids = ['campagnes-ia', 'clips-vfx', 'postproduction', 'direction-artistique', 'tournage'], t = i => 1.5 + i * 1.75;
  a.clef(0, [0, 1.5, -2.4], [por ? 0 : .5, por ? 1.9 : 2.2, -19], 'intro'); V.arret('intro', 0, 1, .5); let k = cadre(E('campagne'), { an: .40, d: 10.6, y: 1.5, o: 2.1, xm }); a.clef(t(0), ...k, ids[0]).clef(t(0) + .9, [-2.2, 1.45, -22.4 + 3.2], [-1.4, 2.0, -37]); if (!por) a.k[a.k.length - 1].p.set(-.9, 1.45, -20.5);
  k = cadre(E('vfx'), { an: .34, d: 9.6, y: 1.35, o: 1.4, xm }); a.clef(t(1), ...k, ids[1]).clef(t(1) + .9, [2.7, 1.5, -38], [1.4, 2.0, -54]); a.clef(t(2), por ? [-1.2, 1.7, -43.6] : [-3.3, 1.55, -47.4], por ? [1.7, 1.3, -54.4] : [.6, 1.95, -54.4], ids[2]).clef(t(2) + .9, [-3.2, 1.5, -57.2], [-.6, 2.0, -72]);
  a.clef(t(3), [0, 1.55, por ? -60.4 : Math.max(-65.4, -74 + 8.6)], [por ? 0 : -1.1, por ? 1.5 : 2.0, -74], ids[3]).clef(t(3) + .78, [por ? -1.9 : -1.85, 1.5, -72.3], [-.4, 2.0, -88]); if (!por) a.k[a.k.length - 1].p.x = -1.78; k = cadre(E('tournage'), { an: .34, d: 10, y: 1.7, o: 1.6, xm }); a.clef(t(4), ...k, ids[4]).clef(t(4) + .9, [-2.6, 1.7, -91.4], [-.6, 1.4, -106]); ids.forEach((id, i) => V.arret(id, t(i), .55, .5));
  const tD = t(4) + 1.75, et_ = []; a.clef(tD, [0, 2.0, -95.6], [0, 1.5, -112], 'deroule'); V.arret('deroule', tD, .5, .34); et.forEach((z, i) => { const u = tD + .95 + i * .72; a.clef(u, [xs[i] - (por ? 0 : 1.9), 2.1, z + (por ? 7.4 : 6.0)], [xs[i] - (por ? 0 : 1.6), por ? -1.6 : .3, z - 3], 'e' + (i + 1)); et_.push([u, xs[i], z]); V.arret('etape' + (i + 1), u, .36, .36); });
  const tF = tD + .95 + 6 * .72 + .3; a.clef(tF, [0, 1.6, -137.5 + (por ? 4.5 : 0)], [por ? 0 : -2.7, por ? 2.2 : 3.5, -146], 'fin'); V.arret('fin', tF, .45, 9); V.max = tF; V.tr.push(a);
  V.maj = (u, X) => { let im = 0, dm = 9; et_.forEach((q, i) => { const d = Math.abs(q[0] - u); if (d < dm) { dm = d; im = i; } }); U.uSpot.value.set(et_[im][1], 5.75, et_[im][2], 1.5 * (1 - doux(borne((dm - .16) / .2)))); const e = doux(borne((u - tD + 1.2) / 1.6)); S.US.uCS.value.set(1, .97, .92).multiplyScalar(.25 + 2.6 * e); S.uLueur.value = 1.2 + 2.2 * e; S.uAd.value = 1; S.uTl.value = .4 + .8 * e; FIN.uN.value = 0; const v = S.ecrans.vfx, cv = X.souris && !X.doigt ? borne(.5 + X.mx * .62) : .5 + .44 * Math.sin(X.now * .6); v.coupe.value += (cv - v.coupe.value) * .09;
    for (let i = 0; i < 7; i++) { const f = (X.now * 1.15 + 7 - i) % 7, d = Math.min(f, 7 - f); S.ecrans['plan' + i].eteint = .26 + .95 * Math.exp(-d * d * 2.2); } const w = doux(borne((u - t(3) + .5) / .55)); S.ecrans.univers0.eteint = 1 - .93 * w; S.ecrans.univers2.eteint = 1 - .93 * w; S.ecrans.univers1.eteint = 1 + .12 * w; }; V.proche = u => [Math.round(u / 1.75) % 7, 4]; return V;
}
/* ---------- studio : le puits ---------- */
export async function studio() {
  const W = LIEU.puits; await W.charge(); prepuits(W); const V = new Visite('studio'), a = new Troncon(W, 0, 1e9), por = vue.portrait, E = id => W.plan.ecrans.find(e => e.id === id), { th } = champ(); W.ecrans.mikail.f.image();
  a.clef(0, por ? [0, 3.6, -1.6] : [.4, 4.6, -1.7], por ? [0, 3.0, -17] : [-2.9, 1.7, -17.5], 'intro'); V.arret('intro', 0, 1, .55); a.clef(1.5, [por ? 0 : -1.2, 1.5, por ? -1.6 : -6.4], [por ? 0 : -1.6, por ? 7.6 : 7.9, -34], 'oeil'); V.arret('oeil', 1.5, .55, .5);
  for (const [id, t] of [['mikail', 3.5], ['adem', 5.3]]) { const s = E(id), c = Math.sign(s.x), D = por ? s.w / (2 * th) / .97 : Math.max(9, s.w / (2 * th) / .5), n = V3(Math.sin(s.r), 0, Math.cos(s.r)), t3 = V3(Math.cos(s.r), 0, -Math.sin(s.r)), an = 0; const p = V3(s.x, 0, s.z).addScaledVector(n, D); const k = por ? 0 : -2.3; a.clef(t, [borne(p.x, -8, 8), 1.6, Math.max(p.z, -29)], [s.x + t3.x * k, por ? 1.15 : 2.0, s.z + t3.z * k], id); V.arret(id, t, .5, .5); }
  a.k.splice(2, 0, { t: 2.5, p: V3(5.4, 1.5, -13), l: V3(-3, 3.2, -9), a: null }); a.clef(6.2, [2.2, 1.6, -13], [0, 9, -30]).clef(7.1, por ? [0, 1.5, -13.2] : [-.6, 1.5, -11.2], por ? [0, 24, -19.6] : [-4.6, 24, -17.8], 'fin'); V.arret('fin', 7.1, .5, 9); V.max = 7.1; V.tr.push(a);
  V.maj = t => { puitsVit(W, 1); allume(doux(borne((t - .55) / .8))); const m = borne(1.4 - Math.abs(t - 3.5) * .9), d = borne(1.4 - Math.abs(t - 5.3) * .9); W.ecrans.mikail.eteint = Math.min(1, m); W.ecrans.adem.eteint = Math.min(1, d); FIN.uN.value = 0; }; V.proche = t => [Math.round(t) % 7, 5]; V.eau = 1; return V;
}
/* ---------- contact : la sortie ---------- */
export async function contact() { const Z = LIEU.sortie; await Z.charge(); const V = new Visite('contact'), a = new Troncon(Z, 0, 1e9), por = vue.portrait; a.clef(0, por ? [0, 6.0, -2.4] : [3.4, 6.2, -2.8], por ? [0, 3.8, -40] : [-9.6, 5.9, -40], 'contact').clef(1, por ? [0, 6, -4.6] : [3, 6.3, -7], por ? [0, 4, -40] : [-9, 6, -40]); V.arret('contact', 0, 9, 9); V.tr.push(a); V.max = 0; V.libre = 1; V.maj = () => { sortieVit(Z); FIN.uN.value = 0; }; V.proche = () => [0, 6]; return V; }
