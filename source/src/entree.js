// L'entrée : la poussière forme l'étoile dans le mur de béton, l'étoile s'ouvre. (Scène validée le 22 décembre 2026.)
import * as THREE from 'three';
import * as G from './nuances.js';
import { U, doigt, borne, doux, mix } from './moteur.js';
import { etoile, dansEtoile, hasard } from './salle.js';
export function entree(S) {
  const n = S.n, o = S.o, forme = () => new THREE.Shape(etoile.map(([x, y]) => new THREE.Vector2(x, y + 3.7))), trou = new THREE.Path(); etoile.forEach(([x, y], i) => i ? trou.lineTo(x, y + 3.7) : trou.moveTo(x, y + 3.7)); trou.closePath();
  const mur = new THREE.Shape([[-46, -5], [46, -5], [46, 34], [-46, 34]].map(p => new THREE.Vector2(...p))); mur.holes.push(trou); const zero = g => { g.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  const fa = S.pose(zero(new THREE.ShapeGeometry(mur)), S.mat(G.facade(n, o))); const uTl = { value: 0 }; const tr = S.pose(S.epaisseur(0, 3.7, 1), S.mat(G.tranche(n, o), { uZt: { value: 0 }, uTl }, { side: THREE.DoubleSide }));
  const uFerme = { value: 1 }, porte = S.pose(zero(new THREE.ShapeGeometry(forme())), S.mat(G.ferme(n, o), { uFerme }, { transparent: true, depthWrite: false })); porte.position.z = .004; porte.renderOrder = 4;
  const uLueur = { value: 0 }, uAd = { value: 1 }, plaque = S.pose(zero(new THREE.ShapeGeometry(forme())), S.mat(G.lueur(n, { ...o, devant: 1 }), { uLueur, uAd, uVoir: { value: 0 } }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); plaque.position.z = -.5; plaque.renderOrder = 3;
  const NP = doigt ? 5200 : 11000, A = [], B = [], H = [];
  while (B.length < NP * 3) { let x, y; if (hasard() < .45) { const i = Math.floor(hasard() * etoile.length), a = etoile[i], b = etoile[(i + 1) % etoile.length], t = hasard(); x = mix(a[0], b[0], t); y = mix(a[1], b[1], t); } else { x = (hasard() - .5) * 14; y = (hasard() - .5) * 5.1; if (!dansEtoile(x, y)) continue; } B.push(x, y + 3.7, .06 + hasard() * .12); const an = hasard() * 6.283, r = 2 + Math.sqrt(hasard()) * 12; A.push(Math.cos(an) * r, 3.7 + Math.sin(an) * r * .55, 1 + hasard() * 13); H.push(hasard(), hasard(), hasard()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('but', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(H, 3)); const F = { uF: { value: 0 }, uE: { value: 0 }, uT: U.uT, uH: U.uH, uV: { value: 0 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: F,
    vertexShader: `attribute vec3 but,h; uniform float uF,uE,uT,uH,uV; varying float vA; void main(){ float t=clamp(uF*1.55-h.x*.55,0.,1.); t=t*t*(3.-2.*t); vec3 d=position+vec3(sin(uT*.21+h.y*40.),cos(uT*.17+h.z*40.),sin(uT*.13+h.x*40.))*.55; vec3 p=mix(d,but,t); float s=sin(t*3.1416); p.xy+=vec2(-(p.y-3.7),p.x)*s*.16*(h.y-.2);
      vec3 o=normalize(vec3(but.x*.35,(but.y-3.7)*.6,1.6+h.z*2.))*(3.+h.y*13.); p+=o*(1.-exp(-uE*1.2)); p.y-=uE*uE*.05*h.x; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(uH*(.018+.026*h.z*h.z)/-q.z,1.,7.); vA=uV*(.28+.72*h.y)*mix(.85,1.,t)*exp(-uE*.85)*smoothstep(.1,1.5,-q.z)*min(1.,uH*.03/-q.z); }`,
    fragmentShader: `precision highp float; varying float vA; void main(){ vec2 c=gl_PointCoord-.5; float a=smoothstep(.5,.0,length(c)); gl_FragColor=vec4(vec3(1.,.96,.9)*a*vA*1.5,1.); }` })); pts.frustumCulled = false; pts.renderOrder = 5; S.monde.add(pts);
  const tout = [fa, tr, porte, plaque, pts];
  return { F, maj(t, ouvre, z, poudre) { F.uV.value = poudre; const dehors = z > -.4, vu = z > -34; for (const m of tout) m.visible = vu; const f = borne(ouvre / 3), e = Math.max(0, ouvre - 3.05); F.uF.value = f; F.uE.value = e; pts.visible = vu && e < 8; uFerme.value = 1 - doux(borne((ouvre - 2.6) / .55)); porte.visible = vu && uFerme.value > .002;
    const nait = doux(borne((ouvre - 2.5) / .9)), eclat = e > 0 ? Math.exp(-e * 1.7) : 0; U.uOuv.value = nait * (.85 + 1.5 * eclat); uTl.value = U.uOuv.value; const ad = 1 - doux(borne((t - .12) / .87)); uAd.value = ad; uLueur.value = nait * (3.2 * eclat + (e > 0 ? 1.9 : nait * 2.5)); plaque.visible = dehors && uLueur.value > .002; } };
}
