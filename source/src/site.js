// NOVA FOR VISION : le site est un seul lieu. Chaque page est un endroit, on passe de l'un à l'autre par l'étoile.
import * as THREE from 'three';
import * as M from './moteur.js';
import * as VI from './visites.js';
import { tousFilms } from './films.js';
import { son } from './son.js';
import P from './projets.json';
const { mix, borne, doux, U, F, vue, TEST, doigt, calme, BASE } = M;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement, EN = html.lang === 'en';
const garde = { prend(k) { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } catch (e) { return null; } }, ecrit(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
const S = { t: 0, vise: 0, vit: 0, now: 0, ouvre: 0, t0: 0, entre: false, mx: 0, my: 0, sx: 0, sy: 0, vu: 0, souris: false, doigt, cam: null, lampe: 0, pl: null, poudre: 0 };
let V = null, page = $('#page'), VH = innerHeight, occupe = false, ouvreFixe = null;

/* ---------- la page et ses textes ---------- */
let blocs = {}, actif = null;
function relie() { page = $('#page'); $$('.a.on').forEach(b => b.classList.remove('on')); blocs = {}; $$('.a', page).forEach(b => blocs[b.dataset.a] = b); if (V.page === 'galerie') Object.assign(blocs, panneaux(V)); actif = undefined; mesure(); html.dataset.vue = V.page; }
// les panneaux de la galerie sont écrits à partir de la fiche du projet
let pan = null; function panneaux(V) { if (pan) pan.remove(); pan = document.createElement('div'); pan.id = 'galerie'; const p = P[V.id], fi = document.getElementById(V.id), o = {}; const sec = (id, h) => { const s = document.createElement('section'); s.className = 'a'; s.dataset.a = id; s.innerHTML = h; pan.append(s); o[id] = s; return s; };
  const g0 = sec('g0', ''); g0.append(...$$('.genre,h2,dl', fi).map(n => n.cloneNode(true))); const ac = document.createElement('p'); ac.className = 'acts'; const b = $('[data-film]', fi); if (b) ac.append(b.cloneNode(true)); const r = document.createElement('a'); r.className = 'l'; r.href = '#' + V.id; r.textContent = EN ? 'Back to the projects' : 'Retour aux projets'; ac.append(r); g0.append(ac);
  for (let i = 1; i <= V.nb; i++) { const s = sec('g' + i, ''); const q = document.createElement('p'); q.className = 'compte'; q.textContent = `${p.t}, ${i} / ${V.nb}`; s.append(q); if (p.paires.length) { const h = document.createElement('p'); h.className = 'genre'; h.textContent = EN ? 'Raw shot on the left, final shot on the right' : 'Plan brut et plan fini, de part et d’autre de la coupe'; s.append(h); } }
  const ids = Object.keys(P).filter(i => P[i].im.length || P[i].paires.length), nx = ids[(ids.indexOf(V.id) + 1) % ids.length], fin = sec('g-fin', ''); const h = document.createElement('p'); h.className = 'genre'; h.textContent = EN ? 'Next' : 'Ensuite'; const a = document.createElement('p'); a.className = 'grand'; const l = document.createElement('a'); l.href = '#images-' + nx; l.textContent = P[nx].t; a.append(l); const ac2 = ac.cloneNode(true); $$('[data-film]', ac2).forEach(n => n.remove()); fin.append(h, a, ac2); page.append(pan); return o; }
const fil = $('#fil');
function mesure() { fil.style.height = V.libre ? '0' : `calc(${(V.max + 1).toFixed(3)} * 100lvh)`; VH = V.libre ? innerHeight : fil.offsetHeight / (V.max + 1) || innerHeight; }
function textes() { let k = null, d = 9e9; for (const id in V.ar) { const a = V.ar[id], e = S.t - a.t; if (e > -a.a && e < a.b && Math.abs(e) < d) { d = Math.abs(e); k = id; } } if (V.page === 'accueil' && k === 'entree' && S.ouvre < 4.1) k = null; if (S.pl) k = null; if (k === actif) return; actif = k; for (const id in blocs) blocs[id].classList.toggle('on', id === k); html.classList.toggle('blanc', V.page === 'accueil' && false); if (V.page === 'projets') $$('.index a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + k)); if (k && V.page === 'projets' && k !== 'intro' && !occupe) adresse('#' + k); else if (V.page === 'projets' && k === 'intro' && !occupe) adresse(''); }
const adresse = h => { try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch (e) {} };
const vaA = (t, net) => { scrollTo({ top: Math.round(t * VH), behavior: 'instant' }); if (net) { S.t = t; S.vise = t; S.vit = 0; } };

/* ---------- caméra ---------- */
let cam, cam3; const but = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), rc = new THREE.Raycaster(), pt = new THREE.Vector2();
function cadreCam() { M.taille(); for (const c of [cam, cam3]) { c.aspect = vue.L / vue.H; c.fov = vue.portrait ? 58 : 42; c.updateProjectionMatrix(); } U.uH.value = vue.H * vue.dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); }
const troncon = t => V.tr.find(q => t < q.t1) || V.tr[V.tr.length - 1];
function place() {
  const q = troncon(S.t), t = S.now; q.place(S.t, cam.position, but);
  if (!calme) { const d = _a.copy(but).sub(cam.position).normalize(), c = _b.set(-d.z, 0, d.x).normalize(); cam.position.addScaledVector(c, S.sx * .34 + Math.sin(t * .37) * .035); cam.position.y += -S.sy * .16 + Math.sin(t * .29 + 1) * .025; but.addScaledVector(c, S.sx * .75 + Math.sin(t * .23) * .05); but.y += -S.sy * .35; }
  cam.position.y = Math.max(.5, cam.position.y);
  if (S.pl) { const E = S.pl.E, k = doux(S.pl.k), n = _a.set(Math.sin(E.r), 0, Math.cos(E.r)), th = Math.tan(cam.fov * Math.PI / 360), D = Math.max(E.h / 2 / th, E.w / 2 / (th * cam.aspect)) * (S.pl.marge || 1); _c.set(E.x, E.y, E.z).addScaledVector(n, E.e / 2 + .004); cam.position.lerp(_b.copy(_c).addScaledVector(n, D), k); but.lerp(_c, k); E.plein.value = S.pl.film ? k * k : 0; }
  cam.up.set(0, 1, 0); cam.lookAt(but); cam.rotateZ(-S.vu * .02 * (S.pl ? 0 : 1)); cam.updateMatrixWorld(); S.cam = cam; return q.salle;
}
// la lampe suit le curseur sur les parois
function lampe(f, Q) { pt.set(S.mx, -S.my); rc.setFromCamera(pt, cam); const o = rc.ray.origin, d = rc.ray.direction, h = Q.plan; let t = 14; if (d.y < 0) t = Math.min(t, -o.y / d.y); if (h.Z0 < 0 && o.z > .1) { if (d.z < 0) t = Math.min(40, -o.z / d.z); } else { if (d.y > 0) t = Math.min(t, (h.Y - o.y) / d.y); if (h.R) { const A = d.x * d.x + d.z * d.z, B = o.x * d.x + o.z * d.z, C = o.x * o.x + o.z * o.z - 240; t = Math.min(t, (-B + Math.sqrt(Math.max(0, B * B - A * C))) / A); } else { if (d.x) t = Math.min(t, ((d.x > 0 ? h.X : -h.X) - o.x) / d.x); t = Math.min(t, ((d.z > 0 ? h.Z0 : h.Z1) - o.z) / d.z); } }
  if (Q.touches) { const i = rc.intersectObjects(Q.touches.filter(m => m.visible), false)[0]; if (i) t = Math.min(t, i.distance); } _b.copy(o).addScaledVector(d, Math.max(.6, t - 1)); const l = U.uLampe.value; l.x = mix(l.x, _b.x, f); l.y = mix(l.y, _b.y, f); l.z = mix(l.z, _b.z, f); }

/* ---------- une image ---------- */
function image(dt, tout) {
  U.uT.value = S.now; const Q = place(); U.uSpot.value.w = 0; V.maj(S.t, S); Q.eclaire(dt, tout); let suite = null;
  if (V.portail && Q !== V.portail.S) { const p = V.portail; cam3.position.copy(cam.position); cam3.position.y -= p.dy; cam3.position.z -= p.dz; cam3.quaternion.copy(cam.quaternion); cam3.updateMatrixWorld(); p.S.eclaire(dt, tout); suite = { S: p.S, cam: cam3 }; }
  M.rendre(Q, cam, suite); return Q;
}

/* ---------- le lecteur : on entre dans l'écran ---------- */
const L = $('#lecteur'), lv = $('video', L), lr = $('input', L); let retour = null, chrono = 0;
const temps = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, dit = (b, on) => b.textContent = on ? b.dataset.on : b.dataset.off;
function ecranDe(id) { const Q = troncon(S.t).salle; let m = null, d = 1e9; if (html.classList.contains('monde') && Q && Q.ecrans) for (const k in Q.ecrans) { const E = Q.ecrans[k]; if (E.pid !== id || !E.f) continue; const l = Math.hypot(E.x - cam.position.x, E.z - cam.position.z); if (l < d) { d = l; m = E; } } return d < 22 ? m : null; }
function lire(id, par) {
  const p = P[id]; if (!p || !p.film || S.pl) return; retour = par || document.activeElement; $('.titre', L).textContent = [p.t, p.artiste].filter(Boolean).join(', '); lv.poster = BASE + p.aff; lv.src = BASE + p.film; lv.muted = false; lr.value = 0; $('.tps', L).textContent = temps(p.dur || 0); son.retrait(true);
  const montre = () => { L.hidden = false; requestAnimationFrame(() => L.classList.add('on')); html.classList.add('lit'); $('[data-c=fermer]', L).focus({ preventScroll: true }); }; const joue = () => lv.play().then(() => {}).catch(() => { lv.muted = true; dit($('[data-c=son]', L), false); return lv.play().catch(() => {}); }); dit($('[data-c=son]', L), true); joue();
  const E = ecranDe(id); if (E && !calme) { S.pl = { E, k: 0, dir: 1, film: true, fin: montre }; textes(); } else montre();
}
function ferme() { if (L.hidden && !S.pl) return; lv.pause(); L.classList.remove('on'); html.classList.remove('lit', 'zoom'); setTimeout(() => { L.hidden = true; lv.removeAttribute('src'); lv.load(); }, 260); son.retrait(false); if (S.pl) { S.pl.dir = -1; S.pl.fin = null; } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (retour && retour.focus) retour.focus({ preventScroll: true }); retour = null; }
L.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (!c) { if (e.target === lv) lv.paused ? lv.play() : lv.pause(); return; } const k = c.dataset.c; if (k === 'fermer') ferme(); if (k === 'lire') lv.paused ? lv.play() : lv.pause(); if (k === 'son') { lv.muted = !lv.muted; dit(c, !lv.muted); } if (k === 'plein') (document.fullscreenElement ? document.exitFullscreen() : (L.requestFullscreen ? L.requestFullscreen() : (lv.webkitEnterFullscreen && lv.webkitEnterFullscreen()))); });
lv.addEventListener('play', () => dit($('[data-c=lire]', L), true)); lv.addEventListener('pause', () => dit($('[data-c=lire]', L), false)); lv.addEventListener('timeupdate', () => { if (lv.duration) { if (!lr.matches(':active')) lr.value = 1000 * lv.currentTime / lv.duration; lr.style.setProperty('--v', lr.value / 10 + '%'); $('.tps', L).textContent = `${temps(lv.currentTime)} / ${temps(lv.duration)}`; } }); lv.addEventListener('ended', ferme); lr.addEventListener('input', () => { if (lv.duration) lv.currentTime = lr.value / 1000 * lv.duration; lr.style.setProperty('--v', lr.value / 10 + '%'); });
const eveil = () => { L.classList.remove('calme'); clearTimeout(chrono); chrono = setTimeout(() => L.classList.add('calme'), 2600); }; L.addEventListener('pointermove', eveil); L.addEventListener('keydown', eveil); L.addEventListener('focusin', eveil);
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!L.hidden || S.pl) ferme(); else if (html.classList.contains('ouvert')) menu(false); } if (!L.hidden) { if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); lv.paused ? lv.play() : lv.pause(); } if (e.key === 'Tab') { const f = $$('button,input', L).filter(n => n.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } } });

