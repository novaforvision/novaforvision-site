// Les films et les images : chacun est une texture et une source de lumière.
import * as THREE from 'three';
import { vers, doigt, bitmap } from './moteur.js';
import COUL from './couleurs.json';
import HD from './hd.json';
// le format le plus léger que la puce vidéo de la machine sait lire toute seule. Les autres navigateurs gardent le H.264
let hevc = false; try { navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="hvc1.1.6.L120.B0"', width: 1600, height: 1080, bitrate: 3500000, framerate: 25 } }).then(r => hevc = !!(r.supported && r.powerEfficient), () => {}); } catch (e) {}
export const enHevc = () => hevc;
const nomDe = u => (/media\/(?:full|entiers|hd)\/([\w-]+)\.mp4$/.exec(u) || /media\/([\w-]+)\/film\.mp4$/.exec(u) || [])[1], CLIPS = /^(nounou|lvev2|deuss|ndrangetha|crame|jamaiquaine|killcam|back|bellodallas|demandeashh)$/;
// la version « entiers » d'un clip est déjà la version légère : on la garde telle quelle
export const source = u => { const n = nomDe(u); return hevc && HD.includes(n) && !(CLIPS.test(n) && u.includes('/entiers/')) ? `media/hd/${n}.mp4` : u; };
const cache = new Map(), ch = new THREE.TextureLoader(), noir = new THREE.DataTexture(new Uint8Array([6, 6, 7, 255]), 1, 1); noir.needsUpdate = true;
const pc = document.createElement('canvas'); pc.width = 16; pc.height = 9; const px = pc.getContext('2d', { willReadFrequently: true });
const regle = t => { t.colorSpace = THREE.NoColorSpace; t.minFilter = doigt ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = !doigt; t.anisotropy = 8; return t; };
export class Film {
  constructor(img, vid) { this.img = img; this.vid = vid; this.tex = { value: noir }; this.cadre = { value: new THREE.Vector4(0, 0, 1, 1) }; this.vise = new THREE.Vector3(.04, .04, .045); this.coul = this.vise.clone(); this.pret = false; this.charge = null; this.v = null; this.vh = .5; this.vv = .5; this.piste = vid ? COUL[nomDe(vid)] : null; this.vuA = 0; }
  image() { if (this.charge) return this.charge; return this.charge = new Promise(ok => { const la = t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; this.im = t.image; this.ti = t; if (!this.pret) { this.tex.value = t; this.ajuste(t.image.width, t.image.height); } this.mesure(); ok(); }; bitmap(this.img).then(b => { if (!b) return ch.load(vers(this.img), la, undefined, ok); const t = new THREE.Texture(b); t.flipY = false; t.needsUpdate = true; la(t); }); }); }
  // remplit un écran 16:9 sans déformer
  ajuste(w, h, r = this.ratio || 16 / 9) { const a = w / h; if (a > r) { const k = r / a; this.cadre.value.set((1 - k) * this.vh, 0, k, 1); } else { const k = a / r; this.cadre.value.set(0, (1 - k) * this.vv, 1, k); } }
  cree() { if (this.v || !this.vid) return; { const v = this.v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: vers(source(this.vid)) }); if (source(this.vid) !== this.vid) v.addEventListener('error', () => { if (this.v !== v || v.dataset.repli) return; v.dataset.repli = 1; hevc = false; v.src = vers(this.vid); v.play().catch(() => {}); }); v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      const montre = () => { if (this.pret || this.v !== v) return; this.pret = true; const t = this.tv = regle(new THREE.VideoTexture(v)); t.needsUpdate = true; this.ajuste(v.videoWidth, v.videoHeight); this.tex.value = t; }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(montre); else v.addEventListener('timeupdate', () => v.currentTime > .1 && montre()); } }
  // se cale sur un passage, sans jouer : l'image est prête avant d'être montrée
  cale(t) { this.vuA = performance.now(); this.image(); this.cree(); if (this.v) { this.v.pause(); this.v.currentTime = t; } }
  joue() { this.vuA = performance.now(); this.image(); if (!this.vid) return; this.cree();
    if (this.v.paused) this.v.play().catch(() => {}); }
  pause() { if (this.v && !this.v.paused) this.v.pause(); }
  // un film qu'on ne voit plus rend sa mémoire et arrête de télécharger
  libere() { const v = this.v; if (!v) return; this.v = null; this.pret = false; v.pause(); v.removeAttribute('src'); v.load(); if (this.tv) { this.tv.dispose(); this.tv = null; } if (this.ti) { this.tex.value = this.ti; this.ajuste(this.im.width, this.im.height); } }
  // la couleur du film devient la couleur du lieu
  mesure() { if (this.pret && this.piste) { const p = this.piste, n = p.length / 3 - 1, q = Math.min(n, this.v.currentTime * 5), i = q | 0, j = Math.min(n, i + 1), f = q - i; this.vise.set(p[i * 3] + (p[j * 3] - p[i * 3]) * f, p[i * 3 + 1] + (p[j * 3 + 1] - p[i * 3 + 1]) * f, p[i * 3 + 2] + (p[j * 3 + 2] - p[i * 3 + 2]) * f).multiplyScalar(.01); return; }
    const s = this.pret ? this.v : this.im; if (!s || (this.pret && this.v.readyState < 2)) return; try { px.drawImage(s, 0, 0, 16, 9); const d = px.getImageData(0, 0, 16, 9).data; let r = 0, g = 0, b = 0; for (let k = 0; k < 576; k += 4) { r += (d[k] / 255) ** 2.2; g += (d[k + 1] / 255) ** 2.2; b += (d[k + 2] / 255) ** 2.2; } r /= 144; g /= 144; b /= 144; const l = .3 * r + .55 * g + .15 * b, sat = 1.5, k = 6.6 * Math.pow(Math.max(l, .02), -.38); this.vise.set(Math.max(0, l + (r - l) * sat) * k, Math.max(0, l + (g - l) * sat) * k, Math.max(0, l + (b - l) * sat) * k); } catch (e) {} }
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
