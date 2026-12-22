// Les matières du lieu (GLSL). Une salle = un nombre de sources (n) et quelques options.
export const commun = (n, o = {}) => /* glsl */`
precision highp float;
#define NS ${n}
#define NE ${n + 2}
#define ET ${Math.ceil((n + 2) / 4)}
${o.entree ? '#define ENTREE' : ''}
${o.pluie ? '#define PLUIE' : ''}
uniform sampler2D tEtoile, tBeton, tBetonN, tBitumeN, tSol;
uniform vec3 uC[NS], uS[NS], uN[NS], uU[NS]; uniform vec2 uW[NS];
uniform vec3 uEO, uEX, uEY, uEN, uDB, uCS, uBlanc; uniform float uEe, uSoleil, uFais, uPortee, uBras, uBrume, uZ0;
uniform float uT, uOuv; uniform int uPas; uniform vec4 uLampe,uSpot;
const vec3 SA=vec3(0.,5.4,-15.); const float EY=3.7;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float fin(vec2 p){ vec2 u=p/vec2(18.,9.)+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return -1.; return texture2D(tEtoile,u).r-.5; }
float large(vec2 p){ vec2 q=clamp(p,vec2(-8.9,-4.4),vec2(8.9,4.4)); vec4 e=texture2D(tEtoile,q/vec2(18.,9.)+.5); float f=e.r-.5; return mix(f,(e.g-.5)*12.,smoothstep(.3,.45,abs(f)))-length(p-q); }
float masque(vec2 p,float w){ return smoothstep(-w,w,w<.3?fin(p):large(p)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float alea(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 alea2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
#ifdef ENTREE
float rayA(vec3 p){ if(p.z<0.) return 0.; float k=-SA.z/(p.z-SA.z); vec2 q=mix(SA.xy,p.xy,k)-vec2(0.,EY); float d=length(p-SA); return masque(q,.012+.010*p.z)*225./(d*d)*uOuv; }
#endif
// lumière qui entre par l'étoile de la salle
float rayB(vec3 p){ float h=dot(p-uEO,uEN); if(h<0.) return 0.; float s=h/dot(uDB,uEN); vec3 q=p-uDB*s-uEO; return masque(vec2(dot(q,uEX),dot(q,uEY))/uEe,.02+.010*s/uEe); }
float fumee(vec3 p){ p+=vec3(uT*.12,-uT*.05,uT*.09); float a=sin(p.x*.9+sin(p.z*.7+p.y*1.3)*1.4)*sin(p.y*1.1+sin(p.x*.6-p.z*.5)*1.6); float b=sin(p.x*2.3+p.z*1.1+sin(p.y*2.7)*1.2)*sin(p.y*2.9+p.x*1.7); return clamp(.62+.42*a+.22*b,.08,1.4); }
// lueur de l'air autour des films
vec3 brume(vec3 ro,vec3 rd,float t){
  vec3 c=vec3(0.); float a=0.; if(ro.z>uZ0){ if(rd.z>-1e-4) return c; a=(uZ0-ro.z)/rd.z; if(a>=t) return c; }
  for(int i=0;i<NS;i++){ if(uC[i].x+uC[i].y+uC[i].z<.002) continue; vec3 L=uS[i]+uN[i]*1.6-ro; float b=dot(L,rd), h=sqrt(max(dot(L,L)-b*b,0.)+5.5); c+=uC[i]*uW[i].x*uW[i].y*.1372*(atan((t-b)/h)-atan((a-b)/h))/h; }
  return c*uBrume;
}
vec3 rayons(vec3 ro,vec3 rd,float t,vec2 fc){
  vec3 c=vec3(0.); if(uPas==0) return c; float j=fract(alea(fc)+fract(uT*7.317)), n=float(uPas);
  #ifdef ENTREE
  if(ro.z>-.5&&uOuv>0.){ float e=t; if(rd.z<0.) e=min(e,max(ro.z,0.)/-rd.z); float s=min(e,34.)/n; float a=0.; for(int i=0;i<32;i++){ if(i>=uPas)break; vec3 p=ro+rd*(float(i)+j)*s; a+=rayA(p)*fumee(p); } c+=uBlanc*a*s*.017; }
  #endif
  if(uFais>0.&&uCS.x>.002){ float h0=dot(ro-uEO,uEN), dv=dot(rd,uEN), b=0., e=min(t,70.); if(abs(dv)>1e-4){ float t0=-h0/dv, t1=(uPortee-h0)/dv; b=max(b,min(t0,t1)); e=min(e,max(t0,t1)); } else if(h0>uPortee) e=-1.;
    if(b<e){ float s=(e-b)/n, a=0.; for(int i=0;i<32;i++){ if(i>=uPas)break; vec3 p=ro+rd*(b+(float(i)+j)*s); float h=dot(p-uEO,uEN); a+=rayB(p)*fumee(p)*(1.-smoothstep(uPortee*.25,uPortee,h))*(1.-uBras*smoothstep(1.6,4.6,abs(dot(p-uEO,uEX))/uEe)); } c+=uCS*a*s*uFais; } }
  return c;
}
vec3 faisceau(vec3 ro,vec3 rd,float t,vec2 fc){ if(uSpot.w<.002||uPas==0) return vec3(0.); vec3 q=ro-uSpot.xyz; float a=dot(rd.xz,rd.xz), b=dot(q.xz,rd.xz), h=sqrt(max(dot(q.xz,q.xz)-b*b/max(a,1e-4),0.)); if(h>3.) return vec3(0.); float m=-b/max(a,1e-4), w=3./sqrt(max(a,1e-4)), e=max(m-w,0.), f=min(m+w,t); if(f<=e) return vec3(0.); float s=(f-e)/10., j=fract(alea(fc+7.)+fract(uT*5.31)), r=0.; for(int i=0;i<10;i++){ vec3 p=ro+rd*(e+(float(i)+j)*s); vec3 S=uSpot.xyz-p; float d=length(S); r+=smoothstep(.885,.93,S.y/d)*fumee(p)/(1.2+d*d*.22); } return vec3(1.,.95,.87)*r*s*uSpot.w*.030; }
vec3 air(vec3 c,vec3 p,vec2 fc){ vec3 v=p-cameraPosition; float t=length(v); v/=t; c*=exp(-t*.0085); return c+brume(cameraPosition,v,t)+rayons(cameraPosition,v,t,fc)+faisceau(cameraPosition,v,t,fc); }
vec3 relief(vec3 n,vec3 g,float k,out vec3 T,out vec3 B){ T=normalize(abs(g.y)>.5?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),g)); B=cross(g,T); vec3 m=n*2.-1.; return normalize(T*m.x*k+B*m.y*k+g*m.z); }
vec2 plan(vec3 p,vec3 g){ vec3 T=normalize(abs(g.y)>.5?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),g)); vec3 B=cross(g,T); return vec2(dot(p,T),dot(p,B)); }
// la lampe du visiteur : elle suit le curseur et révèle la matière
vec3 spot(vec3 p,vec3 n){ if(uSpot.w<.002) return vec3(0.); vec3 S=uSpot.xyz-p; float d=dot(S,S); S*=inversesqrt(d); return vec3(1.,.95,.87)*uSpot.w*(smoothstep(.885,.925,S.y)+.10*smoothstep(.2,.9,S.y))*max(dot(n,S),0.)*32./(4.+d); }
vec3 lampe(vec3 p,vec3 n){ vec3 L=uLampe.xyz-p; float d2=dot(L,L); L*=inversesqrt(d2); return vec3(1.,.96,.90)*uLampe.w*max(dot(n,L),0.)/(1.+d2*.55)+spot(p,n); }
vec3 refletE(vec3 p,vec3 R,float r){ float f=dot(R,uEN); if(f>-.01) return vec3(0.); float t=-dot(p-uEO,uEN)/f; if(t<=0.) return vec3(0.); vec3 q=p+R*t-uEO; float w=.06+t*r; return uCS*smoothstep(-w,w,large(vec2(dot(q,uEX),dot(q,uEY))/uEe)*uEe)*min(1.,1.6/(1.+w*1.4)); }
`;
export const vert = /* glsl */`
attribute vec2 uv2; varying vec3 vP; varying vec3 vG; varying vec2 vL; varying vec2 vUv;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vG=normalize(mat3(modelMatrix)*normal); vL=uv2; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const lumieres = /* glsl */`
uniform sampler2D tL; uniform float uAmb; varying vec3 vP; varying vec3 vG; varying vec2 vL; varying vec2 vUv; float E[ET*4];
void lit(vec2 l,vec2 fc){ float g=(ign(fc)-.5)*.0045; for(int k=0;k<ET;k++){ vec4 a=texture2D(tL,vec2(l.x,(l.y+float(k))/float(ET))); E[k*4]=a.x;E[k*4+1]=a.y;E[k*4+2]=a.z;E[k*4+3]=a.w; } for(int i=0;i<NS+1;i++){ float e=max(E[i]+g,0.); E[i]=e*e*e*.7; } }
vec3 diffuse(vec3 p,vec3 g,vec3 n){ vec3 s=vec3(0.);
  for(int i=0;i<NS;i++){ float e=E[i]; if(e<.00004) continue; vec3 L=normalize(uS[i]+uN[i]*.4-p); float r=(max(dot(n,L),0.)+.22)/(max(dot(g,L),0.)+.22); s+=uC[i]*e*clamp(r,.15,3.2); }
  vec3 L=normalize(uEO+uEN*.5-p); float r=(max(dot(n,L),0.)+.35)/(max(dot(g,L),0.)+.35); return s*1.9+uCS*E[NS]*uAmb*clamp(r,.3,2.2); }
