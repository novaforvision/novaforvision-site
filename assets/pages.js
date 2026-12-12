/* NOVA FOR VISION · Projets, Services, Studio, Contact : titres remplis par un film, mur qui dérive, films qui s'ouvrent,
   liste des prestations qui se remplit d'images, texte du studio qui s'allume, métiers à l'horizontale.
   Le mouvement suit le réglage du site (bouton « Mouvement », « Réduire les animations ») : classe .motion-off posée par site.js.
   Mesures au début de chaque image, écritures ensuite ; rien ne tourne quand ces parties sont loin de l'écran. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const desk = matchMedia('(min-width:761px)');
  const motionOn = () => !root.classList.contains('motion-off');
  const fastNet = (() => { const c = navigator.connection; return !(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''))); })();
  const put = (el, prop, val) => { const c = el._pv || (el._pv = {}); if (c[prop] === val) return; c[prop] = val; if (prop.charCodeAt(0) === 45) el.style.setProperty(prop, val); else el.style[prop] = val; };
  // data-start : la boucle reprend après le logo du film, pas au tout début du fichier
  const startAt = v => {
    if (v._st) return; v._st = true;
    const st = parseFloat(v.dataset.start || '0'); if (!(st > 0)) return;
    v.loop = false;
    const go = () => { try { v.currentTime = st; } catch (e) {} };
    v.addEventListener('loadedmetadata', () => { if (v.currentTime < st) go(); });
    v.addEventListener('ended', () => { go(); const p = v.play(); if (p && p.catch) p.catch(() => {}); });
  };
  const play = v => { if (!v) return; startAt(v); if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  let vh = innerHeight;

  /* ---------- Titres remplis par un film ---------- */
  const fts = $$('.ft');
  // le mot prend toute la largeur disponible, sans dépasser un tiers de la hauteur de l'écran
  const fit = () => {
    fts.forEach(ft => {
      if (!ft.classList.contains('fit')) return;
      const k = $('.ft-k', ft), box = ft.parentElement;
      k.style.fontSize = '100px';
      const w = k.scrollWidth, avail = box.clientWidth - (parseFloat(getComputedStyle(box).paddingLeft) || 0) - (parseFloat(getComputedStyle(box).paddingRight) || 0);
      const fs = Math.min(100 * avail / Math.max(1, w) * .995, vh * (desk.matches ? .34 : .2));
      k.style.fontSize = fs.toFixed(1) + 'px';
    });
  };
  fts.forEach(ft => {
    const v = $('video', ft); if (!v) return;
    if (ft.classList.contains('hov')) {
      // lien « Suivant » : le film n'est demandé et ne joue qu'au survol
      const a = ft.closest('a') || ft;
      a.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || !motionOn() || !fastNet) return; ft.classList.add('on'); play(v); });
      a.addEventListener('pointerleave', () => { ft.classList.remove('on'); v.pause(); });
      return;
    }
    // premier écran : le film joue tant que le mot est à l'écran ; à l'arrêt, son image fixe reste dans les lettres
    let vis = false;
    const sync = () => { if (vis && motionOn()) play(v); else v.pause(); };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; sync(); }, { threshold: .05 }).observe(ft);
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- Parties qui suivent le défilement ---------- */
  const parts = [];

  // mur d'images qui dérive : chaque rangée avance seule, plus vite et un peu penchée quand on défile ; les films du mur jouent
  $$('.dw').forEach(dw => {
    const rows = $$('.dw-t', dw), dir = [-1, 1], spd = [.022, .034];
    let x = [0, 0], last = performance.now(), lastY = scrollY, w = rows.map(r => r.scrollWidth / 2), sk = 0;
    const vids = $$('video', dw);
    vids.forEach(v => v.addEventListener('playing', () => v.classList.add('rdy')));
    let vis = false;
    const syncV = () => vids.forEach(v => { if (vis && motionOn()) play(v); else v.pause(); });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; syncV(); }, { threshold: .05 }).observe(dw);
    new MutationObserver(syncV).observe(root, { attributes: true, attributeFilter: ['class'] });
    parts.push({
      el: dw, loop: true, live: () => motionOn(), layout: () => { w = rows.map(r => r.scrollWidth / 2); },
      reset: () => rows.forEach(r => { r.style.removeProperty('--dx'); r.style.removeProperty('--sk'); r._pv = null; }),
      frame() {
        const now = performance.now(), dt = Math.min(64, now - last); last = now;
        const dy = scrollY - lastY; lastY = scrollY;
        sk += (clamp(dy * .35, -6, 6) - sk) * .12;
        rows.forEach((r, i) => {
          x[i] += dir[i] * (dt * spd[i] + Math.abs(dy) * .5);
          if (x[i] <= -w[i]) x[i] += w[i]; if (x[i] > 0) x[i] -= w[i];
          put(r, '--dx', x[i].toFixed(1) + 'px');
          put(r, '--sk', (sk * (i ? -1 : 1)).toFixed(2) + 'deg');
        });
      }
    });
  });

  // films des campagnes : ils s'ouvrent jusqu'aux bords en arrivant au milieu de l'écran
  const films = $$('.p-projets .camp-film');
  films.forEach(f => parts.push({
    el: f, live: () => motionOn(), reset: () => { f.style.removeProperty('--ci'); f._pv = null; },
    frame() {
      const r = f.getBoundingClientRect();
      put(f, '--ci', clamp((r.top - vh * .12) / (vh * .62), 0, 1).toFixed(3));
    }
  }));

  // Studio : le texte s'allume mot après mot ; à chaque passage clé, ses détails arrivent et flottent dans les marges
  const stx = $('.stx');
  if (stx) {
    const p = $('.stx-p', stx), words = [], gStart = [];
    const walk = (node, g) => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; } const s2 = document.createElement('span'); s2.className = 'sw'; s2.textContent = w; frag.appendChild(s2); if (g != null && gStart[g] == null) gStart[g] = words.length; words.push(s2); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n, n.dataset.g != null ? +n.dataset.g : g);
    });
    walk(p, null);
    const fls = $$('.fl-i, .fl-d', stx).map(el => ({ el, g: +el.dataset.g, z: parseFloat(getComputedStyle(el).getPropertyValue('--z')) || .6, shown: false }));
    const tcEl = $('.fl-tc', stx);
    const show = f => {
      if (f.shown) return; f.shown = true;
      if (f.el.classList.contains('fl-i') && window.NovaFX && motionOn()) { f.el.classList.add('in'); NovaFX.wipe(f.el, { mode: 'in', dur: 1700, dir: f.el.offsetLeft > innerWidth / 2 ? 'left' : 'right' }); }
      else f.el.classList.add('in');
    };
    parts.push({
      el: stx, pin: true, live: () => motionOn(),
      reset: () => { words.forEach(w => { w.style.opacity = ''; w._pv = null; }); fls.forEach(f => { f.el.style.transform = ''; f.el._pv = null; }); },
      frame(t) {
        const n = words.length, head = clamp((t - .05) / .78, 0, 1) * (n + 6);
        words.forEach((w, i) => put(w, 'opacity', (.14 + .86 * clamp((head - i) / 6, 0, 1)).toFixed(3)));
        fls.forEach(f => {
          if (!f.shown && gStart[f.g] != null && head > gStart[f.g] + 1) show(f);
          // chaque détail flotte à sa profondeur : il monte pendant qu'on descend, plus ou moins vite
          put(f.el, 'transform', `translate3d(0,${((.5 - t) * f.z * 300).toFixed(1)}px,0)`);
        });
        if (tcEl) { const fr = Math.floor(t * 25 * 40), v = `01:00:${String(Math.floor(fr / 25 / 60) % 60).padStart(2, '0')}:${String(Math.floor(fr / 25) % 60).padStart(2, '0')}:${String(fr % 25).padStart(2, '0')}`; if (tcEl.textContent !== v) tcEl.textContent = v; }
      }
    });
    // sans mouvement : tout est là
    if (!motionOn()) fls.forEach(f => f.el.classList.add('in'));
  }

  // Studio : de l'idée à l'image ; la phrase s'écrit, le plan se dessine, l'image se pose en pixels sur le plan
  const idee = $('.idee');
  if (idee) {
    const ex = $$('.idee-x li', idee).map(li => ({ q: li.dataset.q, name: li.dataset.name, plan: li.dataset.plan, img: li.dataset.img }));
    const qEl = $('.idee-q', idee), nEl = $('.idee-n', idee), nmEl = $('.idee-nm', idee), stp = $$('.idee-st li', idee);
    const frameEl = $('.idee-f', idee), plan = $('.idee-plan', idee), img = $('.idee-img', idee);
    const pre = ex.map(e => { const a = new Image(), b = new Image(); return { a, b, e }; });
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); pre.forEach(p2 => { p2.a.src = p2.e.plan; p2.b.src = p2.e.img; }); }, { rootMargin: '120% 0px' }).observe(idee);
    let cur = -1, built = false, busy = false, lastLen = -1, lastStep = -1;
    const setEx = i => {
      if (i === cur) return; cur = i; built = false; lastLen = -1;
      if (idee._px) idee._px.stop && idee._px.stop();
      if (frameEl._px) frameEl._px.stop();
      busy = false;
      plan.src = ex[i].plan; img.src = ex[i].img; img.classList.remove('on');
      nEl.textContent = String(i + 1).padStart(2, '0'); nmEl.textContent = ex[i].name;
    };
    const build = () => {
      if (built || busy) return; built = true;
      const FX = window.NovaFX, src = pre[cur].b;
      if (FX && src.complete && src.naturalWidth) { busy = true; FX.wipe(frameEl, { mode: 'swap', src, dur: 1900, dir: 'right', done: () => { img.classList.add('on'); busy = false; } }); }
      else img.classList.add('on');
    };
    parts.push({
      el: idee, pin: true, live: () => motionOn(),
      reset: () => { if (cur >= 0) { qEl.textContent = ex[cur].q; img.classList.add('on'); } qEl.classList.remove('typing'); stp.forEach((s2, k) => s2.classList.toggle('on', k === 2)); frameEl.style.removeProperty('--pl'); },
      frame(t) {
        const f = clamp(t, 0, .9999) * ex.length, i = Math.floor(f), u = f - i;
        setEx(i);
        const q = ex[i].q, len = Math.round(q.length * clamp((u - .03) / .27, 0, 1));
        if (len !== lastLen) { lastLen = len; qEl.textContent = q.slice(0, len); qEl.classList.toggle('typing', len < q.length); }
        put(frameEl, '--pl', clamp((u - .1) / .42, 0, 1).toFixed(3));
        const step = u < .3 ? 0 : u < .56 ? 1 : 2;
        if (step !== lastStep) { lastStep = step; stp.forEach((s2, k) => s2.classList.toggle('on', k === step)); }
        if (u >= .56) build();
        else if (built && !busy) { built = false; img.classList.remove('on'); }
      }
    });
  }

  /* ---------- Services : le déroulé ; l'étape au milieu de l'écran s'allume ---------- */
  const dr = $('.dr2');
  if (dr) {
    const items = $$('.dr2-i', dr), num = $('.dr2-n', dr), px = $$('.dr2-px i', dr), dvs = $$('.dv-l', dr);
    const typ = $('.dv-typ', dr), dvV = $('.dv-3 video', dr), dvPx = $('.dv-px', dr);
    let cur = -1, tyT = 0;
    // la vignette de l'étape : le brief s'écrit, le storyboard joue, l'image de production se construit en pixels
    const vignette = i => {
      dvs.forEach((l, k) => { l.classList.remove('on'); if (k === i) { void l.offsetWidth; l.classList.add('on'); } });
      clearTimeout(tyT);
      if (typ) {
        const full = typ.dataset.text;
        if (i === 0 && motionOn()) { let k = 0; typ.textContent = ''; const step = () => { typ.textContent = full.slice(0, ++k); if (k < full.length) tyT = setTimeout(step, /[.,]/.test(full[k - 1]) ? 240 : 38); }; tyT = setTimeout(step, 350); }
        else typ.textContent = full;
      }
      if (dvV) { if (i === 2 && motionOn()) play(dvV); else dvV.pause(); }
      if (dvPx && i === 3 && motionOn() && window.NovaFX) NovaFX.wipe(dvPx, { mode: 'in', dur: 2600, dir: 'down' });
    };
    const set = i => {
      if (i === cur) return; cur = i;
      items.forEach((it, k) => it.classList.toggle('on', k === i));
      px.forEach((q, k) => q.classList.toggle('on', k <= i));
      if (dvs.length) vignette(i);
      if (num) { num.textContent = String(i + 1).padStart(2, '0'); if (motionOn()) { num.classList.remove('roll'); void num.offsetWidth; num.classList.add('roll'); } }
    };
    parts.push({
      el: dr, live: () => true,
      frame() {
        const mid = vh * .5; let best = 0, bd = 1e9;
        items.forEach((it, k) => { const r = it.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = k; } });
        set(best);
      }
    });
    set(0);
  }

  /* ---------- Services : les prestations en cartes qui s'empilent ----------
     Chaque carte reste collée en haut pendant que la suivante monte par-dessus ; celle du dessous recule et s'assombrit.
     Le film de la carte du dessus joue ; au survol, l'image suit un peu la souris dans son cadre. */
  const sk = $('.sk');
  if (sk) {
    const cards = $$('.sk-c', sk), ins = cards.map(c => $('.sk-in', c)), mis = cards.map(c => $('.sk-mi', c)), vids = cards.map(c => $('video', c));
    vids.forEach(v => v && v.addEventListener('playing', () => v.classList.add('rdy')));
    // les cartes et leur texte entrent en montant ; le numéro se décode (fx.js)
    const inIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); inIO.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    cards.forEach(c => inIO.observe(c));
    let top = -1;
    const playTop = i => {
      if (i === top) return; top = i;
      vids.forEach((v, k) => { if (!v) return; if (k === i && motionOn()) play(v); else v.pause(); });
    };
    parts.push({
      el: sk, live: () => motionOn() && desk.matches,
      reset: () => { ins.forEach(el => { el.style.transform = ''; el.style.removeProperty('--dk'); el._pv = null; }); playTop(-1); },
      frame() {
        let cur = 0;
        cards.forEach((c, i) => {
          const r = c.getBoundingClientRect(), nx = cards[i + 1];
          let k = 0;
          if (nx) { const nr = nx.getBoundingClientRect(); k = clamp((r.top + r.height - nr.top) / (r.height * .9), 0, 1); }
          if (r.top < vh * .55) cur = i;
          put(ins[i], 'transform', k > 0 ? `scale(${(1 - .07 * k).toFixed(4)})` : '');
          put(ins[i], '--dk', (k * .72).toFixed(3));
        });
        playTop(cur);
      }
    });
    // sur téléphone (ou mouvement coupé), chaque film joue quand sa carte est à l'écran
    const vIO = new IntersectionObserver(es => es.forEach(e => {
      const v = $('video', e.target); if (!v || desk.matches) return;
      if (e.isIntersecting && motionOn()) play(v); else v.pause();
    }), { threshold: .5 });
    cards.forEach(c => vIO.observe(c));
    // au survol, l'image suit la souris dans son cadre
    if (fine.matches) cards.forEach((c, i) => {
      const m = mis[i]; let tx = 0, ty = 0, x = 0, y = 0, raf2 = 0;
      const loop = () => { raf2 = 0; x += (tx - x) * .12; y += (ty - y) * .12; m.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; if (Math.abs(tx - x) + Math.abs(ty - y) > .1) raf2 = requestAnimationFrame(loop); };
      c.addEventListener('pointermove', e => { if (!motionOn()) return; const r = m.parentElement.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * -26; ty = ((e.clientY - r.top) / r.height - .5) * -18; if (!raf2) raf2 = requestAnimationFrame(loop); });
      c.addEventListener('pointerleave', () => { tx = ty = 0; if (!raf2) raf2 = requestAnimationFrame(loop); });
    });
  }

  /* ---------- Boucle commune ---------- */
  const near = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => { const pt = parts.find(x => x.el === e.target); if (!pt) return; if (e.isIntersecting) near.add(pt); else near.delete(pt); kick(); }), { rootMargin: '40% 0px' });
  const measure = () => {
    vh = innerHeight;
    parts.forEach(pt => { if (pt.on && pt.layout) pt.layout(); });
    parts.forEach(pt => { pt.top = pt.el.getBoundingClientRect().top + scrollY; pt.h = pt.el.offsetHeight; });
  };
  const apply = () => {
    parts.forEach(pt => {
      const on = !!pt.live();
      if (on === pt.on) return;
      pt.on = on;
      if (pt.pin) pt.el.classList.toggle('live', on);
      if (!on && pt.reset) pt.reset();
    });
    measure(); kick();
  };
  let raf = 0;
  const tick = () => {
    raf = 0;
    let again = false;
    near.forEach(pt => {
      if (!pt.on) return;
      pt.frame(clamp((scrollY - pt.top) / Math.max(1, pt.h - vh), 0, 1));
      if (pt.loop) again = true;
    });
    if (again) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && near.size) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', kick, { passive: true });
  parts.forEach(pt => io.observe(pt.el));
  apply();
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (desk.addEventListener) desk.addEventListener('change', apply);
  let rzW = innerWidth;
  const relay = () => { fit(); measure(); kick(); };
  addEventListener('resize', () => { if (!fine.matches && innerWidth === rzW) return; rzW = innerWidth; relay(); }, { passive: true });
  new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
  fit();
  if (document.fonts) document.fonts.ready.then(relay);
  addEventListener('load', relay);
})();
