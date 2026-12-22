// Les films et les images : chacun est une texture et une source de lumière.
import * as THREE from 'three';
import { vers, doigt } from './moteur.js';
const cache = new Map(), ch = new THREE.TextureLoader(), noir = new THREE.DataTexture(new Uint8Array([6, 6, 7, 255]), 1, 1); noir.needsUpdate = true;
const pc = document.createElement('canvas'); pc.width = 16; pc.height = 9; const px = pc.getContext('2d', { willReadFrequently: true });
const regle = t => { t.colorSpace = THREE.NoColorSpace; t.minFilter = doigt ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = !doigt; t.anisotropy = 8; return t; };
export class Film {
  constructor(img, vid) { this.img = img; this.vid = vid; this.tex = { value: noir }; this.cadre = { value: new THREE.Vector4(0, 0, 1, 1) }; this.vise = new THREE.Vector3(.04, .04, .045); this.coul = this.vise.clone(); this.pret = false; this.charge = null; this.v = null; this.vh = .5; this.vv = .5; }
  image() { if (this.charge) return this.charge; return this.charge = new Promise(ok => { const t = ch.load(vers(this.img), () => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; this.im = t.image; if (!this.pret) this.tex.value = t; this.ajuste(t.image.width, t.image.height); this.mesure(); ok(); }, undefined, ok); }); }
  // remplit un écran 16:9 sans déformer
  ajuste(w, h, r = this.ratio || 16 / 9) { const a = w / h; if (a > r) { const k = r / a; this.cadre.value.set((1 - k) * this.vh, 0, k, 1); } else { const k = a / r; this.cadre.value.set(0, (1 - k) * this.vv, 1, k); } }
  cree() { if (this.v || !this.vid) return; { const v = this.v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: vers(this.vid) }); v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      const montre = () => { if (this.pret) return; this.pret = true; const t = regle(new THREE.VideoTexture(v)); t.needsUpdate = true; this.ajuste(v.videoWidth, v.videoHeight); this.tex.value = t; }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(montre); else v.addEventListener('timeupdate', () => v.currentTime > .1 && montre()); } }
  // se cale sur un passage, sans jouer : l'image est prête avant d'être montrée
  cale(t) { this.image(); this.cree(); if (this.v) { this.v.pause(); this.v.currentTime = t; } }
  joue() { this.image(); if (!this.vid) return; this.cree();
    if (this.v.paused) this.v.play().catch(() => {}); }
  pause() { if (this.v && !this.v.paused) this.v.pause(); }
  // la couleur du film devient la couleur du lieu
  mesure() { const s = this.pret ? this.v : this.im; if (!s || (this.pret && this.v.readyState < 2)) return; try { px.drawImage(s, 0, 0, 16, 9); const d = px.getImageData(0, 0, 16, 9).data; let r = 0, g = 0, b = 0; for (let k = 0; k < 576; k += 4) { r += (d[k] / 255) ** 2.2; g += (d[k + 1] / 255) ** 2.2; b += (d[k + 2] / 255) ** 2.2; } r /= 144; g /= 144; b /= 144; const l = .3 * r + .55 * g + .15 * b, sat = 1.5, k = 6.6 * Math.pow(Math.max(l, .02), -.38); this.vise.set(Math.max(0, l + (r - l) * sat) * k, Math.max(0, l + (g - l) * sat) * k, Math.max(0, l + (b - l) * sat) * k); } catch (e) {} }
}
// une planche composée ici (texte, images, formats) : elle se comporte comme un film
export class Planche extends Film {
  constructor(L, H, peint) { super('planche' + Math.random(), null); const c = this.c = document.createElement('canvas'); c.width = L; c.height = H; this.x = c.getContext('2d'); this.peint = peint; }
  image() { if (this.charge) return this.charge; return this.charge = (async () => { await this.peint(this.x, this.c.width, this.c.height); const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 12; this.im = this.c; this.tex.value = t; this.mesure(); })(); }
}
export const planche = (k, L, H, f) => { if (!cache.has(k)) cache.set(k, new Planche(L, H, f)); return cache.get(k); };
export const photo = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = vers(u); });
export const film = (img, vid, cle = '') => { const k = img + '|' + (vid || '') + cle; if (!cache.has(k)) cache.set(k, new Film(img, vid)); return cache.get(k); };
export const tousFilms = () => [...cache.values()];
