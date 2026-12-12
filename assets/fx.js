/* NOVA FOR VISION · effets « pixel » communs à tout le site.
   - Apparition : à l'arrivée à l'écran, une grille de pixels fins de la couleur du fond se défait en vague ; le front
     reste sombre et seuls quelques petits pixels (les hautes lumières) brillent d'un glow blanc doux.
   - Titres remplis d'un film : l'effet reste dans les lettres, quelques pixels débordent autour du contour.
   - Transition entre les pages : l'écran se couvre de pixels, la page suivante se découvre de la même façon.
   - Zoom lent : chaque image se dézoome doucement pendant qu'elle traverse l'écran ; aucune image ne reste figée.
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

  /* ---------- Le moteur : une grille fine, des blocs de plusieurs tailles ----------
     L'image est découpée en pixels fins (4 à 7 px) regroupés en blocs : quelques gros blocs de 8 × 8 pixels,
     beaucoup de blocs de 4 × 4 et 2 × 2, et une majorité de pixels seuls ; les pixels seuls suivent une trame
     ordonnée (Bayer 4 × 4), ce qui donne un front fin et détaillé plutôt qu'un damier de gros carrés.
     Au front de la vague : un dégradé sombre (la couleur du fond qui s'efface lentement), et seulement les
     « hautes lumières » (quelques petits pixels près du bord d'attaque) passent au blanc, avec un halo doux.
     Le calcul se fait sur une petite image (un point par pixel de la grille), agrandie sans lissage : net et rapide.
     mode « in »   : la grille couvre, puis s'efface en vague (apparition) ;
     mode « out »  : la grille arrive en vague et couvre (départ de page) ;
     mode « swap » : la nouvelle image (o.src) se pose pixel par pixel sur l'ancienne.
     o.glyph : sur un titre rempli d'un film, l'effet reste dans les lettres (le canevas passe sous le masque du texte)
     et quelques pixels débordent autour du contour, pour la profondeur. */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const rgbOf = c => { const m = String(c).match(/[\d.]+/g) || [11, 12, 14]; return [+m[0] | 0, +m[1] | 0, +m[2] | 0]; };
  const inOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

  // la forme des lettres d'un titre, à la résolution de la grille (avec une marge autour)
  const glyphField = (host, k, f, gw, gh, m) => {
    const EW = gw + 2 * m, EH = gh + 2 * m;
    const c = mk(EW * f, EH * f), x = c.getContext('2d');
    const cs = getComputedStyle(k);
    x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    const hr = host.getBoundingClientRect();
    const mark = document.createElement('i'); mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    k.insertBefore(mark, k.firstChild); const base = mark.getBoundingClientRect().bottom; mark.remove();
    const ox = m * f - hr.left, oy = m * f - hr.top, rg = document.createRange();
    const tw = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      const t = n.textContent;
      for (let j = 0; j < t.length; j++) {
        if (/\s/.test(t[j])) continue;
        rg.setStart(n, j); rg.setEnd(n, j + 1);
        const r = rg.getBoundingClientRect();
        x.fillText(t[j], r.left + ox, base + oy);
      }
    }
    const s = mk(EW, EH), sx = s.getContext('2d');
    sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
    sx.drawImage(c, 0, 0, EW, EH);
    const d = sx.getImageData(0, 0, EW, EH).data, C = new Float32Array(EW * EH);
    for (let i = 0; i < C.length; i++) C[i] = d[i * 4 + 3] / 255;
    // distance au contour (en pixels de grille), pour les pixels hors des lettres
    const D = new Float32Array(EW * EH);
    for (let i = 0; i < D.length; i++) D[i] = C[i] >= .4 ? 0 : 1e6;
    const R2 = 1.4142;
    for (let y = 0; y < EH; y++) for (let xx = 0; xx < EW; xx++) {
      const i = y * EW + xx; let v = D[i]; if (!v) continue;
      if (xx > 0) v = Math.min(v, D[i - 1] + 1);
      if (y > 0) { v = Math.min(v, D[i - EW] + 1); if (xx > 0) v = Math.min(v, D[i - EW - 1] + R2); if (xx < EW - 1) v = Math.min(v, D[i - EW + 1] + R2); }
      D[i] = v;
    }
    for (let y = EH - 1; y >= 0; y--) for (let xx = EW - 1; xx >= 0; xx--) {
      const i = y * EW + xx; let v = D[i]; if (!v) continue;
      if (xx < EW - 1) v = Math.min(v, D[i + 1] + 1);
      if (y < EH - 1) { v = Math.min(v, D[i + EW] + 1); if (xx < EW - 1) v = Math.min(v, D[i + EW + 1] + R2); if (xx > 0) v = Math.min(v, D[i + EW - 1] + R2); }
      D[i] = v;
    }
    return { C, D, EW, EH };
  };

  function wipe(host, o = {}) {
    if (!host || !host.isConnected) return null;
    const mode = o.mode || 'in', dur = o.dur || 1600, dir = o.dir || 'right', fixed = !!o.fixed;
    const w = fixed ? innerWidth : host.clientWidth, h = fixed ? innerHeight : host.clientHeight;
    if (w < 8 || h < 8) { if (o.done) o.done(); return null; }
    if (host._px) host._px.stop();
    const glyphEl = o.glyph ? host.querySelector('.ft-k') : null;

    // la grille : 30 à 45 000 pixels selon la surface
    const f = o.cell || clamp(Math.round(Math.sqrt(w * h / (fixed ? 40000 : 32000))), 3, 7);
    const gw = Math.ceil(w / f), gh = Math.ceil(h / f), N = gw * gh, seed = Math.random() * 100;
    const ox = o.fromX != null ? o.fromX / w : null;
    const baseAt = (px, py) => {
      if (ox != null) return Math.abs(px - ox) * .9 + py * .1;
      if (dir === 'left') return (1 - px) * .82 + py * .1;
      if (dir === 'up') return (1 - py) * .82 + px * .1;
      if (dir === 'down') return py * .82 + px * .1;
      return px * .82 + py * .1;
    };
    const T = new Float32Array(N), H = new Float32Array(N), S = new Uint8Array(N);
    const SPLIT = { 8: .86, 4: .76, 2: .6 };
    const block = (bx, by, s) => {
      const r = rnd(bx * 7.13 + by * 131.7 + s * 3.3, seed);
      if (s > 1 && r < SPLIT[s]) { const hs = s / 2; block(bx, by, hs); block(bx + hs, by, hs); block(bx, by + hs, hs); block(bx + hs, by + hs, hs); return; }
      const nb = rnd(bx * 3.1 + by * 17.3 + s * .7, seed + 3);
      const cx = (bx + s / 2) / gw, cy = (by + s / 2) / gh;
      for (let y = by, ye = Math.min(by + s, gh); y < ye; y++) for (let x = bx, xe = Math.min(bx + s, gw); x < xe; x++) {
        const i = y * gw + x;
        let t = (s > 2 ? baseAt(cx, cy) : baseAt(x / gw, y / gh)) * .8 + nb * .2;
        if (s <= 2) t += (BAYER[(y & 3) * 4 + (x & 3)] / 15 - .5) * .07 + (rnd(i, seed + 1) - .5) * .04;
        T[i] = t; S[i] = s; H[i] = s <= 2 ? rnd(i, seed + 2) : 0;
      }
    };
    for (let by = 0; by < gh; by += 8) for (let bx = 0; bx < gw; bx += 8) block(bx, by, 8);

    // le canevas visible, et les petites images de calcul
    const cv = document.createElement('canvas');
    cv.className = fixed ? 'px-page' : glyphEl ? 'px-cv px-under' : 'px-cv';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    const ctx = cv.getContext('2d'); ctx.scale(DPR, DPR);
    const GW = gw * f, GH = gh * f;
    const low = mk(gw, gh), lx = low.getContext('2d'), imV = lx.createImageData(gw, gh), V32 = new Uint32Array(imV.data.buffer);
    const glo = mk(gw, gh), gx = glo.getContext('2d'), imG = gx.createImageData(gw, gh), G32 = new Uint32Array(imG.data.buffer);
    const half = mk(Math.ceil(gw / 2), Math.ceil(gh / 2)), hx = half.getContext('2d');
    const qua = mk(Math.ceil(gw / 4), Math.ceil(gh / 4)), qx = qua.getContext('2d');
    const fill = o.color || bgOf(fixed ? document.body : host.parentElement || host);
    const [R, G, B] = rgbOf(fill), CB = (B << 16) | (G << 8) | R;
    const GLOW = (255 << 16) | (242 << 8) | 232;     // blanc à peine froid
    const HT = o.hot || (fixed ? .955 : .88);           // seuil des hautes lumières : quelques petits pixels près du bord d'attaque
    const E = .18, GW_ = fixed ? .22 : .34;      // largeur du front ; part du front où les hautes lumières peuvent briller

    // remplacement d'image : la nouvelle image à pleine résolution, et le masque des pixels déjà posés
    let pic = null, msk = null, mx = null, imM = null, M32 = null;
    if (mode === 'swap' && o.src) {
      const iw = o.src.naturalWidth || o.src.videoWidth, ih = o.src.naturalHeight || o.src.videoHeight;
      if (!iw || !ih) { if (o.done) o.done(); return null; }
      pic = mk(cv.width, cv.height);
      const pc = pic.getContext('2d'), sc = Math.max(cv.width / iw, cv.height / ih);
      pc.drawImage(o.src, (cv.width - iw * sc) * .5, (cv.height - ih * sc) * .5, iw * sc, ih * sc);
      msk = mk(gw, gh); mx = msk.getContext('2d'); imM = mx.createImageData(gw, gh); M32 = new Uint32Array(imM.data.buffer);
    }

    // titre : les pixels qui débordent du contour des lettres
    let sp = null;
    if (glyphEl) {
      const m = 6, gf = glyphField(host, glyphEl, f, gw, gh, m);
      const idx = [], dist = [], st = [], sh = [];
      for (let y = 0; y < gf.EH; y++) for (let x = 0; x < gf.EW; x++) {
        const i = y * gf.EW + x, dd = gf.D[i];
        if (gf.C[i] >= .35 || dd < 1 || dd > m) continue;
        const pr = .62 * Math.pow(1 - (dd - 1) / m, 1.6);
        if (rnd(i, seed + 5) > pr) continue;
        idx.push(i); dist.push(dd);
        st.push(baseAt((x - m) / gw, (y - m) / gh) * .8 + rnd(i, seed + 6) * .2 + (BAYER[(y & 3) * 4 + (x & 3)] / 15 - .5) * .07);
        sh.push(rnd(i, seed + 7));
      }
      const scv = document.createElement('canvas');
      scv.className = 'px-spill'; scv.setAttribute('aria-hidden', 'true');
      const SW = gf.EW * f, SH = gf.EH * f;
      scv.width = Math.round(SW * DPR); scv.height = Math.round(SH * DPR);
      scv.style.width = SW + 'px'; scv.style.height = SH + 'px';
      const sctx = scv.getContext('2d'); sctx.scale(DPR, DPR);
      const sl = mk(gf.EW, gf.EH), slx = sl.getContext('2d'), imS = slx.createImageData(gf.EW, gf.EH), S32 = new Uint32Array(imS.data.buffer);
      const sg = mk(gf.EW, gf.EH), sgx = sg.getContext('2d'), imSG = sgx.createImageData(gf.EW, gf.EH), SG32 = new Uint32Array(imSG.data.buffer);
      const sh2 = mk(Math.ceil(gf.EW / 2), Math.ceil(gf.EH / 2)), sh2x = sh2.getContext('2d');
      sp = { cv: scv, ctx: sctx, idx: Int32Array.from(idx), dist: Float32Array.from(dist), T: Float32Array.from(st), H: Float32Array.from(sh), m, SW, SH, sl, slx, imS, S32, sg, sgx, imSG, SG32, sh2, sh2x };
      const place = () => { const r = host.getBoundingClientRect(); scv.style.transform = `translate3d(${(r.left + scrollX - m * f).toFixed(1)}px,${(r.top + scrollY - m * f).toFixed(1)}px,0)`; };
      sp.place = place; place();
    }

    // le halo des hautes lumières : la petite image des pixels brillants, réduite deux fois (donc floutée), puis agrandie avec lissage
    const bloom = (c, srcCv, h2, h2x, q4, q4x, W, Hh) => {
      h2x.globalCompositeOperation = 'copy'; h2x.imageSmoothingEnabled = true; h2x.drawImage(srcCv, 0, 0, h2.width, h2.height);
      h2x.globalCompositeOperation = 'lighter'; h2x.drawImage(srcCv, 0, 0, h2.width, h2.height); h2x.drawImage(srcCv, 0, 0, h2.width, h2.height);
      c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true;
      c.globalAlpha = .85; c.drawImage(h2, 0, 0, W, Hh);
      if (q4) {
        q4x.globalCompositeOperation = 'copy'; q4x.imageSmoothingEnabled = true; q4x.drawImage(h2, 0, 0, q4.width, q4.height);
        q4x.globalCompositeOperation = 'lighter'; q4x.drawImage(h2, 0, 0, q4.width, q4.height);
        c.globalAlpha = .55; c.drawImage(q4, 0, 0, W, Hh);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.imageSmoothingEnabled = false; c.drawImage(srcCv, 0, 0, W, Hh);     // le cœur : net
    };

    let t0 = 0, raf = 0, stopped = false;
    const frame = now => {
      if (stopped) return;
      if (!t0) t0 = now;
      const p = clamp((now - t0) / dur, 0, 1);
      const q = -.08 + (mode === 'out' ? inOut(p) : ease(p)) * (1.1 + E);
      let hot = false;
      for (let i = 0; i < N; i++) {
        const d = q - T[i];
        let A = 0, g = -1;
        if (mode === 'in') { if (d < 0) A = 255; else if (d < E) { g = d / E; A = 242 * Math.pow(1 - g, 1.7); } }
        else if (mode === 'out') { if (d >= E) A = 255; else if (d >= 0) { g = d / E; A = 242 * Math.pow(g, 1.7); } }
        else { M32[i] = d >= 0 ? 0xffffffff : 0; if (d >= 0 && d < E) { g = d / E; A = 150 * Math.pow(1 - g, 1.7); } }
        V32[i] = ((A | 0) << 24 | CB) >>> 0;
        if (g >= 0 && g < GW_ && S[i] <= 2 && H[i] > HT) {
          const a = (H[i] - HT) / (1 - HT) * (1 - g / GW_);
          G32[i] = (((a * 255) | 0) << 24 | GLOW) >>> 0; hot = true;
        } else G32[i] = 0;
      }
      ctx.clearRect(0, 0, w, h);
      lx.putImageData(imV, 0, 0);
      if (pic) {
        mx.putImageData(imM, 0, 0);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(pic, 0, 0); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.globalCompositeOperation = 'destination-in'; ctx.imageSmoothingEnabled = false; ctx.drawImage(msk, 0, 0, GW, GH);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.imageSmoothingEnabled = false; ctx.drawImage(low, 0, 0, GW, GH);
      if (hot) { gx.putImageData(imG, 0, 0); bloom(ctx, glo, half, hx, qua, qx, GW, GH); }

      // les pixels qui débordent du titre : gris sombre, quelques-uns brillent ; ils ne vivent que le temps du front
      if (sp) {
        sp.place();
        sp.S32.fill(0); sp.SG32.fill(0);
        let sh = false;
        for (let k = 0; k < sp.idx.length; k++) {
          const d = q - sp.T[k]; if (d < 0 || d >= E) continue;
          const g = d / E, i = sp.idx[k], dd = sp.dist[k];
          if (sp.H[k] > .9 && g < .35) { const a = (sp.H[k] - .9) / .1 * (1 - g / .35) * (1 - dd / (sp.m + 2)); sp.SG32[i] = (((a * 255) | 0) << 24 | GLOW) >>> 0; sh = true; }
          else { const a = Math.pow(1 - g, 1.3) * (.34 - dd * .035); if (a > 0) sp.S32[i] = (((a * 255) | 0) << 24 | (232 << 16) | (220 << 8) | 205) >>> 0; }
        }
        const c2 = sp.ctx; c2.clearRect(0, 0, sp.SW, sp.SH);
        sp.slx.putImageData(sp.imS, 0, 0); c2.imageSmoothingEnabled = false; c2.drawImage(sp.sl, 0, 0, sp.SW, sp.SH);
        if (sh) { sp.sgx.putImageData(sp.imSG, 0, 0); bloom(c2, sp.sg, sp.sh2, sp.sh2x, null, null, sp.SW, sp.SH); }
      }
      if (p < 1) raf = requestAnimationFrame(frame);
      else finish();
    };
    const finish = () => {
      if (stopped) return;
      stopped = true; cancelAnimationFrame(raf);
      if (host._px === api) host._px = null;
      if (sp) sp.cv.remove();
      if (mode === 'swap') { if (o.done) o.done(); requestAnimationFrame(() => cv.remove()); return; }
      if (mode !== 'out' || !o.keep) cv.remove();
      if (o.done) o.done();
    };
    const api = { stop: () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); cv.remove(); if (sp) sp.cv.remove(); if (host._px === api) host._px = null; } };
    host._px = api;
    if (fixed) document.body.appendChild(cv);
    else if (glyphEl) host.insertBefore(cv, glyphEl);
    else host.appendChild(cv);
    if (sp) document.body.appendChild(sp.cv);
    if (mode === 'in') { ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h); }    // première image : tout couvert, sans trou
    raf = requestAnimationFrame(frame);
    return api;
  }
  window.NovaFX = { wipe, motionOn };

  /* ---------- Apparition des images ---------- */
  // seulement les grands moments : le titre de chaque page (dans les lettres) ; les autres sections appellent NovaFX.wipe elles-mêmes
  const REVEAL = [
    ['.ph .ft, .ct-ft', { dur: 2600, glyph: true }, true],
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

  /* ---------- Zoom lent au défilement ---------- */
  const ZOOM = [
    ['.fin-m img', .14], ['.fc-m img', .08], ['.sc-m img', .08], ['.ct-pic img', .12],
    ['.camp-film > img', .1], ['.camp-film video', .05], ['.door-media video', .06],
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
  const armScramble = () => $$('.mk-t, .mk-r, .hint, .label, .sk-k, .dr2-k, .dr2-w, .ci-no, .sel-c .sel-n').forEach(el => {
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
    wipe(document.body, { mode: 'out', fixed: true, dur: 620, dir: 'up', keep: true, color: getComputedStyle(document.body).backgroundColor, done: () => { location.href = url.href; } });
    setTimeout(() => { location.href = url.href; }, 1500);   // filet de sécurité
  });
  // retour arrière : la page revient du cache du navigateur, on retire le voile
  addEventListener('pageshow', ev => { if (!ev.persisted) return; leaving = false; $$('.px-page').forEach(c => c.remove()); root.classList.remove('px-in'); });

  /* ---------- Lignes de fond ----------
     Dans les sections marquées data-lines : deux ou trois grandes courbes très fines, derrière le contenu,
     qui glissent un peu moins vite que la page (parallaxe) et pivotent à peine. */
  const LINES = [
    'M-80 120 L640 500 Q720 545 640 590 L-80 970 M-80 400 L330 610 Q410 655 330 700 L-80 910 M1520 80 Q1020 450 1520 820',
    'M1520 160 L820 520 Q740 565 820 610 L1520 960 M-80 60 Q460 420 -80 860',
    'M-80 780 Q520 300 1520 120 M-80 880 Q620 420 1520 260',
  ];
  const lns = [];
  $$('[data-lines]').forEach((sec, i) => {
    const d = document.createElement('div'); d.className = 'bgl'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<svg viewBox="0 0 1440 900" preserveAspectRatio="none"><path d="${LINES[i % LINES.length]}"/></svg>`;
    sec.prepend(d); lns.push({ sec, svg: d.firstChild, k: i % 2 ? -1 : 1, last: '' });
  });
  if (lns.length) {
    let lr = 0;
    const lt = () => {
      lr = 0; if (!motionOn()) return;
      const vh = innerHeight;
      lns.forEach(l => {
        const r = l.sec.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        const c = (r.top + Math.min(r.height, vh * 1.5) / 2 - vh / 2) / vh;
        const v = `translate3d(${(c * 30 * l.k).toFixed(1)}px,${(c * 90).toFixed(1)}px,0) rotate(${(c * 1.6 * l.k).toFixed(2)}deg)`;
        if (v !== l.last) { l.last = v; l.svg.style.transform = v; }
      });
    };
    addEventListener('scroll', () => { if (!lr) lr = requestAnimationFrame(lt); }, { passive: true });
    lt();
  }

  /* ---------- Images de fin de page : elles arrivent en lames, puis changent toutes les cinq secondes ----------
     L'image est découpée en lames verticales qui s'ouvrent l'une après l'autre, l'image glissant un peu à l'intérieur ;
     ensuite, tant que la fin de page est à l'écran, l'image suivante (data-swipe) arrive de la même façon, de droite à gauche. */
  const swipeFin = m => {
    const base = m.querySelector(':scope > img'); if (!base || m._sw) return;
    m._sw = true;
    const list = [base.getAttribute('src'), ...(m.dataset.swipe || '').split('|').filter(Boolean)];
    let i = 0, timer = 0, seen = false, busy = false, shown = false;
    const run = (url, up, done) => {
      busy = true;
      const lay = document.createElement('div'); lay.className = 'fsw'; lay.setAttribute('aria-hidden', 'true');
      const n = innerWidth > 760 ? 9 : 5, cs = getComputedStyle(base), pos = cs.objectPosition, sc = cs.scale && cs.scale !== 'none' ? cs.scale : '1';
      let last = null;
      for (let k = 0; k < n; k++) {
        const L = (k / n * 100).toFixed(3), R = ((k + 1) / n * 100).toFixed(3), r = (100 - R).toFixed(3);
        const st = document.createElement('div'); st.className = 'fsw-s';
        const im = document.createElement('img'); im.alt = ''; im.src = url; im.style.objectPosition = pos; im.style.scale = sc;
        st.appendChild(im); lay.appendChild(st);
        const order = up ? Math.abs(k - (n - 1) / 2) : n - 1 - k;
        const opt = { duration: 1250, delay: order * 85, easing: 'cubic-bezier(.76,0,.14,1)', fill: 'both' };
        st.animate([{ clipPath: up ? `inset(100% ${r}% 0% ${L}%)` : `inset(0% ${r}% 0% ${R}%)` }, { clipPath: `inset(0% ${r}% 0% ${L}%)` }], opt);
        last = im.animate([{ transform: up ? 'translate3d(0,14%,0) scale(1.18)' : 'translate3d(10%,0,0) scale(1.12)' }, { transform: 'none' }], { ...opt, duration: 1700 });
      }
      base.after(lay);
      last.finished.then(() => {
        const end = () => { requestAnimationFrame(() => lay.remove()); busy = false; done && done(); };
        if (base.getAttribute('src') === url) return end();
        base.removeAttribute('srcset'); base.removeAttribute('sizes'); base.src = url; (base.decode ? base.decode() : Promise.resolve()).then(end, end);
      }, () => { lay.remove(); busy = false; });
    };
    const next = () => {
      timer = 0;
      if (!seen || busy || !motionOn() || list.length < 2) return;
      const j = (i + 1) % list.length, pre = new Image();
      pre.onload = () => run(list[j], false, () => { i = j; if (seen) timer = setTimeout(next, 5200); });
      pre.src = list[j];
    };
    const reveal = () => {
      shown = true;
      const pre = new Image();
      pre.onload = () => { m.classList.remove('sw-wait'); run(list[0], true, () => { if (seen) timer = setTimeout(next, 4200); }); };
      pre.onerror = () => m.classList.remove('sw-wait');
      pre.src = list[0];
    };
    if (motionOn()) m.classList.add('sw-wait');
    new IntersectionObserver(es => {
      seen = es[0].isIntersecting;
      if (seen && !shown) { if (motionOn()) reveal(); else { shown = true; m.classList.remove('sw-wait'); } return; }
      if (seen && !timer && !busy) timer = setTimeout(next, 2600);
      if (!seen && timer) { clearTimeout(timer); timer = 0; }
    }, { threshold: .3 }).observe(m);
  };
  $$('.fin-m').forEach(swipeFin);

  /* ---------- Départ ---------- */
  const arrive = () => {
    const t = +store.get(); store.set(null);
    if (!root.classList.contains('px-in')) return;
    const intro = root.classList.contains('intro-run');      // l'intro avec l'étoile a déjà son propre rideau
    if (!motionOn() || intro || !(Date.now() - t < 6000)) { root.classList.remove('px-in'); return; }
    wipe(document.body, { mode: 'in', fixed: true, dur: 1150, dir: 'up', color: getComputedStyle(document.body).backgroundColor });
    root.classList.remove('px-in');
  };
  arrive();
  armReveals(); armZoom(); armScramble(); kickZ();
  // le bouton « Mouvement » : coupé, tout s'affiche ; relancé, les effets reprennent pour ce qui n'est pas encore apparu
  new MutationObserver(() => {
    if (!motionOn()) { waiting.forEach((cfg, el) => { const c = el.querySelector(':scope > .px-wait'); if (c) c.remove(); }); $$('.px-cv, .px-spill').forEach(c => c.remove()); $$('.fin-m.sw-wait').forEach(m => m.classList.remove('sw-wait')); }
    kickZ();
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  // les onglets de Projets montrent des parties jusque-là cachées : on les prépare quand ils s'ouvrent
  new MutationObserver(() => { armReveals(); armZoom(); armScramble(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('load', kickZ);
})();
