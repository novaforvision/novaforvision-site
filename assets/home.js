/* NOVA FOR VISION · accueil « récit » : manifeste, détails, éventail des projets, services.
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

  /* ---------- Détails : un moniteur en motion design, piloté par le défilement ----------
     Quatre chapitres sans photo : le cadre change de format, la palette et la courbe de couleur bougent,
     une courbe d'animation se dessine, une forme d'onde se cale sur l'image. Deux curseurs (Mikail, Adem) travaillent dedans. */
  const dt = $('#details');
  if (dt) {
    const mon = $('.dt-mon', dt), lis = $$('.dt-s li', dt), EN = isEN;
    const NS = 'http://www.w3.org/2000/svg';
    const LBL = EN ? ['FRAMING', 'COLOUR', 'MOTION', 'SOUND'] : ['CADRE', 'COULEUR', 'MOUVEMENT', 'SON'];
    const PAL = [['LOEWE', ['#263F87', '#BB783A', '#D1A9A0', '#722727', '#20101C']], ['TEA STORM', ['#041412', '#163328', '#4B664D', '#7D937B', '#B8BDAD']]];
    const cur = (id, name, fill) => `<g id="${id}"><path d="M0 0 L0 15 L4 11 L7 18 L10 16.6 L7 10 L13 10 Z" fill="${fill}" stroke="#0b0c0e" stroke-width="1"/><rect x="15" y="17" width="${name.length * 6.6 + 14}" height="18" fill="${fill}"/><text x="22" y="30" class="dt-tm" fill="#0b0c0e">${name}</text></g>`;
    const bars = Array.from({ length: 96 }, (_, i) => `<rect class="wv" x="${(40 + i * 7.5).toFixed(1)}" width="4" y="280" height="1"/>`).join('');
    const ticks = Array.from({ length: 12 }, (_, i) => `<rect x="${40 + i * 60}" y="168" width="1" height="${i % 4 ? 6 : 12}" fill="rgba(255,255,255,.35)"/>`).join('');
    mon.innerHTML = `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid meet">
      <rect x=".5" y=".5" width="799" height="499" fill="none" stroke="rgba(255,255,255,.14)"/>
      <text id="dt-ch" x="24" y="36" class="dt-tm" fill="#8b8e96"></text>
      <text id="dt-rd" x="776" y="50" text-anchor="end" class="dt-wd"></text>
      <g id="g0"><line class="th" id="t1"/><line class="th" id="t2"/><line class="th" id="t3"/><line class="th" id="t4"/>
        <line class="cx" id="c1"/><line class="cx" id="c2"/><rect id="fr" fill="none" stroke="#f2f4f8" stroke-width="1.5"/>
        <rect class="hd" id="h0" width="7" height="7"/><rect class="hd" id="h1" width="7" height="7"/><rect class="hd" id="h2" width="7" height="7"/><rect class="hd" id="h3" width="7" height="7"/></g>
      <g id="g1"><text id="pn" x="40" y="104" class="dt-tm" fill="#8b8e96"></text>
        ${[0, 1, 2, 3, 4].map(k => `<rect id="pc${k}" x="40" y="${120 + k * 62}" width="230" height="52"/><text id="ph${k}" x="282" y="${152 + k * 62}" class="dt-tm" fill="#c9ccd3"></text>`).join('')}
        <rect x="440" y="110" width="320" height="320" fill="none" stroke="rgba(255,255,255,.18)"/>
        ${[1, 2, 3].map(k => `<line x1="${440 + k * 80}" y1="110" x2="${440 + k * 80}" y2="430" stroke="rgba(255,255,255,.07)"/><line x1="440" y1="${110 + k * 80}" x2="760" y2="${110 + k * 80}" stroke="rgba(255,255,255,.07)"/>`).join('')}
        <line x1="440" y1="430" x2="760" y2="110" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 5"/>
        <path id="cv" fill="none" stroke="#f2f4f8" stroke-width="2"/><rect id="cp1" class="hd" width="8" height="8"/><rect id="cp2" class="hd" width="8" height="8"/></g>
      <g id="g2"><rect x="40" y="100" width="420" height="300" fill="none" stroke="rgba(255,255,255,.14)"/>
        <path id="ez" fill="none" stroke="#f2f4f8" stroke-width="2" d="M60 380 C 230 380, 250 130, 440 120"/>
        <circle id="ezd" r="6" fill="#f2f4f8"/>
        <path d="M560 390 Q 590 140 750 150" fill="none" stroke="rgba(255,255,255,.16)" stroke-dasharray="2 6"/>
        ${[0, 1, 2, 3, 4, 5].map(k => `<rect id="gh${k}" class="ghs" width="26" height="26"/>`).join('')}
        <line x1="40" y1="450" x2="760" y2="450" stroke="rgba(255,255,255,.2)"/>
        ${[0, 1, 2, 3].map(k => `<rect class="kf" x="${100 + k * 190}" y="444" width="11" height="11" transform="rotate(45 ${105.5 + k * 190} 449.5)"/>`).join('')}
        <line id="ph" y1="430" y2="470" stroke="#f2f4f8"/><text id="fc" x="40" y="486" class="dt-tm" fill="#8b8e96"></text></g>
      <g id="g3">${ticks}${bars}<line id="sph" y1="150" y2="410" stroke="#f2f4f8"/>
        <g id="syn"><line id="syl" y1="150" y2="410" stroke="#f2f4f8" stroke-dasharray="4 4"/><rect id="syr" y="126" width="118" height="20" fill="#f2f4f8"/><text id="syt" y="140" class="dt-tm" fill="#0b0c0e"></text></g></g>
      ${cur('cA', 'Adem · NOVA', '#9da3ad')}${cur('cB', 'Mikail · NOVA', '#f2f4f8')}
    </svg>`;
    const q = id => mon.querySelector('#' + id), at = (el, o) => { for (const k in o) el.setAttribute(k, typeof o[k] === 'number' ? o[k].toFixed(1) : o[k]); };
    const G = [0, 1, 2, 3].map(k => q('g' + k)), ch = q('dt-ch'), rd = q('dt-rd'), wv = [...mon.querySelectorAll('.wv')], ghs = [0, 1, 2, 3, 4, 5].map(k => q('gh' + k));
    const ezP = q('ez'), ezL = ezP.getTotalLength(); ezP.style.strokeDasharray = ezL; 
    const RAT = [[16 / 9, '16:9'], [9 / 16, '9:16'], [1, '1:1'], [2.39, '2.39:1']];
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const noise = i => (Math.abs(Math.sin(i * .37) * Math.sin(i * .071 + 1)) * .75 + ((Math.sin(i * 12.9898) * 43758.5) % 1 + 1) % 1 * .25);
    let lastCh = -1;
    const draw = (t, now) => {
      const x = clamp(t, 0, .9999) * 4, c = Math.floor(x), u = x - c;
      if (c !== lastCh) { lastCh = c; lis.forEach((l, k) => l.classList.toggle('on', k === c)); ch.textContent = `CH 0${c + 1} · ${LBL[c]}`; }
      G.forEach((g, k) => { const d = Math.abs(x - (k + .5)), o = clamp(1 - (d - .42) / .08, 0, 1); g.style.opacity = o.toFixed(3); g.style.display = o > 0 ? '' : 'none'; });
      let ax = 900, ay = 520, bx = 900, by = 40;
      if (c === 0) {   // cadre : le format change, Adem tire la poignée
        const pp = u * 3, i = Math.min(2, Math.floor(pp)), f = ease(clamp((pp - i - .25) / .5, 0, 1));
        const r = RAT[i][0] + (RAT[i + 1][0] - RAT[i][0]) * f, lab = f < .5 ? RAT[i][1] : RAT[i + 1][1];
        let w = Math.min(680, 330 * r), h = w / r; const X = 400 - w / 2, Y = 275 - h / 2;
        at(q('fr'), { x: X, y: Y, width: w, height: h });
        at(q('t1'), { x1: X + w / 3, x2: X + w / 3, y1: Y, y2: Y + h }); at(q('t2'), { x1: X + 2 * w / 3, x2: X + 2 * w / 3, y1: Y, y2: Y + h });
        at(q('t3'), { y1: Y + h / 3, y2: Y + h / 3, x1: X, x2: X + w }); at(q('t4'), { y1: Y + 2 * h / 3, y2: Y + 2 * h / 3, x1: X, x2: X + w });
        at(q('c1'), { x1: 392, x2: 408, y1: 275, y2: 275 }); at(q('c2'), { x1: 400, x2: 400, y1: 267, y2: 283 });
        [[X, Y], [X + w, Y], [X, Y + h], [X + w, Y + h]].forEach(([hx, hy], k) => at(q('h' + k), { x: hx - 3.5, y: hy - 3.5 }));
        rd.textContent = lab; ax = X + w + 2; ay = Y + h + 2;
      } else if (c === 1) {   // couleur : la palette change, Mikail tire la courbe
        const pi = u < .5 ? 0 : 1, [nm, pal] = PAL[pi], wipe = ease(clamp((u - .45) / .12, 0, 1));
        q('pn').textContent = 'PALETTE · ' + nm;
        pal.forEach((hx, k) => { const r2 = q('pc' + k); r2.setAttribute('fill', hx); const e = ease(clamp((pi ? (u - .5) : u) * 5 - k * .35, 0, 1)); r2.setAttribute('width', (230 * e).toFixed(1)); q('ph' + k).textContent = hx.slice(0, 1 + Math.round(6 * e)); });
        const k2 = Math.sin(u * Math.PI * 2) * .5 + .5, p1x = 520, p1y = 340 + 40 * k2, p2x = 680, p2y = 200 - 50 * k2;
        q('cv').setAttribute('d', `M440 430 C ${p1x} ${p1y.toFixed(1)}, ${p2x} ${p2y.toFixed(1)}, 760 110`);
        at(q('cp1'), { x: p1x - 4, y: p1y - 4 }); at(q('cp2'), { x: p2x - 4, y: p2y - 4 });
        rd.textContent = `${Math.round(5600 - 800 * ease(u))} K`; bx = p2x + 2; by = p2y + 2; void wipe;
      } else if (c === 2) {   // mouvement : la courbe se dessine, l'objet suit sa trajectoire
        const e = ease(clamp(u * 1.15, 0, 1)); ezP.style.strokeDashoffset = (ezL * (1 - e)).toFixed(1);
        const pt = ezP.getPointAtLength(ezL * e); at(q('ezd'), { cx: pt.x, cy: pt.y });
        ghs.forEach((g, k) => { const s2 = clamp(e - k * .05, 0, 1), x0 = 560, y0 = 390, x1 = 590, y1 = 140, x2 = 750, y2 = 150, m = 1 - s2;
          const gx = m * m * x0 + 2 * m * s2 * x1 + s2 * s2 * x2, gy = m * m * y0 + 2 * m * s2 * y1 + s2 * s2 * y2;
          at(g, { x: gx - 13, y: gy - 13 }); g.style.opacity = (k ? .5 - k * .08 : 1).toFixed(2); });
        const phx = 40 + 720 * u; at(q('ph'), { x1: phx, x2: phx }); q('fc').textContent = (EN ? 'FRAME ' : 'IMAGE ') + String(Math.round(u * 240)).padStart(4, '0');
        rd.textContent = EN ? '24 fps' : '24 i/s'; bx = phx + 3; by = 462;
      } else {   // son : la forme d'onde vit, la tête de lecture passe, Mikail pose une synchro
        const phx = 40 + 720 * u; at(q('sph'), { x1: phx, x2: phx });
        wv.forEach((r2, i) => { const xx = 40 + i * 7.5, env = Math.sin(i / 95 * Math.PI) * .7 + .3, h = 8 + 210 * noise(i) * env * (.82 + .18 * Math.sin(now * 3 + i * .6));
          r2.setAttribute('y', (280 - h / 2).toFixed(1)); r2.setAttribute('height', h.toFixed(1)); r2.setAttribute('fill', xx < phx ? '#f2f4f8' : '#4a4d55'); });
        const sx = 40 + 7.5 * 58, so = clamp((u - .55) / .08, 0, 1);
        q('syn').style.opacity = so.toFixed(2); at(q('syl'), { x1: sx, x2: sx }); at(q('syr'), { x: sx + 6 }); at(q('syt'), { x: sx + 14 }); q('syt').textContent = 'SYNC · 00:12';
        rd.textContent = '48 kHz'; bx = u < .55 ? 300 + 140 * (u / .55) : sx + 2; by = u < .55 ? 430 - 60 * (u / .55) : 300;
      }
      // les curseurs respirent un peu quand rien ne bouge
      const wob = Math.sin(now * 1.7) * 1.5;
      q('cA').setAttribute('transform', `translate(${(ax + wob).toFixed(1)},${(ay - wob).toFixed(1)})`);
      q('cB').setAttribute('transform', `translate(${(bx - wob).toFixed(1)},${(by + wob).toFixed(1)})`);
    };
    const reset = () => draw(.125, 0);
    parts.push({ el: dt, live: () => motionOn(), reset, frame(p) { draw(p, performance.now() / 1000); } });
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
