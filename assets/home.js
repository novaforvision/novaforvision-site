/* NOVA FOR VISION · accueil « récit » : manifeste, sélection, éventail des projets, services.
   Les trois premières parties sont épinglées et suivent le défilement, seulement quand le mouvement est activé
   (le bouton « Mouvement » du haut et le réglage « Réduire les animations » sont respectés : classe .motion-off posée par site.js).
   Lecture des mesures au début de chaque image, écritures ensuite ; rien ne tourne quand ces parties sont loin de l'écran. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const outC = t => 1 - Math.pow(1 - t, 3);
  const inOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const desk = matchMedia('(min-width:761px)');
  const isEN = (root.lang || '').slice(0, 2) === 'en';
  const motionOn = () => !root.classList.contains('motion-off');
  // n'écrit une valeur que si elle change
  const put = (el, prop, val) => { const c = el._hv || (el._hv = {}); if (c[prop] === val) return; c[prop] = val; if (prop.charCodeAt(0) === 45) el.style.setProperty(prop, val); else el.style[prop] = val; };
  const f3 = v => v.toFixed(3);

  const parts = [];   // { el, live(), layout(), frame(p) }
  let sy = 0, vh = innerHeight;

  /* ---------- Manifeste ---------- */
  const mf = $('#manifeste');
  if (mf) {
    const lines = $$('.mf-l', mf);
    // découpe en mots ; le passage surligné reste d'un seul tenant
    const units = lines.map(l => {
      const out = [];
      [...l.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { l.insertBefore(document.createTextNode(w), n); return; }
            const s = document.createElement('span'); s.className = 'mw'; s.textContent = w; l.insertBefore(s, n); out.push(s);
          });
          n.remove();
        } else if (n.nodeType === 1) { n.classList.add('mw'); out.push(n); }
      });
      return out;
    });
    const hl = $('.mf-hl', mf), coda = $('.mf-c', mf);
    // fenêtres de défilement (0 à 1) : chaque phrase arrive, les deux premières passent au gris, puis le surlignage, la dernière phrase, le texte du studio
    const WIN = [[.03, .17], [.19, .33], [.36, .50], [.66, .78]];
    const DIM = [[.20, .30], [.37, .47]];
    const HL = [.52, .64], CODA = [.82, .93];
    const reset = () => {
      units.flat().forEach(u => { u.style.opacity = ''; u.style.filter = ''; u.style.transform = ''; u._hv = null; });
      lines.forEach(l => { l.style.removeProperty('--d'); l._hv = null; });
      hl.style.removeProperty('--h'); hl.style.removeProperty('--eo'); hl._hv = null;
      coda.style.opacity = ''; coda.style.transform = ''; coda._hv = null;
    };
    parts.push({
      el: mf, live: () => motionOn(), reset,
      frame(p) {
        const perWord = fine.matches;
        lines.forEach((l, i) => {
          const [a, b] = WIN[i], us = units[i], n = us.length;
          us.forEach((u, k) => {
            const off = perWord ? (k / Math.max(1, n)) * (b - a) * .55 : 0;
            const t = outC(seg(p, a + off, b - (perWord ? (b - a) * .45 : 0) + off));
            put(u, 'opacity', t >= 1 ? '' : (.04 + .96 * t).toFixed(3));
            put(u, 'filter', t >= 1 ? '' : `blur(${((1 - t) * 14).toFixed(1)}px)`);
            put(u, 'transform', t >= 1 ? '' : `translate3d(0,${((1 - t) * .22).toFixed(3)}em,0)`);
          });
          if (i < 2) put(l, '--d', f3(outC(seg(p, DIM[i][0], DIM[i][1]))));
        });
        const h = inOut(seg(p, HL[0], HL[1]));
        put(hl, '--h', f3(h));
        put(hl, '--eo', f3(Math.min(1, h * 10, (1 - h) * 10)));
        const c = outC(seg(p, CODA[0], CODA[1]));
        put(coda, 'opacity', c >= 1 ? '' : f3(c));
        put(coda, 'transform', c >= 1 ? '' : `translate3d(0,${((1 - c) * 16).toFixed(1)}px,0)`);
      }
    });
  }

  /* ---------- Sélection : la planche s'éteint image par image, la caméra entre dans celle qui reste ---------- */
  const sel = $('#selection');
  if (sel) {
    const grid = $('.sel-g', sel), top = $('.sel-top', sel), end = $('.sel-end', sel), cnt = $('.sel-n', sel);
    const pick = $('.sel-t.pick', grid), vid = $('video', pick);
    const vis = () => $$('.sel-t', grid).filter(t => t.offsetParent !== null);
    let tiles = [], others = [], at = [], L = null, lastN = -1;
    const order = () => {
      tiles = vis(); others = tiles.filter(t => t !== pick);
      // ordre d'extinction fixe (le même à chaque visite), et entrée en cascade depuis l'image retenue
      at = others.map((t, i) => .06 + (((Math.sin(i * 91.7 + 3.1) * 43758.5) % 1 + 1) % 1) * .33);
      const pr = pick.getBoundingClientRect();
      others.forEach(t => { const r = t.getBoundingClientRect(); const d = Math.hypot(r.left - pr.left, r.top - pr.top); t.style.setProperty('--td', (d / 2400).toFixed(3) + 's'); });
      cnt.parentNode.lastChild.textContent = ' / ' + tiles.length; cnt.textContent = String(tiles.length); lastN = -1;
    };
    const layout = () => {
      grid.style.transform = ''; grid._hv = null;
      const pin = sel.querySelector('.sel-pin').getBoundingClientRect(), g = grid.getBoundingClientRect(), r = pick.getBoundingClientRect();
      L = { vw: pin.width, vh: pin.height, cx: r.left - pin.left + r.width / 2, cy: r.top - pin.top + r.height / 2, ox: r.left - g.left + r.width / 2, oy: r.top - g.top + r.height / 2, w: pick.offsetWidth, h: pick.offsetHeight };
      grid.style.transformOrigin = `${L.ox.toFixed(1)}px ${L.oy.toFixed(1)}px`;
      order();
    };
    const reset = () => {
      grid.style.transform = ''; grid.style.transformOrigin = ''; grid._hv = null;
      $$('.sel-t', grid).forEach(t => { t.style.removeProperty('--k'); t.style.removeProperty('--td'); t._hv = null; });
      pick.style.removeProperty('--o'); top.style.opacity = ''; top.style.transform = ''; top._hv = null;
      end.style.removeProperty('--e'); end._hv = null; cnt.textContent = String(vis().length);
      if (vid) vid.pause();
    };
    // entrée de la planche à l'arrivée
    new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); sel.classList.add('in'); $$('img', grid).forEach(im => { im.loading = 'eager'; }); }, { rootMargin: '0px 0px -20% 0px' }).observe(sel);
    if (vid) vid.addEventListener('playing', () => vid.classList.add('rdy'));
    parts.push({
      el: sel, live: () => motionOn(), reset, layout,
      frame(p) {
        if (!L) layout();
        // 1. les images s'éteignent une à une ; le compteur descend
        let n = tiles.length;
        others.forEach((t, i) => { const k = seg(p, at[i], at[i] + .035); if (k > .5) n--; put(t, '--k', f3(k)); });
        if (n !== lastN) { lastN = n; cnt.textContent = String(n); }
        put(pick, '--o', f3(seg(p, .38, .44) * (1 - seg(p, .56, .64)) * .9));
        // 2. la caméra entre dans l'image retenue, jusqu'à remplir l'écran
        const z = inOut(seg(p, .46, .88));
        const S = Math.max(L.vw / L.w, L.vh / L.h) * 1.002, sc = 1 + (S - 1) * z;
        const drift = (seg(p, 0, .46) - .5) * 28 * (1 - z);
        const tx = (L.vw / 2 - L.cx) * z + drift, ty = (L.vh / 2 - L.cy) * z;
        put(grid, 'transform', `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
        const hd = seg(p, .44, .54);
        put(top, 'opacity', hd >= 1 ? '0' : f3(1 - hd));
        put(top, 'transform', `translate3d(0,${(-36 * hd).toFixed(1)}px,0)`);
        put(end, '--e', f3(outC(seg(p, .9, .97))));
        // 3. le film de l'image retenue : chargé à l'approche, joué pendant l'entrée de la caméra
        if (vid) {
          if (p > .25 && !vid.getAttribute('src')) vid.src = vid.dataset.src;
          if (z > .04 && vid.paused) { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); }
          else if (z <= .02 && !vid.paused) vid.pause();
        }
      }
    });
  }

  /* ---------- Projets : l'éventail se range en planche ---------- */
  const fl = $('#films');
  if (fl) {
    const grid = $('.fl-g', fl), cards = $$('.fc', fl), n = cards.length;
    let slots = [], gw = 0, gh = 0, settled = true;
    const layout = () => {
      // positions des cartes dans la planche (offsetLeft / offsetTop ignorent les transformations en cours)
      gw = grid.offsetWidth; gh = grid.offsetHeight;
      slots = cards.map(c => ({ x: c.offsetLeft + c.offsetWidth / 2, y: c.offsetTop + $('.fc-m', c).offsetHeight / 2, w: c.offsetWidth }));
    };
    const reset = () => { cards.forEach(c => { c.style.transform = ''; c.style.removeProperty('--cap'); c.style.zIndex = ''; c._hv = null; }); settled = true; };
    const JIT = cards.map((c, i) => Math.sin(i * 12.9898 + 4.1) * .5 + Math.sin(i * 3.7) * .5);   // désordre fixe, le même à chaque visite
    // ordre de rangement : du centre de l'éventail vers les bords
    const order = cards.map((c, i) => Math.abs(i - (n - 1) / 2)).map((d, i) => ({ d, i })).sort((a, b) => a.d - b.d).reduce((o, e, k) => { o[e.i] = k; return o; }, []);
    parts.push({
      el: fl, live: () => motionOn() && desk.matches, reset, layout,
      frame(p) {
        if (!slots.length) layout();
        const cw = slots[0] ? slots[0].w : 200;
        const R = Math.max(gh * 1.7, cw * 3.2), A = 27, sc0 = 1.5;
        const cx = gw / 2, cy = gh / 2 - R * (1 - Math.cos(A * Math.PI / 180)) / 2;
        const spread = outC(seg(p, .0, .24));
        const drift = (seg(p, .0, .4) - .5) * 4;           // l'éventail tourne un peu pendant qu'on le regarde
        const cap = outC(seg(p, .84, .94));
        settled = p >= .84;
        cards.forEach((c, i) => {
          // au départ, une pile de tirages un peu en désordre ; puis l'éventail s'ouvre
          const j = JIT[i] * (1 - spread);
          const a = (lerp(-A, A, i / (n - 1)) * spread + drift + j * 9) * Math.PI / 180;
          const fx = cx + R * Math.sin(a) + j * 26, fy = cy + R - R * Math.cos(a) + JIT[(i + 5) % n] * 14 * (1 - spread);
          const o = order[i] / (n - 1) * .18;
          const g = inOut(seg(p, .4 + o, .66 + o));
          const s = slots[i];
          const dx = (fx - s.x) * (1 - g), dy = (fy - s.y) * (1 - g);
          const rot = (a * 180 / Math.PI) * (1 - g), scl = lerp(sc0, 1, g);
          put(c, 'transform', g >= 1 ? '' : `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${scl.toFixed(3)})`);
          put(c, '--cap', f3(cap));
        });
      }
    });
    // au survol (souris), l'aperçu du film joue ; le fichier n'est demandé qu'à ce moment-là
    cards.forEach(c => {
      const v = $('video', c); if (!v) return;
      v.addEventListener('playing', () => v.classList.add('rdy'));
      c.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || !motionOn() || !settled) return;
        if (!v.getAttribute('src')) v.src = v.dataset.src;
        const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
      });
      c.addEventListener('pointerleave', () => { v.pause(); v.classList.remove('rdy'); });
    });
  }

  /* ---------- Services : la ligne qui s'écrit, les trois prestations à des profondeurs différentes ---------- */
  const sv = $('.sv2');
  if (sv) {
    const ty = $('.sv2-ty', sv), txt = $('.ty', ty), caret = $('.ty-c', ty);
    const chars = [...txt.textContent].map(ch => { const s = document.createElement('span'); s.className = 'ty-ch'; s.textContent = ch; return s; });
    txt.textContent = ''; chars.forEach(s => txt.appendChild(s));
    if (motionOn()) {
      chars.forEach(s => s.classList.add('off'));
      new IntersectionObserver((es, io) => {
        if (!es[0].isIntersecting) return; io.disconnect();
        ty.classList.add('typing'); let k = 0;
        const step = () => {
          if (!motionOn()) { chars.forEach(s => s.classList.remove('off')); ty.classList.remove('typing'); return; }
          chars[k].classList.remove('off'); chars[k].after(caret); k++;
          if (k < chars.length) setTimeout(step, /[.,]/.test(chars[k - 1].textContent) ? 260 : 46);
          else setTimeout(() => ty.classList.remove('typing'), 1400);
        };
        setTimeout(step, 500);
      }, { threshold: 1, rootMargin: '0px 0px -12% 0px' }).observe(ty);
    }
    // les cartes flottent à trois profondeurs ; l'image glisse un peu dans son cadre, en sens inverse
    const scs = $$('.sc', sv), SPD = [-64, 46, -28], meds = scs.map(c => $$('.sc-m > img, .sc-m > video', c));
    parts.push({
      el: sv, live: () => motionOn(),
      reset: () => { scs.forEach(c => { c.style.transform = ''; c._hv = null; }); meds.flat().forEach(m => { m.style.translate = ''; m._hv = null; }); },
      frame() {
        const r = sv.getBoundingClientRect(), k = desk.matches ? 1 : .35;
        const d = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1.2, 1.2);
        scs.forEach((c, i) => {
          put(c, 'transform', `translate3d(0,${(d * SPD[i] * k).toFixed(1)}px,0)`);
          meds[i].forEach(m => put(m, 'translate', `0 ${(-d * SPD[i] * .32 * k).toFixed(1)}px`));
        });
      }
    });
    // les films des cartes jouent quand on les voit
    const vids = $$('.sc-m > video', sv);
    vids.forEach(v => v.addEventListener('playing', () => v.classList.add('rdy')));
    const vIO = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting && motionOn()) { if (!v.getAttribute('src')) v.src = v.dataset.src; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
      else v.pause();
    }), { threshold: .2 });
    vids.forEach(v => vIO.observe(v));
    // Campagnes : les images de campagne se remplacent en pixels, toutes les quatre secondes, tant que la carte est visible
    $$('.sc-m[data-cycle]', sv).forEach(m => {
      const img = $('img', m), list = [img.getAttribute('src'), ...m.dataset.cycle.split('|')];
      let i = 0, timer = 0, seen = false;
      const pre = list.map((u, k) => { if (!k) return img; const im = new Image(); im.decoding = 'async'; return { u, im }; });
      const next = () => {
        timer = 0; if (!seen || !motionOn() || !window.NovaFX) return;
        const j = (i + 1) % list.length, src = j ? pre[j].im : null;
        const go = el => NovaFX.wipe(m, { mode: 'swap', src: el, dur: 1500, dir: j % 2 ? 'right' : 'left', done: () => { img.src = list[j]; i = j; timer = setTimeout(next, 4000); } });
        if (!j) { const im = new Image(); im.onload = () => go(im); im.src = list[0]; return; }
        const im = pre[j].im;
        if (!im.src) im.src = pre[j].u;
        if (im.complete && im.naturalWidth) go(im); else im.onload = () => go(im);
      };
      new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen && !timer) timer = setTimeout(next, 2200); if (!seen && timer) { clearTimeout(timer); timer = 0; } }, { threshold: .3 }).observe(m);
    });
  }

  /* ---------- Boucle : uniquement quand une partie est proche de l'écran ---------- */
  const near = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => { const pt = parts.find(x => x.el === e.target); if (!pt) return; if (e.isIntersecting) near.add(pt); else near.delete(pt); kick(); }), { rootMargin: '60% 0px' });
  const apply = () => {
    parts.forEach(pt => {
      const on = !!pt.live();
      if (on === pt.on) return;
      pt.on = on;
      pt.el.classList.toggle('live', on);
      if (!on) pt.reset && pt.reset();
    });
    measure();
  };
  const measure = () => {
    vh = innerHeight;
    parts.forEach(pt => { pt.top = pt.el.getBoundingClientRect().top + scrollY; pt.h = pt.el.offsetHeight; pt.layout && pt.on && pt.layout(); });
  };
  let raf = 0;
  const tick = () => {
    raf = 0;
    sy = scrollY;
    near.forEach(pt => {
      if (!pt.on) return;
      const dist = Math.max(1, pt.h - vh);
      pt.frame(clamp((sy - pt.top) / dist, 0, 1));
    });
    if (near.size) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && near.size) raf = requestAnimationFrame(tick); };
  parts.forEach(pt => io.observe(pt.el));
  apply();
  // le bouton « Mouvement » change la classe de la page : on bascule entre la version épinglée et la version simple
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['class'] });
  if (desk.addEventListener) desk.addEventListener('change', apply);
  // les hauteurs changent (polices chargées, images, fenêtre) : on relit les positions
  let rzW = innerWidth;
  addEventListener('resize', () => { if (!fine.matches && innerWidth === rzW) return; rzW = innerWidth; measure(); kick(); }, { passive: true });
  new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
  if (document.fonts) document.fonts.ready.then(() => { measure(); kick(); });
  addEventListener('load', () => { measure(); kick(); });
})();