vec3 reflets(vec3 p,vec3 n,vec3 v,float r){ vec3 R=reflect(-v,n), c=vec3(0.);
  for(int i=0;i<NS;i++){ if(E[i]<.0004) continue; float f=dot(R,uN[i]); if(f>-.02) continue; float t=dot(uS[i]-p,uN[i])/f; if(t<=0.) continue; vec3 q=p+R*t-uS[i]; vec2 d=max(vec2(abs(dot(q,uU[i])),abs(q.y))-uW[i],0.); float w=.12+t*r; c+=uC[i]*exp(-dot(d,d)/(w*w))*min(1.,6./(w*w*3.+1.))*smoothstep(0.,.03,E[i]); }
  return c+refletE(p,R,r)*smoothstep(0.,.006,E[NS]+.004); }
`;
const matiere = /* glsl */`
uniform float uNoir,uMouille;
vec3 paroi(vec3 g,float ao,out vec3 n,out vec3 v,out float hum,out vec3 al){ vec2 u=plan(vP,g); al=lin(texture2D(tBeton,u/4.8).rgb)*1.55; float gr=texture2D(tBeton,u/17.3+.31).g; al*=.55+.9*gr; vec3 T,B; float loin=length(cameraPosition-vP); v=(cameraPosition-vP)/loin;
  n=relief(texture2D(tBetonN,u/4.8).rgb,g,1.9*exp(-loin*.03),T,B); hum=max(smoothstep(1.5,0.,vP.y+gr*.9-.45)*(1.-abs(g.y)),uMouille*step(.5,g.y)*smoothstep(.35,.62,texture2D(tSol,vP.xz/9.).r+gr*.35)); al*=1.-.55*hum; return al; }
