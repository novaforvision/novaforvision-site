// Un parcours : la caméra passe par des clefs, ralentit aux arrêts, traverse une ou plusieurs salles.
import * as THREE from 'three';
import { borne } from './moteur.js';
const V = a => new THREE.Vector3(...a), _a = new THREE.Vector3();
export class Troncon {
  constructor(salle, t0, t1) { Object.assign(this, { salle, t0, t1, k: [] }); }
  clef(t, p, l, arret) { this.k.push({ t, p: V(p), l: V(l), a: arret || null }); return this; }
  tan(f, j) { const k = this.k; if (j === 0 || j === k.length - 1) { if (k.length < 2) return _a.set(0, 0, 0); const [a, b] = j === 0 ? [k[0], k[1]] : [k[j - 1], k[j]]; return _a.copy(b[f]).sub(a[f]).multiplyScalar((k[j].libre ? 1 : 0) / (b.t - a.t)); } const q = 1 / (k[j + 1].t - k[j - 1].t); return _a.copy(k[j + 1][f]).sub(k[j - 1][f]).multiplyScalar(q * (k[j].a ? .35 : .9)); }
  herm(f, i, x, o) { const k = this.k, h = k[i + 1].t - k[i].t, x2 = x * x, x3 = x2 * x; o.set(0, 0, 0).addScaledVector(k[i][f], 2 * x3 - 3 * x2 + 1).addScaledVector(k[i + 1][f], -2 * x3 + 3 * x2); o.addScaledVector(this.tan(f, i), (x3 - 2 * x2 + x) * h); o.addScaledVector(this.tan(f, i + 1), (x3 - x2) * h); return o; }
  place(t, p, l) { const k = this.k; if (k.length === 1) { p.copy(k[0].p); l.copy(k[0].l); return; } let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++; const x = borne((t - k[i].t) / (k[i + 1].t - k[i].t)); this.herm('p', i, x, p); this.herm('l', i, x, l); }
}
