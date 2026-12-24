// Chaque page est une visite : des salles, un chemin de caméra, des arrêts. L'unité de temps est la hauteur d'écran défilée.
import * as THREE from 'three';
import { Salle } from './salle.js';
import { Troncon } from './parcours.js';
import { film } from './films.js';
import { entree } from './entree.js';
import { R as GL, U, vue, doigt, BASE, borne, doux, mix, F as FIN } from './moteur.js';
import { son } from './son.js';
import P from './projets.json';
import C from './campagnes.json';
import A from './planche.json';
export const LIEU = Object.fromEntries(['nef', 'puits', 'atelier', 'rotonde', 'galerie', 'sortie'].map(i => [i, new Salle(i)]));
const EN = document.documentElement.lang === 'en', ordre = Object.keys(P); const net = !doigt && !(navigator.connection && navigator.connection.saveData); // sur ordinateur : le film dans sa version la plus fine
export const boucle = i => film(P[i].pause, net && P[i].film || P[i].boucle); const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const champ = () => { const t = Math.tan((vue.portrait ? 58 : 42) * Math.PI / 360); return { th: t * vue.L / vue.H, tv: t }; };
// un cadre devant un écran : angle vers le centre, recul, hauteur de l'œil, décalage du regard
function cadre(s, { an = .34, d = 11, y = 1.6, o = 1.4, ly = 0, xm = 5.2, plein = .56 }) {
  const { th } = champ(), c = Math.sign(s.x) || 1; if (vue.portrait) { const D = Math.min(s.w / (2 * th) / .97, 14.5), a = .34, x = borne(s.x - c * Math.sin(a) * D * .8, -xm, xm); return [[x, 1.75, s.z + Math.cos(a) * D], [s.x - c * .1, s.y + .05 - .62, s.z]]; }
  const D = Math.max(d, s.w / (2 * th) / plein * .9); return [[borne(s.x - c * Math.sin(an) * D, -xm, xm), y, s.z + Math.cos(an) * D], [s.x - c * o, 2.15 + ly, s.z]];
}
class Visite { constructor(page) { this.page = page; this.tr = []; this.ar = {}; this.max = 0; this.maj = () => {}; this.calme = () => 1; } arret(id, t, a = .62, b = .62) { this.ar[id] = { t, a, b }; if (t > this.max) this.max = t; return this; } }
let ent = null;
const eclaireMot = (S, i, k, plein = 1) => { const m = S.uMotE.value[i]; m.set(plein * doux(borne(k * 2.2)), 1.05 * borne(k * 1.15)); };
const pres = (t, t0, avant, apres) => { const e = t - t0; return e < 0 ? borne(1 + e / avant) : borne(1 - (e - .30) / apres); };

