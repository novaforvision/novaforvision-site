/* NOVA FOR VISION · effets « pixel » communs à tout le site.
   - Apparition : à l'arrivée à l'écran, un cache de la couleur du fond se défait en vague de pixels ; le front de la vague
     brille d'un glow blanc discret (quelques pixels gardent un liseré rouge ou cyan, à peine visible).
   - Transition entre les pages : l'écran se couvre de pixels, la page suivante se découvre de la même façon.
   - Zoom lent : chaque image se dézoome doucement pendant qu'elle traverse l'écran ; aucune image ne reste figée.
   - Survol : un balayage de pixels lumineux traverse l'image.
   - Repères : les noms de section et les précisions en mono se « décodent » en arrivant.
   Rien de tout cela ne joue si le mouvement est coupé (classe .motion-off, posée par site.js) : tout s'affiche directement. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOn = () => !root.classList.contains('motion-off') && !(reduceMQ.matches && root.classList.contains('motion-off'));
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };   // hasard fixe par case
  const ease = t => 1 - Math.pow(1 - t, 3);

  // couleur de fond réelle derrière un élément (premier parent qui a un fond)
  const bgOf = el => {
    for (let n = el; n && n !== document; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
    }
    return getComputedStyle(document.body).backgroundColor || '#0b0c0e';
  };

  /* ---------- Le moteur : une grille de cases dessinée sur un canevas ----------
     mode « in »    : les cases couvrent, puis disparaissent en vague (apparition) ;
     mode « out »   : les cases apparaissent en vague et couvrent (départ de page) ;
     mode « flash » : seul le front lumineux passe (survol). */
  function wipe(host, o = {}) {
    if (!host || !host.isConnected) return null;
    const mode = o.mode || 'in', dur = o.dur || 900, dir = o.dir || 'right', fixed = !!o.fixed;
    const w = fixed ? innerWidth : host.clientWidth, h = fixed ? innerHeight : host.clientHeight;
    if (w < 8 || h < 8) { if (o.done) o.done(); return null; }
    if (host._px) host._px.stop();
    const cv = document.createElement('canvas');
    cv.className = fixed ? 'px-page' : 'px-cv';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    const ctx = cv.getContext('2d'); ctx.scale(DPR, DPR);
    const cs = o.cell || clamp(Math.round(Math.min(w, h) / (o.density || 10)), 10, fixed ? 72 : 48);
    const cols = Math.ceil(w / cs), rows = Math.ceil(h / cs), seed = Math.random() * 100;
    const fill = o.color || bgOf(fixed ? document.body : host.parentElement || host);
    // seuil de chaque case : position dans le sens de la vague, plus un peu de hasard
    const T = new Float32Array(cols * rows), C = new Uint8Array(cols * rows);
    const ox = o.fromX != null ? o.fromX / w : null;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, r = rnd(i, seed), fx = cols > 1 ? x / (cols - 1) : 0, fy = rows > 1 ? y / (rows - 1) : 0;
      let base;
      if (ox != null) base = Math.abs(fx - ox) * .9 + fy * .1;
      else if (dir === 'left') base = (1 - fx) * .78 + fy * .08;
      else if (dir === 'up') base = (1 - fy) * .78 + fx * .08;
      else if (dir === 'down') base = fy * .78 + fx * .08;
      else base = fx * .78 + fy * .08;
      T[i] = base * .8 + r * .26;
      C[i] = r > .965 ? 1 : r < .035 ? 2 : 0;     // quelques cases : liseré rouge (1) ou cyan (2)
    }
    // mode « swap » : la nouvelle image (o.src, image ou vidéo) est préparée une fois, recadrée comme object-fit: cover
    let pic = null;
    if (mode === 'swap' && o.src) {
      const iw = o.src.naturalWidth || o.src.videoWidth, ih = o.src.naturalHeight || o.src.videoHeight;
      if (!iw || !ih) { if (o.done) o.done(); return null; }
      pic = document.createElement('canvas'); pic.width = cv.width; pic.height = cv.height;
      const pc = pic.getContext('2d'), sc = Math.max(cv.width / iw, cv.height / ih);
      const px = o.pos ? o.pos[0] : .5, py = o.pos ? o.pos[1] : .5;
      pc.drawImage(o.src, (cv.width - iw * sc) * px, (cv.height - ih * sc) * py, iw * sc, ih * sc);
    }
    const E = mode === 'flash' ? .12 : .16;          // largeur du front lumineux
    const peak = mode === 'flash' ? .5 : mode === 'swap' ? .6 : .85;
    let t0 = 0, raf = 0, stopped = false;
    const B = [[], [], [], []];                       // cases lumineuses, par intensité
    const frame = now => {
      if (stopped) return;
      if (!t0) t0 = now;
      const p = clamp((now - t0) / dur, 0, 1), q = (mode === 'in' ? ease(p) : p) * (1.04 + E);
      ctx.clearRect(0, 0, w, h);
      B.forEach(b => (b.length = 0));
      ctx.fillStyle = fill;
      ctx.beginPath();
      const sw = mode === 'swap' ? [] : null;
      for (let i = 0; i < T.length; i++) {
        const d = q - T[i];
        let cover = false, g = 0;
        if (mode === 'in') { if (d < 0) cover = true; else if (d < E) g = 1 - d / E; }
        else if (mode === 'swap') { if (d >= 0) { cover = true; if (d < E) g = 1 - d / E; } }
        else if (mode === 'out') { if (d >= E) cover = true; else if (d >= 0) { g = d / E; cover = d > E * .5; } }
        else if (d >= 0 && d < E) g = Math.sin(Math.PI * d / E);
        const x = (i % cols) * cs, y = Math.floor(i / cols) * cs;
        if (cover) { if (sw) sw.push(i); else ctx.rect(x, y, cs + .5, cs + .5); }
        if (g > .04) B[Math.min(3, Math.floor(g * 4))].push(i);
      }
      if (sw) sw.forEach(i => { const x = (i % cols) * cs, y = Math.floor(i / cols) * cs; ctx.drawImage(pic, x * DPR, y * DPR, (cs + .5) * DPR, (cs + .5) * DPR, x, y, cs + .5, cs + .5); });
      else ctx.fill();
      // le front : cases blanches, glow froid léger
      ctx.shadowColor = 'rgba(190,212,255,.75)'; ctx.shadowBlur = cs * .85;
      for (let k = 0; k < 4; k++) {
        const b = B[k]; if (!b.length) continue;
        ctx.fillStyle = `rgba(242,246,255,${(peak * (k + 1) / 4).toFixed(3)})`;
        ctx.beginPath();
        b.forEach(i => { const x = (i % cols) * cs, y = Math.floor(i / cols) * cs; ctx.rect(x + 1, y + 1, cs - 2, cs - 2); });
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      // liserés de couleur, très discrets, sur quelques cases du front
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) B[k].forEach(i => {
        if (!C[i]) return;
        const x = (i % cols) * cs, y = Math.floor(i / cols) * cs;
        ctx.strokeStyle = C[i] === 1 ? `rgba(255,96,96,${(.35 * k / 3).toFixed(2)})` : `rgba(110,225,255,${(.35 * k / 3).toFixed(2)})`;
        ctx.strokeRect(x + (C[i] === 1 ? -1.5 : 1.5) + .5, y + .5, cs - 1, cs - 1);
      });
      if (p < 1) raf = requestAnimationFrame(frame);
      else finish();
    };
    const finish = () => {
      if (stopped) return;
      stopped = true; cancelAnimationFrame(raf);
      if (mode === 'swap') { if (o.done) o.done(); requestAnimationFrame(() => cv.remove()); if (host._px === api) host._px = null; return; }
      if (mode !== 'out' || !o.keep) cv.remove();
      if (host._px === api) host._px = null;
      if (o.done) o.done();
    };
    const api = { stop: () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); cv.remove(); if (host._px === api) host._px = null; } };
    host._px = api;
    (fixed ? document.body : host).appendChild(cv);
    if (mode === 'in') { ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h); }    // première image : tout couvert, sans trou
    raf = requestAnimationFrame(frame);
    return api;
  }
  window.NovaFX = { wipe, motionOn };

  /* ---------- Apparition des images ---------- */
  const REVEAL = [
    ['.ph .ft, .ct-ft', { dur: 1100, density: 7 }, true],
    ['.dw', { dur: 1300, density: 6 }, true],
    ['.fc-m', { dur: 850 }],
    ['.sc-m', { dur: 900 }],
    ['.tf-f', { dur: 1100, density: 9 }],
    ['.fin-m', { dur: 1300, density: 9 }],
    ['.camp-film', { dur: 1200, density: 9 }],
    ['.vw-stage', { dur: 1000 }],
    ['.ba-box', { dur: 1000 }],
    ['.ex-f', { dur: 1100, density: 9 }],
    ['.ct-pic', { dur: 1100 }],
    ['.sl-m', { dur: 800 }],
    ['.door-media, .af-m', { dur: 900 }],
  ];
  const waiting = new Map();
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, cfg = waiting.get(el); if (!cfg) return;
    waiting.delete(el); revealIO.unobserve(el);
    const cover = el.querySelector(':scope > .px-wait');
    if (!motionOn()) { if (cover) cover.remove(); return; }
    const delay = cfg.first ? 120 : 0;
    setTimeout(() => {
      // le cache CSS est remplacé par le canevas dans la même image : pas d'éclair
      wipe(el, { ...cfg, dir: cfg.dir || 'right' });
      if (cover) requestAnimationFrame(() => cover.remove());
    }, delay);
  }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });

  const armReveals = () => {
    if (!motionOn()) return;
    REVEAL.forEach(([sel, cfg, first]) => $$(sel).forEach(el => {
      if (waiting.has(el) || el._pxDone || el.closest('[hidden]')) return;
      el._pxDone = true;
      const cs = getComputedStyle(el);
      if (cs.position === 'static') el.style.position = 'relative';
      const cover = document.createElement('i');
      cover.className = 'px-wait'; cover.setAttribute('aria-hidden', 'true');
      cover.style.setProperty('--pxbg', bgOf(el.parentElement || el));
      el.appendChild(cover);
      waiting.set(el, { ...cfg, first: !!first });
      revealIO.observe(el);
    }));
  };

  /* ---------- Balayage lumineux au survol ---------- */
  const HOVER = '.fc-m, .sc-m, .vw-stage, .camp-film, .ct-pic, .tf-f, .ba-box, .door-media, .dw-i, .dw-m';
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || !fine.matches || !motionOn()) return;
    const host = e.target.closest && e.target.closest(HOVER);
    if (!host || host.contains(e.relatedTarget) || host._px || waiting.has(host)) return;
    const now = performance.now(); if (now - (host._pxT || 0) < 1400) return; host._pxT = now;
    if (host.classList.contains('playing') || host.closest('.playing')) return;
    const r = host.getBoundingClientRect();
    wipe(host, { mode: 'flash', dur: 700, fromX: e.clientX - r.left });
  });

  /* ---------- Zoom lent au défilement ---------- */
  const ZOOM = [
    ['.fin-m img', .14], ['.fc-m img', .08], ['.sc-m img', .08], ['.ct-pic img', .12],
    ['.camp-film > img', .1], ['.camp-film video', .05], ['.sl-m img', .08], ['.tf-l img', .05], ['.door-media video', .06],
    ['.vw-f img', .05], ['.af-m img', .06],
  ];
  const zs = [], nearZ = new Set();
  const zIO = new IntersectionObserver(es => es.forEach(e => { const z = zs.find(q => q.el === e.target); if (!z) return; if (e.isIntersecting) nearZ.add(z); else nearZ.delete(z); kickZ(); }), { rootMargin: '20% 0px' });
  const armZoom = () => ZOOM.forEach(([sel, k]) => $$(sel).forEach(el => {
    if (el._pz) return; el._pz = true;
    el.classList.add('px-z'); const z = { el, k, box: el.parentElement, last: '' }; zs.push(z); zIO.observe(z.box);
  }));
  let zRaf = 0;
  const zTick = () => {
    zRaf = 0;
    const vh = innerHeight, on = motionOn();
    nearZ.forEach(z => {
      const r = z.box.getBoundingClientRect();
      // 0 : l'image entre par le bas ; 1 : elle sort par le haut. Elle se dézoome de 1+k à 1 en traversant l'écran.
      const c = clamp((vh - r.top) / (vh + r.height), 0, 1);
      const v = on ? (1 + z.k * (1 - c)).toFixed(4) : '1';
      if (v !== z.last) { z.last = v; z.el.style.setProperty('--pz', v); }
    });
  };
  const kickZ = () => { if (!zRaf && nearZ.size) zRaf = requestAnimationFrame(zTick); };
  addEventListener('scroll', kickZ, { passive: true });
  addEventListener('resize', kickZ, { passive: true });

  /* ---------- Repères qui se décodent ---------- */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·×—+#';
  const scramble = el => {
    const final = el.textContent; if (!final.trim()) return;
    const n = final.length, dur = Math.min(900, 380 + n * 18), t0 = performance.now();
    const at = [...final].map((ch, i) => (i / n) * .65 + Math.random() * .35);
    el.setAttribute('aria-label', final);
    const step = now => {
      const p = (now - t0) / dur;
      if (p >= 1 || !motionOn()) { el.textContent = final; el.removeAttribute('aria-label'); return; }
      let s = '';
      for (let i = 0; i < n; i++) { const ch = final[i]; s += (p >= at[i] || /\s/.test(ch)) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      el.textContent = s;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const sIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; sIO.unobserve(e.target); if (motionOn()) scramble(e.target); }), { threshold: 1 });
  const armScramble = () => $$('.mk-t, .mk-r, .hint, .label, .sl-n, .ex-n, .dr2-k, .dr2-w, .ci-no').forEach(el => {
    if (el._ps || el.children.length || !el.textContent.trim() || el.closest('.band')) return;
    el._ps = true; sIO.observe(el);
  });

  /* ---------- Transition entre les pages ---------- */
  const KEY = 'nova-px';
  const store = { get: () => { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }, set: v => { try { if (v) sessionStorage.setItem(KEY, v); else sessionStorage.removeItem(KEY); } catch (e) {} } };
  let leaving = false;
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || leaving) return;
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (a.target && a.target !== '_self' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname) return;          // même page (ancre, onglet) : rien
    if (!motionOn()) return;
    e.preventDefault();
    leaving = true;
    store.set(String(Date.now()));
    wipe(document.body, { mode: 'out', fixed: true, dur: 560, dir: 'up', density: 9, keep: true, color: getComputedStyle(document.body).backgroundColor, done: () => { location.href = url.href; } });
    setTimeout(() => { location.href = url.href; }, 1200);   // filet de sécurité
  });
  // retour arrière : la page revient du cache du navigateur, on retire le voile
  addEventListener('pageshow', ev => { if (!ev.persisted) return; leaving = false; $$('.px-page').forEach(c => c.remove()); root.classList.remove('px-in'); });

  /* ---------- Survol : un cadre de visée se pose sur ce qu'on survole ----------
     Au lieu de l'étoile qui grossit, quatre coins fins viennent encadrer le lien, le bouton ou l'image survolés,
     comme le cadre de mise au point d'une caméra ; l'étoile s'efface le temps du survol. */
  const curS = document.getElementById('cur-star');
  if (curS && fine.matches) {
    const cf = document.createElement('div'); cf.className = 'cf'; cf.setAttribute('aria-hidden', 'true');
    cf.innerHTML = '<i></i><i></i><i></i><i></i>';
    document.body.appendChild(cf);
    const TGT = 'a[href], button, [role="tab"], input, select, label[for], [data-cursor], .fc, .sc, .hs-c';
    const st = { el: null, x: 0, y: 0, w: 0, h: 0, tx: 0, ty: 0, tw: 0, th: 0, on: false, raf: 0, mx: 0, my: 0 };
    const big = el => { const r = el.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * .55; };
    const aim = () => {
      if (!st.el || !st.el.isConnected) return;
      const r = st.el.getBoundingClientRect();
      const media = r.width > 200 && r.height > 120;
      const pad = media ? -12 : 7;            // sur une image, les coins se posent à l'intérieur ; sur un lien, autour
      st.tx = r.left - pad; st.ty = r.top - pad; st.tw = r.width + pad * 2; st.th = r.height + pad * 2;
    };
    const loop = () => {
      st.raf = 0;
      if (st.on) aim(); else { st.tx = st.mx - 9; st.ty = st.my - 9; st.tw = 18; st.th = 18; }
      const k = .24;
      st.x += (st.tx - st.x) * k; st.y += (st.ty - st.y) * k; st.w += (st.tw - st.w) * k; st.h += (st.th - st.h) * k;
      cf.style.transform = `translate3d(${st.x.toFixed(1)}px,${st.y.toFixed(1)}px,0)`;
      cf.style.width = st.w.toFixed(1) + 'px'; cf.style.height = st.h.toFixed(1) + 'px';
      const moving = Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) + Math.abs(st.tw - st.w) + Math.abs(st.th - st.h) > .4;
      if (st.on || moving) st.raf = requestAnimationFrame(loop);
      else cf.classList.remove('vis');
    };
    const kickC = () => { if (!st.raf) st.raf = requestAnimationFrame(loop); };
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; st.mx = e.clientX; st.my = e.clientY; if (!st.on) { st.x = st.tx = st.mx - 9; st.y = st.ty = st.my - 9; } }, { passive: true });
    document.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse' || !root.classList.contains('cursor-on')) return;
      const t = e.target.closest && e.target.closest(TGT);
      if (!t || t === st.el) return;
      if (big(t) || t.closest('.pc, .lb')) { release(); return; }
      if (!st.on) { st.x = st.mx - 9; st.y = st.my - 9; st.w = st.h = 18; }
      st.el = t; st.on = true; cf.classList.add('vis', 'on'); root.classList.add('cf-on'); aim(); kickC();
    });
    const release = () => { if (!st.on) return; st.on = false; st.el = null; cf.classList.remove('on'); root.classList.remove('cf-on'); kickC(); };
    document.addEventListener('pointerout', e => { if (!st.el) return; const to = e.relatedTarget; if (to && st.el.contains(to)) return; if (st.el.contains(e.target)) release(); });
    addEventListener('scroll', () => { if (st.on) kickC(); }, { passive: true });
    document.addEventListener('pointerdown', () => { if (st.on) { cf.classList.add('press'); setTimeout(() => cf.classList.remove('press'), 180); } });
  }

  /* ---------- Départ ---------- */
  const arrive = () => {
    const t = +store.get(); store.set(null);
    if (!root.classList.contains('px-in')) return;
    const intro = root.classList.contains('intro-run');      // l'intro avec l'étoile a déjà son propre rideau
    if (!motionOn() || intro || !(Date.now() - t < 6000)) { root.classList.remove('px-in'); return; }
    wipe(document.body, { mode: 'in', fixed: true, dur: 820, dir: 'up', density: 9, color: getComputedStyle(document.body).backgroundColor });
    root.classList.remove('px-in');
  };
  arrive();
  armReveals(); armZoom(); armScramble(); kickZ();
  // le bouton « Mouvement » : coupé, tout s'affiche ; relancé, les effets reprennent pour ce qui n'est pas encore apparu
  new MutationObserver(() => {
    if (!motionOn()) { waiting.forEach((cfg, el) => { const c = el.querySelector(':scope > .px-wait'); if (c) c.remove(); }); $$('.px-cv').forEach(c => c.remove()); }
    kickZ();
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  // les onglets de Projets montrent des parties jusque-là cachées : on les prépare quand ils s'ouvrent
  new MutationObserver(() => { armReveals(); armZoom(); armScramble(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('load', kickZ);
})();
