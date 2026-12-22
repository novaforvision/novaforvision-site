// Ambiance fabriquée en code : l'air du lieu, une note tenue qui change avec chaque film, des gouttes, la pluie du puits, une grande réverbération.
import { vers } from './moteur.js';
let c, sortie, note, f1, rv, pl, actif = false, notes = [], intro, prochaine = 0, fond = 1;
const NOTES = [55, 49, 65.4, 43.65, 51.9, 58.3, 46.2];
export const son = {
  get actif() { return actif; },
  lance(avecIntro) {
    try {
      if (!c) {
        c = new (window.AudioContext || window.webkitAudioContext)(); sortie = c.createGain(); sortie.gain.value = 0; sortie.connect(c.destination);
        rv = c.createConvolver(); const n = c.sampleRate * 4.5 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const e = Math.pow(1 - i / n, 2.6), a = .04 + .5 * e; l += ((Math.random() * 2 - 1) - l) * a; d[i] = l * e; } } rv.buffer = b; const rg = c.createGain(); rg.gain.value = .9; rv.connect(rg).connect(sortie);
        const m = c.sampleRate * 6 | 0, bb = c.createBuffer(2, m, c.sampleRate), wb = c.createBuffer(2, m, c.sampleRate); for (let k = 0; k < 2; k++) { const d = bb.getChannelData(k), w = wb.getChannelData(k); let l = 0; for (let i = 0; i < m; i++) { const r = Math.random() * 2 - 1; l = (l + .02 * r) / 1.02; d[i] = l * 3.2; w[i] = r * (.5 + .5 * Math.random()); } for (const q of [d, w]) for (let i = 0; i < 4000; i++) { const t = i / 4000; q[i] = q[i] * t + q[m - 4000 + i] * (1 - t); } }
        const s = c.createBufferSource(); s.buffer = bb; s.loop = true; s.loopEnd = (m - 4000) / c.sampleRate; f1 = c.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = 190; const sg = c.createGain(); sg.gain.value = .42; s.connect(f1).connect(sg).connect(sortie); s.start();
        const w = c.createBufferSource(); w.buffer = wb; w.loop = true; w.loopEnd = (m - 4000) / c.sampleRate; const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 900; const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 5200; pl = c.createGain(); pl.gain.value = 0; w.connect(h).connect(lp2).connect(pl); pl.connect(sortie); const pr = c.createGain(); pr.gain.value = .5; pl.connect(pr).connect(rv); w.start();
        note = c.createGain(); note.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = .6; note.connect(lp); lp.connect(sortie); lp.connect(rv);
        [1, 1.498, 2.003, 3.01].forEach((r, i) => { const o = c.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = 55 * r; o.detune.value = (i - 1.5) * 5; const g = c.createGain(); g.gain.value = [.10, .05, .07, .025][i]; o.connect(g).connect(note); o.start(); notes.push([o, r]); });
        intro = new Audio(vers('media/sfx/nova-intro.mp3'));
      }
      c.resume(); if (avecIntro) { intro.currentTime = 0; intro.volume = .8; intro.play().catch(() => {}); } actif = true; sortie.gain.cancelScheduledValues(0); sortie.gain.setTargetAtTime(.55 * fond, c.currentTime + .2, 1.2);
    } catch (e) { actif = false; }
  },
  bascule() { if (!c) { this.lance(); return actif; } actif = !actif; c.resume(); sortie.gain.setTargetAtTime(actif ? .55 * fond : 0, c.currentTime, .25); if (!actif && intro) intro.pause(); return actif; },
  // pendant un film, le lieu se tait
  retrait(oui) { fond = oui ? 0 : 1; if (c && actif) sortie.gain.setTargetAtTime(.55 * fond, c.currentTime, .3); },
  veille(h) { if (c && actif) h ? c.suspend() : c.resume(); },
  goutte() { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = 900 + Math.random() * 1500; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * Math.random() + .015, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .12); const p = c.createStereoPanner ? c.createStereoPanner() : null; o.connect(g); if (p) { p.pan.value = Math.random() * 1.6 - .8; g.connect(p).connect(rv); } else g.connect(rv); o.start(t); o.stop(t + .15); },
  // l'étoile qui s'ouvre entre deux endroits
  passage() { if (!c || !actif) return; const t = c.currentTime, s = c.createBufferSource(), n = c.sampleRate * 1.6 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(140, t); f.frequency.exponentialRampToValueAtTime(1900, t + .55); f.frequency.exponentialRampToValueAtTime(160, t + 1.5); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.20, t + .5); g.gain.exponentialRampToValueAtTime(.0008, t + 1.5); s.connect(f).connect(g); g.connect(sortie); g.connect(rv); s.start(t); },
  suit(e) { if (!c || !actif) return; const t = c.currentTime; note.gain.setTargetAtTime(e.dehors ? .10 : .20 + .5 * Math.exp(-e.proche / 9), t, .6); notes.forEach(([o, r]) => o.frequency.setTargetAtTime(NOTES[e.n % NOTES.length] * r, t, .9)); f1.frequency.setTargetAtTime(e.dehors ? 130 : 210 + Math.min(900, Math.abs(e.vit) * 260), t, .3); pl.gain.setTargetAtTime(e.pluie || 0, t, .5); if (!e.dehors && t > prochaine) { prochaine = t + 1.2 + Math.random() * 4; this.goutte(); } }
};