/* ---------- accueil : dehors, la nef, le puits, la sortie ---------- */
const NEF = ['oakley', 'loewe', 'ndrangetha', 'beymen-ski', 'wz', 'crame'];
const PLANS = [{ an: .30, d: 12.6, y: 1.65, o: 1.5 }, { an: .50, d: 13.6, y: 1.1, o: 2.6 }, { an: .36, d: 12.4, y: 1.8, o: 1.9 }, { an: .36, d: 13.2, y: 1.3, o: 2.3 }, { an: .20, d: 11.6, y: .62, o: 1.3 }, { an: .30, d: 14.2, y: 1.8, o: 3.1 }];
const ROUE = { pas: .24, n: 16 }; // n : le nombre de noms de la page (CLIENTS dans contenu.py)
export async function accueil() {
  const N = LIEU.nef, W = LIEU.puits, Z = LIEU.sortie, c0 = -20; await N.charge(NEF.map((id, i) => ({ t: P[id].mot, x: i % 2 ? 1.5 : 1.9, z: c0 - 17 * i + 4.6, w: 7.6, d: 4.1 })));
  if (!ent) { ent = entree(N); for (let i = 0; i < NEF.length; i++) { const c = i % 2 ? -1 : 1; N.lettres({ texte: `0${i + 1}`, x: -c * 6.54, y: 2.2, z: c0 - 17 * i, n: [c, 0, 0], w: 1.25, h: 1.15 }); } }
  NEF.forEach(id => { N.montre(id, boucle(id)); N.ecrans[id].pid = id; }); boucle(NEF[0]).image(); boucle(NEF[1]).image();
  const V = new Visite('accueil'), { th, tv } = champ(), por = vue.portrait, Z1 = N.plan.Z1, eN = N.plan.ecrans, dz = Math.min(por ? 30 : 60, Math.max(16.5, 14 / (2 * th) / .84)), T0 = 2.4, DT = 1.6, a = new Troncon(N, 0, 0);
  ent.F.uChamp.value.set(th, tv, dz); ent.F.uPx.value = vue.dpr;
  // l'étoile est au centre exact de l'image, et on la traverse en son milieu
  a.clef(0, [0, .72, dz], [0, por ? 3.0 : 3.7, 0]).clef(.62, [0, 2.3, dz * .44], [0, 3.7, 0]).clef(1.12, [0, 3.62, 4.2], [0, 3.7, -8]).clef(1.55, [0, 3.7, .1], [.2, 3.3, -14]); V.arret('entree', 0, 1, .42);
  eN.forEach((s, i) => { const c = Math.sign(s.x), t = T0 + DT * i, [p, l] = cadre(s, PLANS[i]); a.clef(t, p, l, s.id); V.arret(s.id, t, .5, .45); const sv = eN[i + 1]; a.clef(t + DT * .53, [-c * 3.25, 1.45, s.z - .2], [sv ? sv.x * .8 : 0, sv ? 2.6 : 3.1, s.z - 16]); });
  // les noms : on s'arrête devant l'étoile, la roue tourne, l'étoile prend le film et la lumière de chaque client
  const tE = T0 + DT * 5 + 1.8, tF = tE + ROUE.pas * (ROUE.n - 1), tC = tF + 1.5; a.clef(tE, [0, 1.75, Z1 + (por ? 16.8 : 15.4)], [0, por ? 3.7 : 3.72, Z1], 'clients').clef(tF, [0, 1.95, Z1 + (por ? 14.8 : 12.6)], [0, por ? 3.7 : 3.72, Z1], 'clients2'); V.arret('clients', tE, .5, ROUE.pas * (ROUE.n - 1) + .34);
  a.clef(tC - .55, [0, 3.3, Z1 + 5.4], [0, 3.7, Z1 - 4]).clef(tC, [0, 3.7, Z1], [0, 3.68, Z1 - 14]); a.k[a.k.length - 1].libre = 1; a.t1 = tC; V.tr.push(a); V.roue = { t: tE, pas: ROUE.pas, n: ROUE.n, u: -3, v: 0, k: 0, h: 0, x: -tE / ROUE.pas, s: 0, th: 0 };
  // le puits : on avance toujours, on ne recule jamais, puis on monte droit dans l'étoile du plafond
  const b = new Troncon(W, tC, tC + 5.6), q = x => tC + x, O = W.plan ? W.plan.etoile.O : [0, 24, -17.5], sous = y => [0, y, O[2] + (O[1] - y) * .115];
  b.clef(q(0), [0, 3.7, 0], [0, 3.68, -14]); b.k[0].libre = 1; b.clef(q(.62), [0, 4.1, -2.0], [0, 1.9, -17.5]).clef(q(1.35), por ? [0, 4.6, -2.6] : [0, 4.9, -3.2], por ? [0, 1.2, -17.5] : [0, .35, -17.5], 'garder').clef(q(2.15), [0, 2.6, -5.0], [0, 5.6, -33]).clef(q(2.9), [0, 1.5, por ? -3.4 : -6.6], [0, por ? 7.6 : 7.9, -34], 'oeil').clef(q(3.75), [0, 2.3, -11.4], [0, 17.5, -22]).clef(q(4.55), sous(9.5), O).clef(q(5.6), sous(23.9), O); b.k[b.k.length - 1].libre = 1; V.arret('garder', q(1.35), .5, .45); V.arret('oeil', q(2.9), .55, .5); V.tr.push(b);
  // la sortie : on ressort face à l'étoile suivante, centrée elle aussi
  const cS = new Troncon(Z, q(5.6), q(7.2)); cS.clef(q(5.6), [0, 5.4, -1.3], [0, 11.6, -46]).clef(q(5.95), [0, 5.7, -1.7], [0, 11.0, -46]).clef(q(7.0), [por ? 0 : 2.4, 6.2, -2.6], [por ? 0 : -9.5, por ? 6.2 : 5.9, -40], 'fin'); V.arret('fin', q(7.0), .5, 9); V.tr.push(cS); V.max = q(7.0);
  V.plus = Promise.all([W.charge().then(() => prepuits(W)), Z.charge()]).then(() => N.installe()).then(() => film(P.nounou.pause, P.nounou.boucle).image());
  // la souris ne décentre pas l'image pendant l'intro et les trois traversées
  V.calme = (t, X) => { const c = (t0, l) => doux(borne(Math.abs(t - t0) / l)); return Math.min(X.ouvre < 6 ? 0 : borne((X.ouvre - 6) / 2.5), c(1.3, .8) , c(tC, .9), t > q(3.9) && t < q(5.6) ? 0 : 1, t >= q(5.6) ? doux(borne((t - q(5.9)) / .8)) : 1, t > q(3.2) && t <= q(3.9) ? 1 - doux((t - q(3.2)) / .7) : 1); };
  const blanc = new THREE.Vector3(1, .97, .92), teinte = blanc.clone(), cible = new THREE.Vector3(); let imF = 0, cour = null, mac = 0, ouie = false; const oreille = new THREE.Vector3();
  V.maj = (t, X) => {
    ent.F.uPx.value = vue.dpr; ent.maj(t, X.ouvre, X.cam.position.z, X.poudre, X); eN.forEach((s, i) => eclaireMot(N, i, pres(t, T0 + DT * i, .7, .5), .62));
    // l'étoile du fond : blanche et calme pour un nom, remplie par le film quand on a les images
    const R = V.roue, dans = borne((t - tE + .5) / .4) * (1 - borne((t - tF - .35) / .5)), id = V.clients && dans > .02 ? V.clients[((Math.round(R.u) % R.n) + R.n) % R.n] : null, f = id ? film(P[id].pause, P[id].boucle) : null, mf = N.fond.material.uniforms;
    if (f) { f.image(); if (cour !== f) { if (cour) cour.pause(); cour = f; } f.vuA = performance.now(); if (Math.abs(R.v) > .3 || R.fi !== f) { R.fi = f; R.po = X.now; } if (!X.fixe && (doigt ? X.now - Math.max(R.po, (R.vif || 0) / 1000) > .7 : Math.abs(R.v) < .8)) f.joue(); mf.tFilm.value = f.tex.value; mf.uCadre.value.copy(f.cadre.value); const c = f.cadre.value, ra = f.ratio || 16 / 9; if (ra < 16 / 9) { const k = c.w * ra / (16 / 9); mf.uCadre.value.set(c.x, c.y + (c.w - k) * .5, c.z, k); } } else if (cour && imF < .02) { cour.pause(); cour = null; }
    // les images des clients arrivent une par une avant les noms, déjà sur la carte graphique. Sur téléphone, le film d'un nom ne démarre que quand la roue s'est posée : aucun lecteur n'est créé pendant qu'on défile
    if (!X.fixe && V.clients && t > tE - 5.2 && t < tF && X.now - (R.pr || 0) > .25) { const q = [...V.clients.slice(-3), ...V.clients].find(q => q && !film(P[q].pause, P[q].boucle).monte); if (q) { R.pr = X.now; const g = film(P[q].pause, P[q].boucle); g.monte = true; g.image().then(() => g.ti && GL.initTexture(g.ti)); } }
    const dt = X.fixe ? 9 : .016; imF += ((f && dans > .3 ? 1 : 0) - imF) * (1 - Math.exp(-dt * 6)); mf.uImage.value = imF * dans; N.fondFilm = f; cible.copy(blanc); if (f && dans > .3) { cible.copy(f.coul).multiplyScalar(1.5); } teinte.lerp(cible, 1 - Math.exp(-dt * 5));
    const z = doux(borne((t - (tE - 2.6)) / 2)), pa = borne((X.cam.position.z - Z1 - 5) / 9), force = mix(1, 1.15, dans); N.US.uCS.value.copy(teinte).multiplyScalar(2.0 * z * force); N.uLueur.value = z * mix(1.7, .30, dans); N.uAd.value = Math.max(pa, dans); N.uTl.value = .42; const pret = W.averse ? 1 : 0; N.uVoir.value = pret * (1 - dans); V.portail = pret && t < tC && t > tF + .1 ? { S: W, dy: N.plan.etoile.O[1] - 3.7, dz: Z1 } : null;
    // le portable, au fond de la salle : le clip en cours de montage, sa lumière, la tête de lecture. Sur téléphone il est trop petit pour charger la vidéo : une image suffit
    const Q = N.poste; if (Q) { const m = film(P.nounou.pause, P.nounou.boucle), vu = t > tE - 2.6 && t < tF + .3, e = Q.E; if (vu) { m.image(); if (!doigt) { m.vuA = performance.now(); if (!X.fixe) m.joue(); } mac = 1; } else if (mac) { mac = 0; if (f !== m) m.pause(); }
      const v = m.pret && m.v, L = v ? v.videoWidth : m.im ? m.im.width : 0, H = v ? v.videoHeight : m.im ? m.im.height : 1, k = L ? L / H / 1.531 : 1; k < 1 ? e.uCadre.value.set(0, (1 - k) / 2, 1, k) : e.uCadre.value.set((1 - 1 / k) / 2, 0, 1 / k, 1); e.tFilm.value = m.tex.value; const al = vu ? doux(borne((t - tE + 2.5) / .5)) : 0; e.uAllu.value = al * 1.05; e.uTete.value = v && v.duration ? v.currentTime / v.duration : (X.now / 25 + .31) % 1;
      Q.U.uMC.value.copy(m.coul).multiplyScalar(.8).addScalar(.18).multiplyScalar(al); Q.U.uFond.value = .05; 
      // ses bruits : plus forts et plus clairs quand on approche, du côté où on le voit, en retrait sous les noms
      { const c = X.cam, d = c.position.distanceTo(Q.lieu), k = t > tE - 2.6 && t < tF + .3 ? borne((t - tE + 2.6) / .7) * borne((tF + .3 - t) / .4) * Math.min(1, Math.pow(9.5 / d, 1.15)) * mix(1, .4, dans) : 0; if (k > 0 || ouie) son.poste(k, borne(oreille.copy(Q.lieu).applyMatrix4(c.matrixWorldInverse).x / d * 1.25, -.8, .8), mix(5800, 2200, borne((d - 9) / 20))); ouie = k > 0; }
      Q.vie(X.now, ouie && !X.fixe ? son.geste : null); }
    FIN.uSo.value = doux(dans); puitsVit(W, t < tC ? .8 : 1); allume(doux(borne((t - tC - 1.75) / .8)) + doux(borne((t - tC - 2.4) / .45))); W.ecrans.mikail && (W.ecrans.mikail.eteint = W.ecrans.adem.eteint = 0); FIN.uN.value = 0; sortieVit(Z, X);
    // l'étoile du plafond s'éteint quand on arrive dessus, on passe dans le noir, puis celle de l'escalier s'allume et son faisceau descend
    if (t > q(3.9) && t < q(5.6) && W.US) { const s = doux(borne((t - q(4.35)) / .85)); W.US.uCS.value.multiplyScalar(1 - s); W.uAd.value = 1 - doux(borne((t - q(4.3)) / .95)); W.uLueur.value *= 1 - .35 * s; }
    if (t >= q(5.6) && Z.US) { Z.uLueur.value *= doux(borne((t - q(5.66)) / .42)); Z.uTl.value *= doux(borne((t - q(5.66)) / .5)); Z.US.uCS.value.multiplyScalar(doux(borne((t - q(5.85)) / .65))); }
    V.limite = pret ? 1e9 : tF + .3; };
  V.proche = t => { let k = 0, d = 1e9; eN.forEach((s, i) => { const e = Math.hypot(0, (t - (T0 + DT * i)) * 9); if (e < d) { d = e; k = i; } }); return [k, d]; };
  return V;
}
let gravures = null;
function prepuits(W) { if (gravures) return; gravures = W.lettres({ lignes: EN ? ['AI PROPOSES', 'THE EYE', 'DECIDES'] : ['L’IA', 'PROPOSE', 'L’ŒIL', 'DÉCIDE'], x: 0, y: EN ? 9.6 : 10.2, z: -34, n: [0, 0, 1], w: (EN ? 17 : 15.5) * (vue.portrait ? .84 : 1), h: (EN ? 11.6 : 14.4) * (vue.portrait ? .84 : 1), creux: .28 }); gravures.material.uniforms.uGroupe.value = EN ? 1 / 3 : .5; W.lettres({ texte: 'NOVA', x: 0, y: 8.6, z: -.9, n: [0, 0, -1], w: 15, h: 4.6 });
  W.montre('mikail', film('media/entiers/effets.jpg', 'media/entiers/effets.mp4')); // les effets des clips, l'un après l'autre
  W.montre('adem', boucle('tea-storm')); }
