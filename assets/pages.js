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
  const dw = $('.dw');
  if (dw) {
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
  }

  // films des campagnes : ils s'ouvrent jusqu'aux bords en arrivant au milieu de l'écran
  const films = $$('.p-projets .camp-film');
  films.forEach(f => parts.push({
    el: f, live: () => motionOn(), reset: () => { f.style.removeProperty('--ci'); f._pv = null; },
    frame() {
      const r = f.getBoundingClientRect();
      put(f, '--ci', clamp((r.top - vh * .12) / (vh * .62), 0, 1).toFixed(3));
    }
  }));

  // Studio : le texte s'allume mot après mot pendant qu'on descend
  const stx = $('.stx');
  if (stx) {
    const p = $('.stx-p', stx), words = [];
    const walk = (node, k) => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; } const s = document.createElement('span'); s.className = 'sw'; s.textContent = w; frag.appendChild(s); words.push(s); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n, k || n.classList.contains('k'));
    });
    walk(p, false);
    parts.push({
      el: stx, pin: true, live: () => motionOn(),
      reset: () => words.forEach(w => { w.style.opacity = ''; w._pv = null; }),
      frame(t) {
        const n = words.length, head = clamp((t - .06) / .8, 0, 1) * (n + 6);
        words.forEach((w, i) => put(w, 'opacity', (.14 + .86 * clamp((head - i) / 6, 0, 1)).toFixed(3)));
      }
    });
  }

  // Studio : « Exigences », trois temps ; le texte change, l'image se remplace en fondu de pixels
  const ex = $('.ex');
  if (ex) {
    const steps = $$('.ex-s', ex), imgs = $$('.ex-i', ex), px = $$('.ex-px i', ex), frame = $('.ex-f', ex);
    let cur = 0, busy = false, want = 0;
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); imgs.forEach(im => { im.loading = 'eager'; }); }, { rootMargin: '100% 0px' }).observe(ex);
    const setText = i => { steps.forEach((s, k) => s.classList.toggle('on', k === i)); px.forEach((q, k) => q.classList.toggle('on', k <= i)); };
    const go = i => {
      want = i; if (busy || i === cur) return;
      const from = cur; cur = i; setText(i);
      const img = imgs[i], FX = window.NovaFX;
      const swap = () => { imgs.forEach((im, k) => im.classList.toggle('on', k === i)); };
      if (FX && motionOn() && img.complete && img.naturalWidth) {
        busy = true;
        FX.wipe(frame, { mode: 'swap', src: img, dur: 1000, density: 7, dir: i > from ? 'right' : 'left', done: () => { swap(); busy = false; if (want !== cur) go(want); } });
      } else swap();
    };
    setText(0);
    parts.push({
      el: ex, pin: true, live: () => motionOn(),
      reset: () => { busy = false; },
      frame(t) { go(Math.min(steps.length - 1, Math.floor(clamp((t - .02) / .9, 0, .999) * steps.length))); }
    });
  }

  /* ---------- Services : le déroulé ; l'étape au milieu de l'écran s'allume ---------- */
  const dr = $('.dr2');
  if (dr) {
    const items = $$('.dr2-i', dr), num = $('.dr2-n', dr), px = $$('.dr2-px i', dr);
    let cur = -1;
    const set = i => {
      if (i === cur) return; cur = i;
      items.forEach((it, k) => it.classList.toggle('on', k === i));
      px.forEach((q, k) => q.classList.toggle('on', k <= i));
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

  /* ---------- Services : la liste se remplit d'images ---------- */
  const sl = $('.sl');
  if (sl) {
    const rows = $$('.sl-r', sl);
    // une rangée de pixels sous chaque ligne, qui s'allume quand la ligne est active
    rows.forEach(r => { const b = document.createElement('span'); b.className = 'sl-px'; b.setAttribute('aria-hidden', 'true'); for (let k = 0; k < 28; k++) { const i = document.createElement('i'); i.style.setProperty('--i', k); b.appendChild(i); } r.appendChild(b); });
    const inIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; inIO.unobserve(e.target); e.target.classList.add('in'); }), { threshold: .3 });
    rows.forEach(r => inIO.observe(r));
    let act = -1;
    parts.push({
      el: sl, live: () => true,
      frame() {
        const lr = sl.getBoundingClientRect(), mid = vh * .5;
        const inView = lr.top < mid && lr.bottom > mid;
        sl.classList.toggle('scr', inView && motionOn());
        let best = -1, bd = 1e9;
        if (inView) rows.forEach((r, k) => { const q = r.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - mid); if (d < bd) { bd = d; best = k; } });
        if (best !== act) { act = best; rows.forEach((r, k) => r.classList.toggle('act', k === best)); }
      }
    });
    const pv = document.createElement('div'); pv.className = 'slp'; pv.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img'); img.alt = ''; img.decoding = 'async';
    const vid = document.createElement('video'); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'none';
    vid.addEventListener('playing', () => vid.classList.add('rdy'));
    // l'aperçu part après le logo du film (data-start de la ligne), et y revient en boucle
    vid.loop = false;
    vid.addEventListener('loadedmetadata', () => { const st = parseFloat(vid.dataset.start || '0'); if (st > 0 && vid.currentTime < st) try { vid.currentTime = st; } catch (e) {} });
    vid.addEventListener('ended', () => { try { vid.currentTime = parseFloat(vid.dataset.start || '0'); } catch (e) {} const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); });
    pv.append(img, vid); document.body.appendChild(pv);
    const m = { x: innerWidth / 2, y: innerHeight / 2, px: innerWidth / 2, py: innerHeight / 2, r: 0, on: false };
    let cur = -1, raf = 0;
    const draw = () => {
      raf = 0;
      const vx = m.x - m.px; m.px = lerp(m.px, m.x, .16); m.py = lerp(m.py, m.y, .16); m.r = lerp(m.r, clamp(vx * .08, -6, 6), .12);
      const w = pv.offsetWidth, h = pv.offsetHeight;
      const x = clamp(m.px + 28, 8, innerWidth - w - 8), y = clamp(m.py - h / 2, 8, innerHeight - h - 8);
      pv.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(motionOn() ? m.r : 0).toFixed(2)}deg)`;
      if (m.on || Math.abs(m.px - m.x) > .5) raf = requestAnimationFrame(draw);
    };
    const kickP = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const show = i => {
      if (i === cur) return; cur = i;
      rows.forEach((r, k) => r.classList.toggle('on', k === i));
      sl.classList.toggle('hov', i >= 0);
      if (i < 0) { pv.classList.remove('on'); vid.pause(); vid.classList.remove('rdy'); return; }
      const r = rows[i];
      if (img.getAttribute('src') !== r.dataset.img) img.src = r.dataset.img;
      // chaque nouvel aperçu arrive en fondu de pixels, avec le front lumineux
      if (window.NovaFX && motionOn()) window.NovaFX.wipe(pv, { mode: 'in', dur: 520, density: 5, color: '#0b0c0e', dir: 'right' });
      vid.pause(); vid.classList.remove('rdy');
      if (r.dataset.vid && motionOn() && fastNet) {
        if (vid.getAttribute('src') !== r.dataset.vid) { vid.dataset.start = r.dataset.start || '0'; vid.src = r.dataset.vid; }
        const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {});
      }
      pv.classList.add('on');
    };
    rows.forEach((r, i) => {
      r.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || !fine.matches || !desk.matches) return; if (!m.on) { m.px = e.clientX; m.py = e.clientY; } m.on = true; show(i); kickP(); });
      r.addEventListener('focusin', () => { rows.forEach((q, k) => q.classList.toggle('on', k === i)); });
      r.addEventListener('focusout', () => r.classList.remove('on'));
    });
    sl.addEventListener('pointerleave', () => { m.on = false; show(-1); });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; m.x = e.clientX; m.y = e.clientY; if (m.on) kickP(); }, { passive: true });
    addEventListener('scroll', () => { if (!m.on) return; const el = document.elementFromPoint(m.x, m.y); if (!el || !sl.contains(el)) { m.on = false; show(-1); } }, { passive: true });
    // les images sont prêtes avant le premier survol
    new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); rows.forEach(r => { const im = new Image(); im.src = r.dataset.img; }); }, { rootMargin: '50% 0px' }).observe(sl);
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