`;
export const beton = (n, o) => commun(n, o) + lumieres + matiere + /* glsl */`
void main(){ vec3 g=normalize(vG); lit(vL,gl_FragCoord.xy); float ao=E[NS+1]; vec3 n,v,al; float hum; paroi(g,ao,n,v,hum,al);
  vec3 c=al*(diffuse(vP,g,n)+uCS*rayB(vP+g*.02)*max(dot(n,-uDB),0.)*smoothstep(.0,.12,dot(g,-uDB))*uSoleil+lampe(vP,n)*ao);
  float f=pow(1.-max(dot(n,v),0.),5.); c+=reflets(vP,normalize(mix(n,g,hum*.7)),v,mix(.55,.13,hum))*(.018+.42*f*mix(.5,1.,hum)+.05*hum*step(.5,g.y))*ao;
  if(uNoir>.5){ c=reflets(vP,g,v,.08)*(.03+.6*f)+diffuse(vP,g,g)*.012; }
  gl_FragColor=vec4(air(c,vP,gl_FragCoord.xy),1.); }`;
// lettres coulées dans le béton (creux) ou peintes dessus
export const lettres = (n, o) => commun(n, o) + lumieres + matiere + /* glsl */`
uniform sampler2D tMot; uniform float uPeint,uProf,uAllume,uLignes; uniform vec2 uTaille;
void main(){ vec3 g=normalize(vG); lit(vL,gl_FragCoord.xy); float ao=E[NS+1]; vec3 n,v,al; float hum; paroi(g,ao,n,v,hum,al); vec3 T,B; T=normalize(cross(vec3(0.,1.,0.),g)); B=cross(g,T);
  float m; vec3 ex=uCS*0.; float ombre=1.;
  if(uPeint>.5){ m=texture2D(tMot,vUv).r; float us=texture2D(tSol,vP.zy/2.3+vP.xy/2.9).g; m*=smoothstep(.16,.34,us); al=mix(al,vec3(.46,.46,.44)*(.75+.4*us),m); if(m<.01) discard; }
  else { // creux : le fond recule, les bords prennent la lumière
    vec3 vt=vec3(dot(v,T),dot(v,B),max(dot(v,g),.2)); vec2 pr=-vt.xy/vt.z*uProf/uTaille; float m0=texture2D(tMot,vUv).r; m=texture2D(tMot,vUv+pr).r; vec2 e=vec2(.03)/uTaille; vec2 gr=vec2(texture2D(tMot,vUv+vec2(e.x,0.)).r-texture2D(tMot,vUv-vec2(e.x,0.)).r,texture2D(tMot,vUv+vec2(0.,e.y)).r-texture2D(tMot,vUv-vec2(0.,e.y)).r);
    vec3 L=normalize(uEO+uEN*.5-vP); vec3 lt=vec3(dot(L,T),dot(L,B),max(dot(L,g),.12)); vec2 so=lt.xy/lt.z*uProf/uTaille; for(int k=1;k<=6;k++) ombre=min(ombre,mix(1.,texture2D(tMot,vUv+pr+so*float(k)/6.).r,.9));
    float li=floor((1.-vUv.y)*uLignes)/uLignes; float al2=smoothstep(0.,1.,(uAllume-li*.62)/.38); al2*=1.-.25*exp(-al2*3.)*step(.5,fract(uT*9.+li*7.))*step(al2,.9); float fond=m*m0; ex=uBlanc*al2*(fond*(1.02+.10*vUv.y)*mix(vec3(1.),al*5.5,.38)+(m0-fond)*al*1.5); float bord=clamp(length(gr)*1.2,0.,1.)*m0; n=normalize(n+(T*gr.x+B*gr.y)*1.6*m0); al=mix(al,al*.62,m*m0); ombre=mix(1.,ombre,m*m0); }
  vec3 c=al*(diffuse(vP,g,n)*mix(.35,1.,ombre)+uCS*rayB(vP+g*.02)*max(dot(n,-uDB),0.)*smoothstep(.0,.12,dot(g,-uDB))*uSoleil*ombre+lampe(vP,n)*ao)+ex;
  gl_FragColor=vec4(air(c,vP,gl_FragCoord.xy),1.); }`;
export const facade = (n, o) => commun(n, o) + lumieres + /* glsl */`
void main(){ vec3 g=vec3(0.,0.,1.); vec2 p=vP.xy-vec2(0.,EY); vec3 al=lin(texture2D(tBeton,vP.xy/4.8).rgb)*1.55; float gr=texture2D(tBeton,vP.xy/17.3+.31).g; al*=.55+.9*gr; vec3 T,B; vec3 n=relief(texture2D(tBetonN,vP.xy/4.8).rgb,g,2.3,T,B);
  float d=max(-large(p),0.); float e=.12; vec2 q=vec2(large(p+vec2(e,0.))-large(p-vec2(e,0.)),large(p+vec2(0.,e))-large(p-vec2(0.,e)))/(2.*e);
  vec3 L=normalize(vec3(q,.16+.05*d)); float m=max(dot(n,L),0.);
  vec3 c=al*uBlanc*uOuv*m*(3.2*exp(-d/.20)+.95*exp(-d/.95)+.085*exp(-d/4.)); c+=al*lampe(vP,n)+al*uBlanc*.0035;
  gl_FragColor=vec4(air(c,vP,gl_FragCoord.xy),1.); }`;
export const tranche = (n, o) => commun(n, o) + lumieres + /* glsl */`
uniform float uZt,uTl; void main(){ vec2 u=vec2(vP.x+vP.y,vP.z); vec3 al=lin(texture2D(tBeton,u/4.8).rgb)*1.6; float k=smoothstep(.05,-.9,vP.z-uZt);
  vec3 c=al*uBlanc*uTl*(.30+.85*k); gl_FragColor=vec4(air(c,vP,gl_FragCoord.xy),1.); }`;
// la lumière dans une étoile : pleine, puis l'œil s'habitue et on voit ce qu'il y a derrière
export const lueur = (n, o) => commun(n, o) + /* glsl */`
uniform float uLueur,uAd,uVoir; uniform sampler2D tAutre; uniform vec2 uRes; varying vec3 vP;
void main(){ vec3 q=vP-uEO; vec2 p=${o && o.devant ? 'vP.xy-vec2(0.,EY)' : 'vec2(dot(q,uEX),dot(q,uEY))/uEe'}; float d=max(large(p),0.); float a=mix(exp(-d/(.05+.16*uAd))*smoothstep(0.,.45,uAd),1.,smoothstep(.62,1.,uAd)); vec3 c=uBlanc*uLueur*a; if(uVoir>0.) c+=texture2D(tAutre,gl_FragCoord.xy/uRes).rgb*uVoir; gl_FragColor=vec4(c,1.); }`;
export const sol = (n, o) => commun(n, o) + lumieres + /* glsl */`
#define NM ${Math.max(1, o.mots || 1)}
uniform sampler2D tMir,tMots; uniform mat4 uMir; uniform vec4 uMot[NM]; uniform vec2 uMotR[NM]; uniform float uFlou,uEau; uniform vec4 uDalle;
// ronds dans l'eau
vec2 ondes(vec2 p,float cel,float dens,float vit){ vec2 s=vec2(0.); vec2 id=floor(p/cel); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(float(x),float(y)); vec2 h=alea2(c); float ph=uT*vit+h.x*13.7+h.y*5.3; float k=floor(ph); vec2 r=alea2(c+k*17.13); if(r.x>dens) continue; vec2 o=(c+.15+.7*alea2(c+k*3.71+5.))*cel; float f=fract(ph); vec2 e=p-o; float d=length(e)+1e-4; float R=f*cel*.95; float w=(d-R)/(.018+.02*f); s+=e/d*sin(w*2.2)*exp(-w*w*.55)*(1.-f)*(1.-f); } return s; }
void main(){ vec3 g=vec3(0.,1.,0.); vec2 u=vP.xz*vec2(1.,-1.);
  #ifdef ENTREE
  float dedans=step(vP.z,-.9);
  #else
  float dedans=1.;
  #endif
  vec3 v=cameraPosition-vP; float loin=length(v); v/=loin; vec2 fc=gl_FragCoord.xy;
  vec3 T,B; vec3 s2=texture2D(tSol,u/2.6).rgb; float fl=texture2D(tSol,u/21.+vec2(.13,.42)).r; fl=smoothstep(.40,.56,fl+(s2.b-.5)*.05+uEau+(1.-dedans)*.30*smoothstep(20.,6.,vP.z));
  float dal=0.; if(uDalle.z>0.){ float d=length(vP.xz-uDalle.xy); dal=smoothstep(uDalle.z+.01,uDalle.z-.01,d); }
  // marquage peint au sol
  float mot=0.; vec2 gx=dFdx(vP.xz), gy=dFdy(vP.xz); for(int i=0;i<NM;i++){ vec2 q=vP.xz-uMot[i].xy; vec2 r=uMotR[i]; q=vec2(q.x*r.x-q.y*r.y,q.x*r.y+q.y*r.x)/uMot[i].zw; if(abs(q.x)<.495&&abs(q.y)<.49){ vec2 e=vec2(1.,-1./float(NM))/uMot[i].zw; vec2 ga=vec2(gx.x*r.x-gx.y*r.y,gx.x*r.y+gx.y*r.x), gb=vec2(gy.x*r.x-gy.y*r.y,gy.x*r.y+gy.y*r.x); mot=max(mot,textureGrad(tMots,vec2(q.x+.5,1.-(float(i)+q.y+.5)/float(NM)),ga*e,gb*e).r); } }
  float us=texture2D(tSol,u/3.7+.2).g*.6+texture2D(tSol,u/.9).g*.4; mot*=smoothstep(.20,.36,us)*(1.-.35*fl);
  float k=exp(-loin*.055)*(1.-.94*fl)*(1.-.5*mot); vec3 n=relief(texture2D(tBitumeN,u/1.7).rgb,g,1.6*k,T,B); n=normalize(n+vec3(sin(vP.x*1.7+uT*.6+sin(vP.z*2.1)),0.,cos(vP.z*1.9-uT*.5))*.0018*fl);
  vec2 on=vec2(0.);
  #ifdef PLUIE
  float pm=smoothstep(-1.2,.3,large((vP.xz-uEO.xz)*vec2(1.,-1.)/uEe)*uEe); on=(ondes(vP.xz,.46,.9,1.5)+ondes(vP.xz+7.3,.31,.8,1.9)*.7)*pm*.10; on+=ondes(vP.xz*.9+3.1,.9,.16,.8)*.03;
  #else
  on=ondes(vP.xz,1.7,.09,.55)*.045*fl;
  #endif
  on*=exp(-loin*.06); n=normalize(n+vec3(on.x,0.,on.y));
  vec3 al=mix(vec3(.030)*(.5+s2.b),vec3(.42,.42,.40)*(.7+.5*us),mot)*mix(1.,.45,fl);
  if(dal>0.){ vec3 ad=lin(texture2D(tBeton,u/4.8+.13).rgb)*1.35; al=mix(al,ad*mix(1.,.62,fl),dal); }
  float ao=1.; if(dedans>.5){ lit(vL,fc); ao=E[NS+1]; } else for(int i=0;i<ET*4;i++) E[i]=0.;
  vec3 c=al*(diffuse(vP,g,n)+uCS*rayB(vP)*max(dot(n,-uDB),0.)*uSoleil*1.6+lampe(vP,n)*ao);
  #ifdef ENTREE
  c+=al*uBlanc*rayA(vP)*max(dot(n,normalize(SA-vP)),0.)*3.2; if(dedans<.5) c+=al*uBlanc*uOuv*.30*exp(-vP.z*.16)*exp(-abs(vP.x)*.12);
  #endif
  // reflet du lieu dans l'eau
  vec4 m=uMir*vec4(vP,1.); vec2 r=m.xy/m.w; float ru=mix(.55,.05,fl)*(1.-.35*mot)+.25*mot; r+=n.xz*vec2(.05,.11)*(1.-.75*fl)+on*vec2(.35,.7); vec3 Rf=vec3(0.); float w=0.; float j=ign(fc)+fract(uT*3.7);
  float lod=mix(4.2,.0,fl); for(int i=0;i<9;i++){ float t=(float(i)+fract(j))/9.-.5; float q=exp(-t*t*5.); Rf+=textureLod(tMir,r+vec2(t*.012*ru,t*.26*ru*uFlou),lod).rgb*q; w+=q; } Rf/=w;
  float F=.03+.97*pow(1.-max(dot(normalize(mix(g,n,.5)),v),0.),4.2); c=c*(1.-F*.8)+Rf*F*mix(.62,.96,fl)*(1.-.45*mot)*(1.-.35*dal*(1.-fl));
  gl_FragColor=vec4(air(c,vP,fc),1.); }`;
export const film = (n, o) => commun(n, o) + /* glsl */`
uniform sampler2D tFilm,tFilm2; uniform float uForce,uCoupe,uPlein; uniform vec2 uDim; uniform vec4 uCadre,uCadre2; varying vec3 vP; varying vec3 vG; varying vec2 vUv;
void main(){ vec3 c=lin(texture2D(tFilm,uCadre.xy+vUv*uCadre.zw).rgb); vec3 v=normalize(cameraPosition-vP);
  if(uCoupe>-.5){ // l'avant et l'après, coupés à l'angle de l'étoile
    float a=(vUv.x-.5)*uDim.x+(vUv.y-.5)*uDim.y*.7054, l=(uCoupe-.5)*(uDim.x+uDim.y*.7054)*1.04; vec3 d=lin(texture2D(tFilm2,uCadre2.xy+vUv*uCadre2.zw).rgb); float w=fwidth(a); c=mix(c,d,smoothstep(l-w,l+w,a)); c=mix(c,vec3(1.6),(1.-smoothstep(.012,.012+w*1.5,abs(a-l)))*step(.002,uCoupe)*step(uCoupe,.998)); }
  vec2 e=min(vUv,1.-vUv)*uDim; float b=smoothstep(.0,.02,min(e.x,e.y)); c*=b*uForce*mix(.72+.28*max(dot(v,normalize(vG)),0.),1.,uPlein);
  c+=lampe(vP,normalize(vG))*.02; vec3 f=air(c,vP,gl_FragCoord.xy); gl_FragColor=vec4(mix(f,c,uPlein),1.); }`;
export const ferme = (n, o) => commun(n, o) + /* glsl */`
uniform float uFerme; varying vec3 vP; void main(){ vec3 al=lin(texture2D(tBeton,vP.xy/4.8).rgb)*1.55; vec3 T,B; vec3 n=relief(texture2D(tBetonN,vP.xy/4.8).rgb,vec3(0.,0.,1.),2.3,T,B); gl_FragColor=vec4(al*(lampe(vP,n)+uBlanc*.0035),uFerme); }`;
// poussière qui flotte, éclairée par les films
export const airV = (n, o) => commun(n, o).replace('precision highp float;', '') + /* glsl */`
attribute vec3 h; uniform float uH; varying vec3 vC; void main(){ vec3 b=vec3(22.,7.6,24.); vec3 p=position*b+vec3(sin(uT*.11+h.x*30.)*.7+uT*.05,sin(uT*.09+h.y*30.)*.5-uT*.02,cos(uT*.10+h.z*30.)*.7+uT*.06); vec3 o=vec3(cameraPosition.x-11.,0.,cameraPosition.z-12.); p.xz=o.xz+mod(p.xz-o.xz,b.xz); p.y=mod(p.y,8.);
  vec3 c=vec3(0.); for(int i=0;i<NS;i++){ vec3 L=uS[i]-p; float d=dot(L,L); c+=uC[i]*max(dot(uN[i],-normalize(L)),0.)*7./(6.+d); }
  #ifdef ENTREE
  c*=step(p.z,-1.); c+=uBlanc*rayA(p)*.8;
  #endif
  c+=uCS*rayB(p)*.7; vC=c*(.25+.75*h.x)*.5; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float s=uH*(.010+.018*h.z*h.z)/-q.z; gl_PointSize=clamp(s,1.,9.); vC*=min(1.,s)*smoothstep(.2,1.4,-q.z); }`;
export const airF = `precision highp float; varying vec3 vC; void main(){ float a=smoothstep(.5,.05,length(gl_PointCoord-.5)); gl_FragColor=vec4(vC*a,1.); }`;
// la pluie, seulement là où l'étoile est ouverte
export const pluieV = (n, o) => commun(n, o).replace('precision highp float;', '') + /* glsl */`
attribute vec3 ou,h; uniform float uHaut; varying vec3 vC; varying vec2 vQ; void main(){ float vit=8.5+4.*h.x; vec3 p=vec3(ou.x,mod(ou.y-uT*vit,uHaut),ou.z); float lg=.34+.34*h.x; vec3 d=normalize(p-cameraPosition); vec3 l=normalize(cross(d,vec3(0.,1.,0.))); float z=length(p-cameraPosition); float la=max(.0042,z*.00052); vec3 w=p+vec3(0.,position.y*lg,0.)+l*position.x*la; vQ=position.xy*2.;
  vec3 c=uCS*rayB(p)*.42+uCS*.010; for(int i=0;i<NS;i++){ vec3 L=uS[i]-p; c+=uC[i]*max(dot(uN[i],-normalize(L)),0.)*2.2/(6.+dot(L,L)); } vC=c*(.4+.6*h.y)*smoothstep(.4,2.,z)*(.0042/la*.6+.4); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const pluieF = `precision highp float; varying vec3 vC; varying vec2 vQ; void main(){ float a=max(1.-vQ.x*vQ.x,0.)*smoothstep(1.,.2,abs(vQ.y)); gl_FragColor=vec4(vC*a,1.); }`;
