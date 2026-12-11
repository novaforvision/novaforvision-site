/* NOVA FOR VISION · accueil « récit » : manifeste, avant / après, éventail des projets, services.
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

  /* ---------- Avant / après ---------- */
  const tf = $('#brut-fini');
  if (tf) {
    const frameEl = $('.tf-f', tf), seam = $('.tf-s', tf);
    const raws = $$('.tf-raw .tf-l', tf), fins = $$('.tf-fin .tf-l', tf);
    const btns = $$('.tf-ch button', tf), sts = btns.map(b => $('.st', b));
    const N = raws.length;
    const L = isEN ? { b: 'Raw', a: 'Final' } : { b: 'Brut', a: 'Fini' };
    let shot = -1, stLast = '', staticShot = 0, part = null;
    const show = i => {
      if (i === shot) return; shot = i;
      raws.forEach((l, k) => l.classList.toggle('on', k === i));
      fins.forEach((l, k) => l.classList.toggle('on', k === i));
      btns.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    const status = after => { const key = shot + (after ? 'a' : 'b'); if (key === stLast) return; stLast = key; sts.forEach((s, k) => { s.textContent = k === shot ? (after ? L.a : L.b) : ''; }); };
    const reset = () => { frameEl.style.removeProperty('--w'); frameEl.style.removeProperty('--so'); frameEl._hv = null; show(staticShot); status(true); };
    // les images des quatre plans se chargent quand on approche
    new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); $$('img', frameEl).forEach(im => { im.loading = 'eager'; }); }, { rootMargin: '120% 0px' }).observe(tf);
    btns.forEach((b, k) => b.addEventListener('click', () => {
      if (part && part.on) {
        // on va au plan demandé, rideau à moitié passé
        const dist = tf.offsetHeight - vh, top = tf.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top + dist * ((k + .5) / N), behavior: 'smooth' });
      } else { staticShot = k; show(k); status(true); }
    }));
    part = {
      el: tf, live: () => motionOn(), reset,
      frame(p) {
        const f = clamp(p * N, 0, N - .0001), i = Math.floor(f), s = f - i;
        show(i);
        const w = 1 - inOut(seg(s, .16, .76));   // 1 : plan brut entier ; 0 : plan fini entier
        put(frameEl, '--w', f3(w));
        put(frameEl, '--so', f3(Math.min(1, (1 - w) * 12, w * 12)));
        status(w < .5);
      }
    };
    parts.push(part);
    reset();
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
    const scs = $$('.sc', sv), SPD = [-36, 28, -14];
    parts.push({
      el: sv, live: () => motionOn() && desk.matches,
      reset: () => scs.forEach(c => { c.style.transform = ''; c._hv = null; }),
      frame() {
        const r = sv.getBoundingClientRect();
        const d = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1.2, 1.2);
        scs.forEach((c, i) => put(c, 'transform', `translate3d(0,${(d * SPD[i]).toFixed(1)}px,0)`));
      }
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
