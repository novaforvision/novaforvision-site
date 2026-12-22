// L'entrée : la poussière forme l'étoile dans le mur de béton, l'étoile s'ouvre. (Scène validée le 22 décembre 2026.)
import * as THREE from 'three';
import * as G from './nuances.js';
import { U, doigt, borne, doux, mix } from './moteur.js';
import { etoile, dansEtoile, hasard, PLUS } from './salle.js';
export function entree(S) {
  const n = S.n, o = S.o, forme = () => new THREE.Shape(etoile.map(([x, y]) => new THREE.Vector2(x, y + 3.7))), trou = new THREE.Path(); etoile.forEach(([x, y], i) => i ? trou.lineTo(x, y + 3.7) : trou.moveTo(x, y + 3.7)); trou.closePath();
  const mur = new THREE.Shape([[-46, -5], [46, -5], [46, 34], [-46, 34]].map(p => new THREE.Vector2(...p))); mur.holes.push(trou); const zero = g => { g.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  const fa = S.pose(zero(new THREE.ShapeGeometry(mur)), S.mat(G.facade(n, o))); const uTl = { value: 0 }; const tr = S.pose(S.epaisseur(0, 3.7, 1), S.mat(G.tranche(n, o), { uEp: { value: .9 }, uTl }, { side: THREE.DoubleSide }));
  const uFerme = { value: 1 }, porte = S.pose(zero(new THREE.ShapeGeometry(forme())), S.mat(G.ferme(n, o), { uFerme }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); porte.position.z = .004; porte.renderOrder = 4;
  const uLueur = { value: 0 }, uAd = { value: 1 }, plaque = S.pose(zero(new THREE.ShapeGeometry(forme())), S.mat(G.lueur(n, { ...o, devant: 1 }), { uLueur, uAd, uVoir: { value: 0 }, uImage: { value: 0 }, tFilm: { value: null }, uCadre: { value: new THREE.Vector4(0, 0, 1, 1) } }, { transparent: true, ...PLUS, depthWrite: false })); plaque.position.z = -.5; plaque.renderOrder = 3;
  // la poussière : fine, répartie sur toute l'image, elle converge vers l'étoile puis se disperse dans son plan
  const NP = doigt ? 10000 : 30000, A = [], B = [], H = [];
  while (B.length < NP * 3) { let x, y; if (hasard() < .42) { const i = Math.floor(hasard() * etoile.length), a = etoile[i], b = etoile[(i + 1) % etoile.length], t = hasard(); x = mix(a[0], b[0], t); y = mix(a[1], b[1], t); } else { x = (hasard() - .5) * 14; y = (hasard() - .5) * 5.1; if (!dansEtoile(x, y)) continue; } B.push(x, y + 3.7, .05 + hasard() * .10); A.push(hasard() * 2 - 1, hasard() * 2 - 1, hasard()); H.push(hasard(), hasard(), hasard()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('but', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(H, 3)); const F = { uF: { value: 0 }, uE: { value: 0 }, uT: U.uT, uH: U.uH, uV: { value: 0 }, uChamp: { value: new THREE.Vector3(.72, .38, 16.5) }, uPx: { value: 1 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...PLUS, uniforms: F,
    vertexShader: `attribute vec3 but,h; uniform float uF,uE,uT,uH,uV,uPx; uniform vec3 uChamp; varying float vA; void main(){ float t=clamp(uF*1.5-h.x*.5,0.,1.); t=t*t*t*(t*(t*6.-15.)+10.);
      float D=uChamp.z*(.10+.90*position.z*.985), z0=uChamp.z-D; vec3 d=vec3(position.x*1.12*uChamp.x*D,.72+2.98*D/uChamp.z+position.y*1.12*uChamp.y*D,z0+.1); d+=vec3(sin(uT*.17+h.y*40.),cos(uT*.14+h.z*40.),sin(uT*.11+h.x*40.))*.022*D;
      vec3 p=mix(d,but,t); vec2 c=p.xy-vec2(0.,3.7); float a=sin(t*3.1416)*.34*(h.y-.5)*1.4; p.xy=vec2(0.,3.7)+mat2(cos(a),sin(a),-sin(a),cos(a))*c;
      float q=1.-exp(-uE*.62), am=.5+5.2*h.y*h.y*h.y+1.6*h.z; vec3 o=normalize(vec3(but.x*.16+(h.x-.5)*2.4,(but.y-3.7)*.45+(h.z-.5)*2.1,(h.y-.5)*.8)); p+=o*am*q; float r=1.-exp(-uE*.35); p+=vec3(sin(p.y*.8+uT*.33+h.x*6.),cos(p.x*.55+uT*.27+h.y*6.),sin(p.x*.4+p.y*.6+uT*.21)*.6)*.62*r;
      vec4 w=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*w; vec2 nd=gl_Position.xy/max(gl_Position.w,.01);
      // avant l'entrée : peu de points vifs, beaucoup de points à peine visibles, plus serrés vers le centre, par nappes, et rien derrière les boutons
      float R2=dot(nd*vec2(1.,.95),nd*vec2(1.,.95)), nap=.5+.5*sin(nd.x*3.1+1.9*sin(nd.y*2.3+.7)+.6)*sin(nd.y*2.7-1.6*sin(nd.x*1.7+2.1)+1.1), de=(.10+.90*exp(-R2*1.5))*(.25+.75*nap); float hv=fract(h.x*7.31+h.z*3.17), pu=pow(h.y,9.);
      float ch=smoothstep(-.04,.10,de-hv)*(.050+.13*h.y*h.y+.95*pu)*(1.-.94*exp(-pow(nd.x/.30,2.)-pow((nd.y+.74)/.26,2.))); float s=uH*(.0062+.0150*h.z*h.z*h.z)*mix(.62+1.5*pu,1.,t)/-w.z; gl_PointSize=clamp(s,1.,2.4*uPx+.4); float vie=.72+.28*sin(uT*(.5+h.x*1.3)+h.y*60.); vA=uV*mix(ch*1.25,.20+.80*h.y*h.y,t)*mix(vie,1.,t)*exp(-uE*(.42+.5*h.x))*smoothstep(.1,1.5,-w.z)*clamp(s*s,.10,1.); }`,
    fragmentShader: `precision highp float; varying float vA; void main(){ vec2 c=gl_PointCoord-.5; float a=smoothstep(.5,.08,length(c)); gl_FragColor=vec4(vec3(1.,.965,.92)*a*vA*1.7,1.); }` })); pts.frustumCulled = false; pts.renderOrder = 5; S.monde.add(pts); S.caches.push(pts);
  const tout = [fa, tr, porte, plaque, pts];
  return { F, maj(t, ouvre, z, poudre) { F.uV.value = poudre; const dehors = z > -.4, vu = z > -34; for (const m of tout) m.visible = vu; const f = borne(ouvre / 3), e = Math.max(0, ouvre - 3.05); F.uF.value = f; F.uE.value = e; pts.visible = vu && e < 12; uFerme.value = 1 - doux(borne((ouvre - 2.6) / .55)); porte.visible = vu && uFerme.value > .002;
    const nait = doux(borne((ouvre - 2.5) / .9)), eclat = e > 0 ? Math.exp(-e * 1.7) : 0; U.uOuv.value = nait * (.80 + 1.1 * eclat); uTl.value = U.uOuv.value; const ad = 1 - doux(borne((t - .12) / .87)); uAd.value = ad; uLueur.value = nait * (2.2 * eclat + (e > 0 ? 1.5 : nait * 2.0)); plaque.visible = dehors && uLueur.value > .002; } };
}