const allume = k => { if (gravures) gravures.material.uniforms.uAllume.value = k; };
const puitsVit = (W, k) => { if (!W.US) return; W.US.uCS.value.set(1, .975, .94).multiplyScalar(2.2 * k); W.uLueur.value = 2.6 * k; W.uAd.value = 1; };
// dans l'escalier, le faisceau cherche sa direction : il balance lentement et suit la souris
const sortieVit = (Z, X) => { if (!Z.US) return; const n = X ? X.now : 0, a = .17 * Math.sin(n * .21) + .05 * Math.sin(n * .47 + 1.3) + (X ? X.sx * .34 : 0), h = -.313; Z.US.uDB.value.set(a, h, .95).normalize(); Z.US.uCS.value.set(1, .97, .92).multiplyScalar(2.1); Z.uLueur.value = 2.1; Z.uAd.value = 1; Z.uTl.value = .8; };
/* ---------- projets : la rotonde ---------- */
export async function projets() {
  const S = LIEU.rotonde, n = ordre.length, a0 = 2 * Math.PI / n, RM = 4.19 / Math.tan(Math.PI / n); // le rayon suit le nombre de films, comme dans lieu.py
  await S.charge(ordre.map((id, i) => { const a = i * a0, r = RM - 4.65; return { t: P[id].mot, x: Math.sin(a) * r, z: -Math.cos(a) * r, w: 5.7, d: 2.5, r: -a }; }));
  ordre.forEach((id, i) => { S.montre('p' + i, boucle(id)); S.ecrans['p' + i].pid = id; }); [0, 1, 2, n - 1].forEach(i => boucle(ordre[i]).image());
  const V = new Visite('projets'), T0 = 1.1, DT = .95; V.arret('intro', 0, 1, .5); ordre.forEach((id, i) => V.arret(id, T0 + DT * i, .46, .46)); V.max = T0 + DT * (n - 1);
  const { th } = champ(), por = vue.portrait, s = S.plan.ecrans[0], D = por ? s.w / (2 * th) / .97 : Math.max(10.4, s.w / (2 * th) / .47), R = RM - 1.05, off = R - D;
  V.tr.push({ salle: S, t0: 0, t1: 1e9, place(t, p, l) { const u = Math.max(0, (t - T0) / DT), i = Math.floor(u), f = u - i, g = mix(f, doux(f), .82), a = (i + g) * a0, k = doux(borne(t / T0)); const sn = Math.sin(a), cs = -Math.cos(a), o = por ? 0 : 1.55; // le film se décale vers la droite, le texte a sa place
    const tx = Math.cos(a), tz = Math.sin(a); p.set(sn * off - tx * o * .35, por ? 1.7 : 1.62, cs * off - tz * o * .35); l.set(sn * R - tx * o, por ? 1.7 : 2.05, cs * R - tz * o); p.lerp(V3(sn * (off - 7.5), 4.1, cs * (off - 7.5)), (1 - k) * (1 - k)); l.y = mix(por ? 5.6 : -.7, l.y, k); } });
  V.maj = t => { const u = (t - T0) / DT, k = doux(borne(t / T0)); for (let i = 0; i < n; i++) { let d = Math.abs(u - i); d = Math.min(d, n - d); S.ecrans['p' + i].eteint = mix(.62, .13 + .87 * Math.exp(-d * d * 3.6), k); eclaireMot(S, i, k > .5 ? borne(1.15 - d * 2.1) : 0, .6); } S.US.uCS.value.set(1, .97, .92).multiplyScalar(.55); S.uLueur.value = 1.2; S.uAd.value = 1; FIN.uN.value = 0; }; V.proche = t => [Math.round(Math.max(0, (t - T0) / DT)) % 7, 3]; V.portee = 40; V.film = 0; return V;
}
/* ---------- les images d'un projet : la galerie ---------- */
export async function galerie(id) {
  const S = LIEU.galerie, p = P[id], im = p.paires.length ? p.paires : p.im.slice(0, 12); await S.charge([{ t: '', x: 1.7, z: -11.6, w: 6.6, d: 2.9 }]); S.repeint([p.mot]); const fl = p.boucle ? boucle(id) : film(p.aff); S.montre('film', fl); S.ecrans.film.pid = p.film ? id : null; fl.image();
  const ids = ordre.filter(i => P[i].im.length || P[i].paires.length), suite = ids[(ids.indexOf(id) + 1) % ids.length];
  for (let i = 0; i < 12; i++) { const E = S.ecrans['i' + i], u = im[i]; E.coupe.value = -1; E.f2 = null; E.pid = E.va = null; E.grand = 0; if (i === im.length) { const f = P[suite].boucle ? boucle(suite) : film(P[suite].aff); S.montre('i' + i, f); E.va = '#images-' + suite; continue; } if (!u) { S.montre('i' + i, null); E.f = null; E.m.visible = false; continue; } if (p.paires.length) { S.montre('i' + i, film(`media/paires/${u}-fini.jpg`), { f2: film(`media/paires/${u}-brut.jpg`) }); E.coupe.value = .5; film(`media/paires/${u}-brut.jpg`).image(); } else S.montre('i' + i, film(u)); E.m.visible = true; E.grand = 1; if (i < 2) E.f.image(); }
  const V = new Visite('galerie'), a = new Troncon(S, 0, 1e9), { th } = champ(), por = vue.portrait, e0 = S.plan.ecrans.find(e => e.id === 'film'), d0 = por ? 7.4 / (2 * th) / .97 : Math.max(10.2, 7.4 / (2 * th) / .56); V.id = id; V.nb = im.length;
  a.clef(0, [por ? 0 : 1.1, 1.6, e0.z + Math.min(d0, 15.6)], [por ? 0 : -1.0, por ? 1.7 : 2.0, e0.z], 'g0'); V.arret('g0', 0, 1, .5); a.clef(por ? .72 : .85, [4.75, 1.5, e0.z + 1.5], [1.6, 2.1, -30]); if (por) a.clef(1.12, [4.7, 1.55, e0.z - .7], [1.8, 1.9, -30]);
  im.forEach((u, i) => { const s = S.plan.ecrans.find(e => e.id === 'i' + i), c = Math.sign(s.x), t = 1.75 + i * .95; if (por) { const D = Math.min(11, s.w / (2 * th) / .97); a.clef(t, [c * 1.35, 1.7, s.z + D], [s.x - c * .1, 1.75, s.z], 'g' + (i + 1)); } else { const D = Math.min(6.8, Math.max(5.6, s.w / (2 * th) / .66)); a.clef(t, [borne(s.x - c * Math.sin(.42) * D, -4.6, 4.6), 1.55 + (i % 3) * .14, s.z + Math.cos(.42) * D], [s.x - c * .75, 1.95, s.z], 'g' + (i + 1)); } V.arret('g' + (i + 1), t, .47, .47);
    // on contourne l'image qu'on vient de regarder, toujours du côté libre
    const x = S.plan.ecrans.find(e => e.id === 'i' + (i + 1)); if (x) { if (por) { if (i) { const pr = S.plan.ecrans.find(e => e.id === 'i' + (i - 1)); a.clef(t + .52, [c * 1.75, 1.65, pr.z - .9], [x.x * .8, 1.75, x.z]); } } else a.clef(t + .46, [-c * 1.75, 1.6, s.z - .25], [x.x * .62, 1.95, x.z]); } else { if (por) { const pr = S.plan.ecrans.find(e => e.id === 'i' + (i - 1)); a.clef(t + .4, [c * 1.75, 1.65, pr.z - .9], [0, 1.9, s.z - 9]); } a.clef(t + .68, [-c * 1.8, 1.6, s.z - .4], [0, 2.6, S.plan.Z1]); } });
  const t = 1.75 + im.length * .95 + .05, sf = S.plan.ecrans.find(e => e.id === 'i' + im.length); if (sf) { const c = Math.sign(sf.x); a.clef(t, por ? [c * 1.35, 1.7, sf.z + Math.min(11, sf.w / (2 * th) / .97)] : [borne(sf.x - c * 2.9, -4.6, 4.6), 1.6, sf.z + 6.3], [por ? sf.x - c * .1 : sf.x - c * .9, por ? 1.2 : 1.75, sf.z], 'g-fin'); } else a.clef(t, [0, 1.6, S.plan.Z1 + 13.5], [por ? 0 : -1.6, 3.0, S.plan.Z1], 'g-fin'); V.arret('g-fin', t, .5, 9); V.max = t; V.tr.push(a);
  V.maj = (t, X) => { S.US.uCS.value.set(1, .97, .92).multiplyScalar(1.1); S.uLueur.value = 1.4; S.uAd.value = 1; S.uTl.value = .5; eclaireMot(S, 0, pres(t, 0, 1, .7), .6); FIN.uN.value = 0; if (p.paires.length) for (let i = 0; i < im.length; i++) { const E = S.ecrans['i' + i], v = X.souris && !X.doigt ? borne(.5 + X.mx * .62) : .5 + .44 * Math.sin(X.now * .55 + i); E.coupe.value += (v - E.coupe.value) * .09; } }; V.proche = t => [Math.round(t) % 7, 3]; return V;
}
/* ---------- services : trois mises en scène, puis le déroulé dans le noir ---------- */
export async function services() {
  const S = LIEU.atelier, L = EN ? ['AI', 'VFX', 'FILM'] : ['IA', 'VFX', 'FILM']; await S.charge([...L, '1', '2', '3', '4', '5', '6'].map((t, i) => ({ t, x: 0, z: -14 - i * 9, w: i < 3 ? 5 : 3.5, d: i < 3 ? 2.7 : 4.5 })));
  const V = new Visite('services'), a = new Troncon(S, 0, 1e9), por = vue.portrait, E = id => S.plan.ecrans.find(e => e.id === id), { th } = champ(), xm = 4.4, et = S.plan.etapes, tv = i => 1.35 + i * 1.6;
  const photo = (u, h, v = .5) => { const f = film(u); f.ratio = .8; f.vh = h; f.vv = v; if (f.im) f.ajuste(f.im.width, f.im.height); return f; };
  // les cinq campagnes passent l'une après l'autre. À chaque changement l'écran s'éteint, la salle avec lui, et tout se rallume dans l'ambiance de la suivante : film, images, couleur de la lumière
  const IM = { oakley: [['media/oakley/macro-prizm-led.jpg', .42], ['media/oakley/400mm-subject.jpg', .70], ['media/oakley/unettes-sable-logo.jpg', .30]], 'beymen-ski': [['media/beymen-ski/07-1920.jpg', .36], ['media/beymen-ski/04-1920.jpg', .16], ['media/beymen-ski/11-1920.jpg', .62]], loewe: [['media/loewe/02-1920.jpg', .22], ['media/loewe/04-1920.jpg', .50], ['media/loewe/01-1920.jpg', .92]], beymen: [['media/beymen/07-1920.jpg', .74], ['media/beymen/05-1920.jpg', .72], ['media/beymen/11-1920.jpg', .42]], 'tea-storm': [['assets/teastorm/01-1600.jpg', .72], ['assets/teastorm/05-1600.jpg', .58], ['assets/teastorm/07-1600.jpg', .52]] };
  const ec = S.ecrans.campagne, cf = film('media/entiers/campagnes.jpg', 'media/entiers/campagnes.mp4'), stills = [0, 1, 2].map(i => S.ecrans['still' + i]); S.montre('campagne', cf); let camp = -1, tm = 0, lab = null;
  const campagne = n => { camp = n; const id = C.ids[n], a = document.querySelector('[data-a=campagnes-ia] a'); IM[id].forEach(([u, h], i) => S.montre('still' + i, photo(u, h))); IM[C.ids[(n + 1) % C.ids.length]].forEach(([u, h]) => photo(u, h).image()); ec.pid = P[id].film ? id : null; ec.va = P[id].film ? null : ((a && a.href) || BASE + (EN ? 'en/projects/' : 'projets/')).split('#')[0] + '#' + id; };
  const suitCampagnes = X => { const t = X.fixe ? C.debuts[X.camp || 0] + 1.6 : cf.v ? cf.v.currentTime : 0, dt = Math.min(.05, Math.max(0, X.now - tm)); tm = X.now; let n = 0; C.debuts.forEach((d, i) => { if (t >= d - .02) n = i; }); if (n !== camp) { const v = stills.map(E => E.eteint); campagne(n); stills.forEach((E, i) => E.eteint = camp < 0 || v[i] === undefined ? 1 : 0); }
    if (!lab || !lab.isConnected) lab = document.querySelector('[data-a=campagnes-ia] .encours b'); const nm = P[C.ids[n]].t; if (lab && lab.textContent !== nm) { lab.textContent = nm; if (lab.animate) lab.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' }); }
    const deb = C.debuts[n], end = C.debuts[n + 1] || C.duree; stills.forEach((E, i) => { const on = t > deb + .12 + i * .15 && t < end - .82 + i * .07 ? 1 : 0; E.eteint = X.fixe ? 1 : E.eteint + (on - E.eteint) * (1 - Math.exp(-dt * (on ? 7 : 11))); }); };
  campagne(0); 
  // les clips passent l'un après l'autre, chacun sur un passage fort, joués directement depuis le clip en pleine qualité. L'écran s'éteint, la salle avec lui, puis tout se rallume dans la lumière du suivant
  const CL = [['crame', 4.62, 9.72], ['nounou', 5.32, 11.2], ['back', 4.42, 10.0], ['wz', 27.9, 34.65], ['jamaiquaine', 17.52, 23.2], ['deuss', 28.52, 32.3], ['killcam', 17.3, 22.3], ['bellodallas', 1.92, 7.5], ['ndrangetha', 16.92, 22.8]].map(([id, a, b]) => ({ id, a, b, f: film(P[id].pause, net && P[id].film || P[id].boucle, 'clips') })), ev = S.ecrans.vfx; let ci = -1, noirC = 0, tc = 0, lc = null;
  const clip = n => { ci = n; const c = CL[n], e = ev.eteint; S.montre('vfx', c.f); ev.eteint = e === undefined ? 1 : e; ev.pid = c.id; c.f.image(); };
  const suitClips = X => { if (X.fixe) { if (ci !== (X.clip || 0)) clip(X.clip || 0); return; } const c = CL[ci], s = CL[(ci + 1) % CL.length], v = c.f.v, dt = Math.min(.05, Math.max(0, X.now - tc)); tc = X.now; if (!lc || !lc.isConnected) lc = document.querySelector('[data-a=clips-vfx]');
    if (v && c.lu !== v) { c.lu = v; c.pris = c.cale ? 1 : 0; } if (v && !c.pris) { c.pris = 1; v.currentTime = c.a; } const t = v ? v.currentTime : c.a; if (v && t > c.a + 1.2 && !s.cale) { s.cale = 1; s.f.cale(s.a); s.pris = 1; }
    let on = v ? t < c.b - .5 : 1; if (noirC > 0) { noirC -= dt; on = 0; if (noirC <= 0 && v && (v.readyState < 2 || v.seeking) && noirC > -1.5) noirC = .001; }
    else if (v && ev.eteint < .05 && (t > c.b - .5 || t < c.a - .4)) { c.cale = c.pris = 0; v.pause(); clip((ci + 1) % CL.length); noirC = .34; }
    ev.eteint = Math.max(.03, ev.eteint + (on - ev.eteint) * (1 - Math.exp(-dt * (on ? 5 : 9))));
    if (lc && lc.dataset.clip !== CL[ci].id && noirC <= .1) { const p = P[CL[ci].id], b = lc.querySelector('.encours b'); lc.dataset.clip = CL[ci].id; b.textContent = p.t; b.nextSibling.textContent = ', ' + p.artiste; lc.querySelector('[data-film]').dataset.film = CL[ci].id; if (b.animate) b.parentNode.animate([{ opacity: .1 }, { opacity: 1 }], { duration: 800, easing: 'ease-out' }); } };
  clip(0); const pf = film('media/entiers/planche.jpg', 'media/entiers/planche.mp4'); S.montre('autour', pf); S.ecrans.autour.pid = 'loewe';
  // Avant, Pendant, Après : la ligne qui correspond à ce que montre l'écran est en pleine lumière
  let lg = null; const suitPlanche = X => { if (!lg || !lg.isConnected) lg = document.querySelector('.trois'); if (!lg) return; const vu = !X.fixe && pf.v && !pf.v.paused, t = vu ? pf.v.currentTime : -1; lg.classList.toggle('suit', !!vu); [...lg.children].forEach((d, i) => d.classList.toggle('la', t >= A.debuts[i] && (i > 1 || t < A.debuts[i + 1]))); };
  cf.image();
  // le mot est posé au sol entre nous et l'écran, tourné vers nous
  const pose = (i, p, l) => { const dx = l[0] - p[0], dz = l[2] - p[2], n = Math.hypot(dx, dz), fx = dx / n, fz = dz / n, D = por ? 8.7 : 7.1, c = por ? 0 : [1.9, .95, 1.75][i]; S.uMot.value[i].set(p[0] + fx * D - fz * c, p[2] + fz * D + fx * c, por ? (i === 2 ? .001 : 3.4) : 4.3, por ? (i === 2 ? .001 : 1.9) : 2.4); const r = Math.atan2(-fx, -fz); S.uMotR.value[i].set(Math.cos(r), Math.sin(r)); };
  a.clef(0, [0, 1.5, -2.4], [por ? 0 : .8, por ? 1.9 : 2.2, -19], 'intro'); V.arret('intro', 0, 1, .5);
  let k = cadre(E('campagne'), { an: .36, d: 10.8, y: 1.62, o: 2.7, xm }); a.clef(tv(0), ...k, 'campagnes-ia'); pose(0, ...k); a.clef(tv(0) + .84, [-.80, 1.5, -19.8], [-1.7, 2.0, -37]);
  k = cadre(E('vfx'), { an: .32, d: 10.2, y: 1.55, o: .5, xm }); if (!por) k[1][0] = E('vfx').x - 1.5; a.clef(tv(1), ...k, 'clips-vfx'); pose(1, ...k); a.clef(tv(1) + .84, [2.35, 1.5, -37.4], [1.6, 2.0, -55]);
  k = cadre(E('autour'), { an: .34, d: 10.4, y: 1.62, o: 2.6, xm }); if (por) k[1][1] -= 1.7; a.clef(tv(2), ...k, 'autour'); pose(2, ...k); a.clef(tv(2) + .84, [-2.5, 1.6, -55.4], [-.4, 1.2, -72]);
  ['campagnes-ia', 'clips-vfx', 'autour'].forEach((id, i) => V.arret(id, tv(i), .5, .46)); V.alias = { postproduction: 'autour', 'direction-artistique': 'autour', tournage: 'autour' };
  // le déroulé : six chiffres sur une ligne, chacun sous sa lampe. D'abord la ligne entière, puis une étape par arrêt, toujours au même endroit de l'image
  const tD = tv(2) + 1.75, te = i => tD + 1.1 + i * .8; et.forEach((z, i) => { S.uMot.value[3 + i].set(0, z, 3.5, 4.5); S.uMotR.value[3 + i].set(1, 0); }); a.clef(tD, por ? [-2.6, 4.3, et[0] + 11.6] : [-4.4, 3.7, et[0] + 9.6], por ? [.6, -.8, et[2]] : [-.6, -.9, et[2]], 'deroule'); V.arret('deroule', tD, .5, .4);
  et.forEach((z, i) => { a.clef(te(i), por ? [-.2, 2.9, z + 6.9] : [-1.5, 2.55, z + 6.3], por ? [0, -1.6, z - .4] : [-2.35, -.15, z - .6], 'e' + (i + 1)); V.arret('etape' + (i + 1), te(i), .4, .4); });
  const tF = te(5) + 1.2, Z1 = S.plan.Z1; a.clef(tF, [0, 1.6, Z1 + (por ? 13 : 10.4)], [por ? 0 : -2.9, por ? 2.2 : 3.3, Z1], 'fin'); V.arret('fin', tF, .5, 9); V.max = tF; V.tr.push(a); V.etapes = [0, 1, 2, 3, 4, 5].map(te);
  V.maj = (u, X) => { suitCampagnes(X); suitClips(X); suitPlanche(X); const e = doux(borne((u - te(5) - .25) / .9)), d = doux(borne((u - tD + .9) / .7)) * (1 - e); S.US.uCS.value.set(1, .97, .92).multiplyScalar(.10 + 2.0 * e); S.uLueur.value = .55 + 1.7 * e; S.uAd.value = 1; S.uTl.value = .15 + .6 * e; FIN.uN.value = 0; S.ecrans.autour.eteint = 1 - .9 * d;
    for (let i = 0; i < 3; i++) eclaireMot(S, i, pres(u, tv(i) + .06, .62, .5), por && i === 2 ? .0 : .8);
    // la ligne s'allume d'un bout à l'autre, puis seule l'étape en cours reste en pleine lumière
    const s = borne((u - te(0) + .75) / .5), lg = borne((u - tD + .62) / .6) * 7; for (let i = 0; i < 6; i++) { const vu = doux(borne(lg - i)), g = u - te(i), la = Math.exp(-g * g * 9), fait = g > .3 ? .16 : .06, w = mix(.55 * vu, mix(fait, 1, la), doux(s)) * d; S.US.uSpots.value[i].set(0, 5.55, et[i] + .1, 1.15 * w); S.uMotE.value[3 + i].set(w * .85, mix(1.05 * vu, 1.05 * borne((g + .62) / .5), doux(s))); } }; V.proche = u => [Math.round(u / 1.6) % 7, 4]; return V;
}
/* ---------- studio : le puits ---------- */
export async function studio() {
  const W = LIEU.puits; await W.charge(); prepuits(W); const V = new Visite('studio'), a = new Troncon(W, 0, 1e9), por = vue.portrait, E = id => W.plan.ecrans.find(e => e.id === id), { th } = champ(); W.ecrans.mikail.f.image();
  a.clef(0, por ? [0, 3.6, -1.6] : [.4, 4.6, -1.7], por ? [0, 3.0, -17] : [-2.9, 1.7, -17.5], 'intro'); V.arret('intro', 0, 1, .55); a.clef(1.5, [por ? 0 : -1.2, 1.5, por ? -1.6 : -6.4], [por ? 0 : -1.6, por ? 7.6 : 7.9, -34], 'oeil'); V.arret('oeil', 1.5, .55, .5);
  for (const [id, t] of [['mikail', 3.5], ['adem', 5.3]]) { const s = E(id), c = Math.sign(s.x), D = por ? s.w / (2 * th) / .97 : Math.max(9, s.w / (2 * th) / .5), n = V3(Math.sin(s.r), 0, Math.cos(s.r)), t3 = V3(Math.cos(s.r), 0, -Math.sin(s.r)), an = 0; const p = V3(s.x, 0, s.z).addScaledVector(n, D); const k = por ? 0 : -2.3; a.clef(t, [borne(p.x, -8, 8), 1.6, Math.max(p.z, -29)], [s.x + t3.x * k, por ? 1.15 : 2.0, s.z + t3.z * k], id); V.arret(id, t, .5, .5); }
  a.k.splice(2, 0, { t: 2.5, p: V3(5.4, 1.5, -13), l: V3(-3, 3.2, -9), a: null }); a.clef(6.2, [2.2, 1.6, -13], [0, 9, -30]).clef(7.1, por ? [0, 1.5, -13.2] : [-.6, 1.5, -11.2], por ? [0, 24, -19.6] : [-4.6, 24, -17.8], 'fin'); V.arret('fin', 7.1, .5, 9); V.max = 7.1; V.tr.push(a);
  V.maj = t => { puitsVit(W, 1); allume(doux(borne((t - .55) / .7)) + doux(borne((t - 1.02) / .4))); const m = borne(1.4 - Math.abs(t - 3.5) * .9), d = borne(1.4 - Math.abs(t - 5.3) * .9); W.ecrans.mikail.eteint = Math.min(1, m); W.ecrans.adem.eteint = Math.min(1, d); FIN.uN.value = 0; }; V.proche = t => [Math.round(t) % 7, 5]; V.eau = 1; return V;
}
/* ---------- contact : la sortie ---------- */
export async function contact() { const Z = LIEU.sortie; await Z.charge(); const V = new Visite('contact'), a = new Troncon(Z, 0, 1e9), por = vue.portrait; a.clef(0, por ? [0, 6.0, -2.4] : [3.4, 6.2, -2.8], por ? [0, 3.8, -40] : [-9.6, 5.9, -40], 'contact').clef(1, por ? [0, 6, -4.6] : [3, 6.3, -7], por ? [0, 4, -40] : [-9, 6, -40]); V.arret('contact', 0, 9, 9); V.tr.push(a); V.max = 0; V.libre = 1; V.maj = (t, X) => { sortieVit(Z, X); FIN.uN.value = 0; }; V.proche = () => [0, 6]; return V; }