/* ---------- d'un endroit à l'autre ---------- */
const cherche = new Map(), chemin = u => u.origin + u.pathname.replace(/index\.html$/, '');
const texteDe = u => { const k = chemin(u); if (!cherche.has(k)) cherche.set(k, fetch(k.endsWith('/') ? k + 'index.html' : k).then(r => { if (!r.ok) throw r.status; return r.text(); }).catch(e => { cherche.delete(k); throw e; })); return cherche.get(k); };
const interne = a => a && a.dataset.p !== 'x' && a.origin === location.origin && !a.target && !a.hasAttribute('download') && !a.classList.contains('langue') && !/mentions-legales|\/v1\//.test(a.pathname);
let ici = chemin(new URL(location.href)); // l'adresse du document affiché
const prepare = (nom, h) => { const g = (h || '').match(/^#images-([a-z-]+)$/); if (nom === 'projets' && g && P[g[1]] && (P[g[1]].im.length || P[g[1]].paires.length)) return VI.galerie(g[1]); return VI[nom](); };
async function change(faire) { // faire() rend { v, apres } : la nouvelle visite, et ce qu'il faut poser dans la page
  occupe = true; html.classList.add('passe'); try { const { v, apres } = await faire(); await compile(v); M.fige(); troncon(S.t).salle.repos(); V = v; apres && apres(); relie(); S.pl = null; F.uP.value = 0; F.uPc.value.set(.5, .54); passe = { t: 0 }; son.passage(); html.classList.remove('passe', 'ouvert'); } catch (e) { console.error(e); html.classList.remove('passe'); occupe = false; throw e; }
}
let passe = null;
const compile = async v => { const Q = v.tr[0].salle; try { if (M.R.compileAsync) await Promise.race([M.R.compileAsync(Q.monde, cam), new Promise(r => setTimeout(r, 4000))]); } catch (e) {} };
let suivant = null;
async function aller(u, o = {}) {
  if (occupe) { suivant = [u, o]; return; }
  const url = new URL(u, location.href), memePage = chemin(url) === ici; const h = url.hash; if (!html.classList.contains('monde')) { location.href = url.href; return; } menu(false);
  if (memePage) { const g = /^#images-/.test(h), dejaG = V.page === 'galerie'; if (!g && !dejaG) { const a = V.ar[h.slice(1)]; if (!o.pop) pousse(url); if (a) vaA(a.t); else if (!h) vaA(0); return; } if (dejaG && h === '#images-' + V.id) return vaA(0);
    await change(async () => { const v = await prepare(page.dataset.page, h); return { v, apres() { if (pan) { pan.remove(); pan = null; } if (!o.pop) pousse(url); V = v; mesure(); arrive(h); } }; }); return; }
  let doc; await change(async () => { const tx = await texteDe(url); doc = new DOMParser().parseFromString(tx, 'text/html'); const m = $('#page', doc), nom = m.dataset.page, v = await prepare(nom, h); return { v, apres() {
    pan = null; const b = new URL(chemin(url)); $$('[href],[src]', m).forEach(n => { for (const k of ['href', 'src']) if (n.hasAttribute(k)) { const q = n.getAttribute(k); if (q && !/^(#|mailto:|https?:)/.test(q)) n.setAttribute(k, new URL(q, b).href); } }); $('#page').replaceWith(document.adoptNode(m)); document.title = doc.title; const de = $('meta[name=description]', doc); if (de) $('meta[name=description]').content = de.content; const ca = $('link[rel=canonical]', doc); if (ca && $('link[rel=canonical]')) $('link[rel=canonical]').href = ca.href; const la = $('.langue', doc); if (la) $('.langue').href = new URL(la.getAttribute('href'), b).href;
    ici = chemin(url); if (!o.pop) pousse(url); $$('#nav a[data-p]').forEach(a => a.dataset.p === nom ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('#porte') && $('#porte').remove(); if (nom === 'accueil') ouvreFixe = 99; V = v; page = $('#page'); mesure(); arrive(h); formulaire(); page.focus({ preventScroll: true }); if (window.umami && !o.pop) try { umami.track(); } catch (e) {} } }; }).catch(() => { location.href = url.href; });
}
const pousse = u => { try { history.pushState({ n: 1 }, '', u.href); } catch (e) {} }, arrive = h => { const a = V.ar[(h || '').slice(1)]; vaA(a ? a.t : 0, true); };
document.addEventListener('click', e => { const f = e.target.closest('[data-film]'); if (f) { e.preventDefault(); return lire(f.dataset.film, f); } const a = e.target.closest('a[href]'); if (a && (a.classList.contains('langue') || /mentions-legales/.test(a.pathname))) garde.ecrit('nova-saut', '1'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !interne(a) || !html.classList.contains('monde')) return; e.preventDefault(); aller(a.href).catch(() => {}); });
addEventListener('popstate', () => { aller(location.href, { pop: true }).catch(() => {}); });
document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!interne(a) || !html.classList.contains('monde')) return; const u = new URL(a.href); if (chemin(u) !== ici) texteDe(u).then(t => { const m = t.match(/<html[^>]*data-page="(\w+)"/); const s = { accueil: 'nef', projets: 'rotonde', services: 'atelier', studio: 'puits', contact: 'sortie' }[m && m[1]]; if (s === 'puits' || s === 'sortie') VI.LIEU[s].charge(); }).catch(() => {}); });
// le clavier arrive sur un texte caché : on y va
document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('.monde .a'); if (!b || b.classList.contains('on') || !V || occupe || V.libre) return; const a = V.ar[b.dataset.a]; if (a) vaA(a.t); });

/* ---------- menu, son, formulaire ---------- */
const bm = $('#menu'), bs = $('#son'); const menu = o => { html.classList.toggle('ouvert', o); bm.setAttribute('aria-expanded', o); dit(bm, o); }; bm.onclick = () => menu(!html.classList.contains('ouvert')); bs.onclick = () => dit(bs, son.bascule());
function formulaire() {
  const f = $('#ecrire'); if (!f) return; const EM = 'contact@novaforvision.com', et = $('#q-etat'), taille = i => { i.style.width = Math.max(i.placeholder.length, i.value.length) + 1.2 + 'ch'; }; $$('input', f).forEach(i => { taille(i); i.addEventListener('input', () => taille(i)); });
  f.addEventListener('submit', e => { e.preventDefault(); const v = k => $('#q-' + k).value.trim(), id = $('#q-idee'); if (!v('idee')) { et.textContent = EN ? 'Add your idea in one sentence, then send.' : 'Ajoutez votre idée en une phrase, puis envoyez.'; id.setAttribute('aria-invalid', 'true'); id.focus(); return; } id.removeAttribute('aria-invalid'); const ob = EN ? `Project: ${v('type')}` : `Projet : ${v('type')}`, co = EN ? `Hello,\n\nMy name is ${v('nom') || '…'}, I’m preparing ${v('type')} for ${v('quand')}.\n\nThe idea: ${v('idee')}\n` : `Bonjour,\n\nJe m’appelle ${v('nom') || '…'}, je prépare ${v('type')} pour ${v('quand')}.\n\nL’idée : ${v('idee')}\n`; et.textContent = EN ? 'Your email app opens with the message ready. Nothing opened? Write to ' + EM : 'Votre messagerie s’ouvre avec le message prêt. Rien ne s’ouvre ? Écrivez à ' + EM; location.href = `mailto:${EM}?subject=${encodeURIComponent(ob)}&body=${encodeURIComponent(co)}`; });
  const c = $('#copier'); if (c) c.onclick = () => navigator.clipboard.writeText(EM).then(() => { const t = c.textContent; c.textContent = c.dataset.ok; setTimeout(() => c.textContent = t, 1600); }).catch(() => {});
}

/* ---------- souris, doigt ---------- */
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; S.mx = e.clientX / innerWidth * 2 - 1; S.my = e.clientY / innerHeight * 2 - 1; S.souris = true; S.sur = e.target; }, { passive: true });
let bas = null; addEventListener('pointerdown', e => { bas = [e.clientX, e.clientY, scrollY]; }, { passive: true });
const vise = (x, y) => { const Q = troncon(S.t).salle; if (!Q || !Q.touches) return null; pt.set(x / innerWidth * 2 - 1, -(y / innerHeight * 2 - 1)); rc.setFromCamera(pt, cam); const i = rc.intersectObjects(Q.touches.filter(m => m.visible), false)[0]; if (!i || i.distance > 26) return null; const E = i.object.userData.e; return E.pid || E.grand || E.va ? E : null; };
addEventListener('click', e => { if (!V || occupe || !L.hidden || !html.classList.contains('monde') || (V.page === 'accueil' && !S.entre)) return; if (e.target.closest('a,button,input,select,label,dl,h1,h2,h3,.texte,#nav,#lecteur')) return; if (bas && (Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 8 || Math.abs(scrollY - bas[2]) > 6)) return; if (S.pl) { S.pl.dir = -1; html.classList.remove('zoom'); return; } const E = vise(e.clientX, e.clientY); if (!E) return; if (V.page === 'projets') { const id = E.pid; if (actif !== id) return vaA(V.ar[id].t); } if (E.va) return aller(E.va); if (E.pid) lire(E.pid); else if (E.grand) { S.pl = { E, k: 0, dir: 1, marge: 1.06 }; html.classList.add('zoom'); textes(); } });
addEventListener('scroll', () => { if (S.pl && !S.pl.film && S.pl.dir > 0 && Math.abs(scrollY / VH - S.t) > .05) { S.pl.dir = -1; html.classList.remove('zoom'); } }, { passive: true });
addEventListener('keydown', e => { if (!html.classList.contains('monde') || !V || !L.hidden || (occupe && !passe) || V.libre || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!s || (V.page === 'accueil' && !S.entre)) return; e.preventDefault(); const T = Object.values(V.ar).map(a => a.t).sort((a, b) => a - b), c = S.vise, n = s > 0 ? T.find(t => t > c + .05) : [...T].reverse().find(t => t < c - .05); if (n !== undefined) vaA(n); });

/* ---------- la boucle ---------- */
let der = 0, essai = null, seuil = 23, n = 0, som = 0, tc = 0; const haute = Math.min(devicePixelRatio || 1, doigt ? 1.25 : 1.5); let mes = null;
function tour(now) {
  requestAnimationFrame(tour); if (document.hidden) { der = now; return; } const brut = now - der, dt = Math.min(.05, brut / 1000); der = now; if (html.classList.contains('lit') && !(S.pl && S.pl.k < 1)) return; S.now = now / 1000;
  S.vise = V.libre ? 0 : Math.max(0, scrollY / VH); if (V.page === 'accueil' && !S.entre) S.vise = 0; if (V.limite) S.vise = Math.min(S.vise, V.limite); const av = S.t; if (calme) { let k = S.vise, d = 9; for (const id in V.ar) { const e = Math.abs(V.ar[id].t - S.vise); if (e < d) { d = e; k = V.ar[id].t; } } if (Math.abs(k - S.t) > .01) { S.fondu = Math.min(1, (S.fondu || 0) + dt * 5); if (S.fondu >= 1) S.t = k; } else S.fondu = Math.max(0, (S.fondu || 0) - dt * 4); F.uK.value = S.fondu || 0; } else S.t = mix(S.t, S.vise, 1 - Math.exp(-dt * 3.4)); if (V.libre) S.t = 0;
  S.vit = mix(S.vit, (S.t - av) / Math.max(dt, .001), .1); S.vu = borne(S.sx * S.vit * 1.1, -1, 1); S.sx = mix(S.sx, S.mx, 1 - Math.exp(-dt * 2.6)); S.sy = mix(S.sy, S.my, 1 - Math.exp(-dt * 2.6)); S.poudre = mix(S.poudre, 1, 1 - Math.exp(-dt * 1.2)); S.ouvre = ouvreFixe !== null ? ouvreFixe : S.entre ? (now - S.t0) / 1000 : 0;
  if (S.pl) { S.pl.k = borne(S.pl.k + S.pl.dir * dt / (S.pl.dir > 0 ? .85 : .7)); if (S.pl.k >= 1 && S.pl.fin) { const f = S.pl.fin; S.pl.fin = null; f(); } if (S.pl.k <= 0 && S.pl.dir < 0) { S.pl.E.plein.value = 0; S.pl = null; actif = undefined; } }
  if (passe) { passe.t += dt; F.uP.value = calme ? 1 : borne(passe.t / 1.9); if (F.uP.value >= 1) { passe = null; occupe = false; actif = undefined; if (suivant) { const [u, o] = suivant; suivant = null; aller(u, o).catch(() => {}); } } }
  if (!passe || passe.t > .55) textes(); const Q = troncon(S.t).salle; if ((tc += dt) > .1) { tc = 0; tousFilms().forEach(f => { if (f.charge && (!f.pret || !f.v.paused)) f.mesure(); }); Q.joue(cam, V.portee || 36); if (S.souris && !doigt) html.classList.toggle('vise', !S.pl && !occupe && !(S.sur && S.sur.closest && S.sur.closest('a,button,input,select,dl,.texte')) && !!vise((S.mx + 1) / 2 * innerWidth, (S.my + 1) / 2 * innerHeight)); }
  tousFilms().forEach(f => f.coul.lerp(f.vise, 1 - Math.exp(-dt * 7))); if (S.cam) lampe(1 - Math.exp(-dt * 7), Q); const pret = S.souris && !doigt && (V.page !== 'accueil' || S.ouvre > 4.2); U.uLampe.value.w = mix(U.uLampe.value.w, pret && !S.pl ? 1.15 : 0, 1 - Math.exp(-dt * 2)); image(dt);
  const [nk, nd] = V.proche(S.t), dehors = V.page === 'accueil' && cam.position.z > 0 && Q.id === 'nef'; son.suit({ n: nk, proche: nd, dehors, vit: S.vit, pluie: Q.id === 'puits' ? .05 : (V.portail ? .016 : 0) });
  if (brut < 200) { som += brut; if (++n === 50) { const m = som / n; if (mes) mes.textContent = `${Math.round(1000 / m)} images par seconde, définition ${vue.dpr.toFixed(2)}, ${vue.L} x ${vue.H}, t ${S.t.toFixed(2)}, ${Q.id}`; n = som = 0; const d0 = vue.dpr; let d = d0; if (essai) { if (m > essai.m * .88) { d = essai.d; seuil = m * 1.18; } essai = null; } else if (m > seuil && d > .62) { essai = { m, d }; d = Math.max(.6, d * .8); } else if (m < seuil * .55 && d < haute) d = Math.min(d * 1.12, haute); if (d !== d0) { vue.dpr = d; cadreCam(); } } }
}

/* ---------- départ ---------- */
const sans3d = () => { html.classList.remove('monde'); html.classList.add('plate'); formulaire(); };
async function depart() {
  $$('a[href],link[href]').forEach(a => { if (!/^(#|mailto:|https?:)/.test(a.getAttribute('href'))) a.href = a.href; });
  if (!html.classList.contains('monde')) return sans3d(); try { M.ouvre($('#c')); } catch (e) { return sans3d(); }
  cam = new THREE.PerspectiveCamera(42, 1, .06, 190); cam3 = new THREE.PerspectiveCamera(42, 1, .06, 190); M.vue.dpr = TEST ? 1 : haute; cadreCam(); const mesurer = () => mes ? (mes.remove(), mes = null) : document.body.append(mes = Object.assign(document.createElement('p'), { id: 'mes' })); if (location.hash === '#mesure') mesurer(); addEventListener('keydown', e => { if (e.shiftKey && e.altKey && e.code === 'KeyM') mesurer(); });
  try { history.scrollRestoration = 'manual'; } catch (e) {} const nom = page.dataset.page; const co = M.communes(); await document.fonts.load('600 40px Geist', 'NOVA').catch(() => {}); V = await prepare(nom, location.hash); await co; relie(); arrive(location.hash); formulaire(); if (TEST) return; await compile(V);
  const vues = garde.prend('nova-saut') || location.hash.length > 1 && location.hash !== '#mesure'; if (nom === 'accueil' && !vues) { requestAnimationFrame(t => { der = t; tour(t); }); html.classList.add('pret'); const e = avec => { if (S.entre) return; S.entre = true; scrollTo(0, 0); S.t0 = performance.now(); html.classList.add('dedans'); if (avec) { son.lance(true); dit(bs, son.actif); } tousFilms().forEach(f => f.v || f.vid && f.im && f.joue()); page.focus({ preventScroll: true }); }; $('#go').onclick = () => e(true); $('#sans').onclick = () => e(false); }
  else { S.entre = true; ouvreFixe = 99; $('#porte') && $('#porte').remove(); html.classList.add('pret', 'dedans', 'direct'); M.noircit(); F.uP.value = calme ? 1 : 0; F.uPc.value.set(.5, .54); passe = { t: 0 }; occupe = true; requestAnimationFrame(t => { der = t; tour(t); }); }
}
let tr_ = 0; addEventListener('resize', () => { if (!V) return; clearTimeout(tr_); tr_ = setTimeout(async () => { const o = vue.portrait, w = vue.L; if (innerWidth === w && doigt) return; cadreCam(); const p = V.page, t = S.t; V = p === 'galerie' ? await VI.galerie(V.id) : await VI[p](); if (o !== vue.portrait) relie(); mesure(); vaA(Math.min(t, V.max), true); }, 160); });
document.addEventListener('visibilitychange', () => { son.veille(document.hidden); if (document.hidden && !L.hidden) lv.pause(); });
if (TEST) window.photo = async (nom, h, t, ouvre = 99, m, tt = 5) => { const v = await prepare(nom, h || ''); V = v; if (page.dataset.page !== nom) { page.dataset.page = nom; } if (v.plus) await v.plus; relie(); S.entre = true; S.poudre = 1; S.ouvre = ouvre; S.t = S.vise = t; S.now = tt; html.classList.add('dedans', 'pret'); $('#porte') && $('#porte').remove(); if (m) { S.mx = m[0]; S.my = m[1]; S.souris = true; } S.sx = S.mx * .5; S.sy = S.my * .5; place(); const Q = troncon(t).salle, d = new THREE.Vector3(); for (const s of [Q, v.portail && v.portail.S].filter(Boolean)) for (const k in s.ecrans) { const E = s.ecrans[k]; if (E.f) await E.f.image(); if (E.f2) await E.f2.image(); } tousFilms().forEach(f => f.mesure()); v.maj(t, S); if (m) { lampe(1, Q); U.uLampe.value.w = 1.2; } image(1, true); image(1, true); textes(); return $('#c').toDataURL('image/jpeg', .92); };
window.NOVA = { S, F, get V() { return V; }, aller, lire, vaA };
depart().catch(e => { console.error(e); sans3d(); });
