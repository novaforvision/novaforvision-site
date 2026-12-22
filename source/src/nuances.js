// Les matières du lieu (GLSL). Une salle = un nombre de sources (n) et quelques options.
export const commun = (n, o = {}) => /* glsl */`
precision highp float;
#define NS ${n}
#define NE ${n + 2}
#define ET ${Math.ceil((n + 2) / 4)}
${o.entree ? '#define ENTREE' : ''}
${o.pluie ? '#define PLUIE' : ''}
${o.fin ? '#define FIN' : ''}
uniform sampler2D tEtoile, tMur, tDalle, tTaches;
uniform vec3 uC[NS], uS[NS], uN[NS], uU[NS]; uniform vec2 uW[NS];
uniform vec3 uEO, uEX, uEY, uEN, uDB, uCS, uBlanc; uniform float uEe, uSoleil, uFais, uPortee, uBras, uBrume, uZ0;
uniform float uT, uOuv; uniform int uPas; uniform vec4 uLampe,uSpot;
const vec3 SA=vec3(0.,5.4,-15.); const float EY=3.7;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
#define HAUT clamp(vP.y/12.,0.,1.)
// ce qui brille est borné avant le lissage des bords : les contours restent nets, le halo rend l'éclat
vec3 sort(vec3 c){ float m=max(c.r,max(c.g,c.b)); return c*min(1.,1.5/max(m,1e-4)); }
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
  vec3 c=vec3(0.); if(uPas==0) return c; float j=fract((uPas>20?ign(fc)+alea(fc)*.3:alea(fc))+fract(uT*7.317)), n=float(uPas);
  #ifdef ENTREE
  if(ro.z>-.5&&uOuv>0.){ float e=t; if(rd.z<0.) e=min(e,max(ro.z,0.)/-rd.z); float s=min(e,34.)/n; float a=0.; for(int i=0;i<40;i++){ if(i>=uPas)break; vec3 p=ro+rd*(float(i)+j)*s; a+=rayA(p)*fumee(p); } c+=uBlanc*a*s*.017; }
  #endif
  if(uFais>0.&&uCS.x>.002){ float h0=dot(ro-uEO,uEN), dv=dot(rd,uEN), b=0., e=min(t,70.); if(abs(dv)>1e-4){ float t0=-h0/dv, t1=(uPortee-h0)/dv; b=max(b,min(t0,t1)); e=min(e,max(t0,t1)); } else if(h0>uPortee) e=-1.;
    if(b<e){ float s=(e-b)/n, a=0.; for(int i=0;i<40;i++){ if(i>=uPas)break; vec3 p=ro+rd*(b+(float(i)+j)*s); float h=dot(p-uEO,uEN); a+=rayB(p)*fumee(p)*(1.-smoothstep(uPortee*.25,uPortee,h))*(1.-uBras*smoothstep(1.6,4.6,abs(dot(p-uEO,uEX))/uEe)); } c+=uCS*a*s*uFais; } }
  return c;
}
vec3 faisceau(vec3 ro,vec3 rd,float t,vec2 fc){ if(uSpot.w<.002||uPas==0) return vec3(0.); vec3 q=ro-uSpot.xyz; float a=dot(rd.xz,rd.xz), b=dot(q.xz,rd.xz), h=sqrt(max(dot(q.xz,q.xz)-b*b/max(a,1e-4),0.)); if(h>3.) return vec3(0.); float m=-b/max(a,1e-4), w=3./sqrt(max(a,1e-4)), e=max(m-w,0.), f=min(m+w,t); if(f<=e) return vec3(0.); float s=(f-e)/10., j=fract(alea(fc+7.)+fract(uT*5.31)), r=0.; for(int i=0;i<10;i++){ vec3 p=ro+rd*(e+(float(i)+j)*s); vec3 S=uSpot.xyz-p; float d=length(S); r+=smoothstep(.885,.93,S.y/d)*fumee(p)/(1.2+d*d*.22); } return vec3(1.,.95,.87)*r*s*uSpot.w*.030; }
vec3 air(vec3 c,vec3 p,vec2 fc){ vec3 v=p-cameraPosition; float t=length(v); v/=t; c*=exp(-t*.0085); return c+brume(cameraPosition,v,t)+rayons(cameraPosition,v,t,fc)+faisceau(cameraPosition,v,t,fc); }
void axes(vec3 g,out vec3 T,out vec3 B){ T=normalize(abs(g.y)>.5?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),g)); B=cross(g,T); }
/*F*/// le mur : béton coulé en panneaux de 1,8 m. Chaque panneau prend une autre partie de la matière, un autre ton : rien ne se répète
void mur(vec3 p,vec3 g,float loin,float k,out vec3 al,out vec3 n,out float ru){
  vec3 T,B; axes(g,T,B); vec2 u=vec2(dot(p,T),dot(p,B)), q=u/1.8, dx=dFdx(q), dy=dFdy(q), id=floor(q), f=q-id; vec2 h=alea2(id+g.xz*17.3+g.y*5.1+3.), h2=alea2(id*1.7+g.zx*9.1+11.);
  vec2 s=vec2(h.x>.5?-1.:1.,h.y>.5?-1.:1.), w=(f-.5)*s+.5; w.y=fract(w.y+floor(h2.x*3.)/3.); vec4 t=textureGrad(tMur,w,dx*s,dy*s);
  vec4 z=texture2D(tTaches,u/13.+g.xz*.37); float co=texture2D(tTaches,vec2(u.y/12.,u.x/6.1)+g.xz*.21).g, px=max(length(dx),length(dy))*1.8;
  al=vec3(.268,.262,.252)*pow(t.r/.60,2.4)*mix(.80,1.20,z.r)*mix(.74,1.24,co)*mix(.84,1.15,h2.y); ru=clamp(mix(.30,.95,t.g)+(z.a-.5)*.12,.2,1.);
  vec2 e=min(f,1.-f)*1.8; float jo=min(e.x,e.y), kj=min(1.,.012/(px+.003)); jo=(1.-smoothstep(.003,.006+px,jo))*kj; al*=1.-.80*jo; ru=mix(ru,1.,jo);
  vec2 tr=vec2(abs(w.x-.5)-.333,min(abs(w.y-.12),abs(w.y-.86)))*1.8; float d=length(tr), kt=min(1.,.013/(px+.002)); float cr=(1.-smoothstep(.013,.016+px,d))*kt; al*=1.-.82*cr; float bo=(1.-smoothstep(.004,.010+px,abs(d-.021)))*kt*.6;
  vec2 m=(t.ba-.5)*2.*s; m=m*k*2.2*exp(-loin*.035)+tr/max(d,.001)*bo*.5*vec2(sign(w.x-.5),1.)*s; n=normalize(T*m.x+B*m.y+g); }/*f*/
// la lampe du visiteur : elle suit le curseur et révèle la matière
vec3 spot(vec3 p,vec3 n){ if(uSpot.w<.002) return vec3(0.); vec3 S=uSpot.xyz-p; float d=dot(S,S); S*=inversesqrt(d); return vec3(1.,.95,.87)*uSpot.w*(smoothstep(.885,.925,S.y)+.10*smoothstep(.2,.9,S.y))*max(dot(n,S),0.)*32./(4.+d); }
vec3 lampe(vec3 p,vec3 n){ vec3 L=uLampe.xyz-p; float d2=dot(L,L); L*=inversesqrt(d2); return vec3(1.,.96,.90)*uLampe.w*max(dot(n,L),0.)/(1.+d2*.55)+spot(p,n); }
// lumière reçue par un objet posé dans la salle : chaque écran est une surface qui éclaire
vec3 directs(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<NS;i++){ if(uC[i].x+uC[i].y+uC[i].z<.002) continue; vec3 L=uS[i]-p; float d=dot(L,L), A=4.*uW[i].x*uW[i].y; L*=inversesqrt(d); s+=uC[i]*max(dot(uN[i],-L),0.)*max(dot(n,L)*.9+.1,0.)*A/(3.1416*d+A); }
  for(int i=0;i<3;i++){ vec3 L=uEO+uEX*(float(i)-1.)*3.8*uEe-p; float d=dot(L,L), A=(i==1?6.:2.)*uEe*uEe; L*=inversesqrt(d); s+=uCS*1.5*max(dot(uEN,-L),0.)*max(dot(n,L)*.92+.08,0.)*A/(3.1416*d+A); } return s*1.9; }
vec3 refletE(vec3 p,vec3 R,float r){ float f=dot(R,uEN); if(f>-.01) return vec3(0.); float t=-dot(p-uEO,uEN)/f; if(t<=0.) return vec3(0.); vec3 q=p+R*t-uEO; float w=.06+t*r; return uCS*smoothstep(-w,w,large(vec2(dot(q,uEX),dot(q,uEY))/uEe)*uEe)*min(1.,1.6/(1.+w*1.4)); }
`;
export const vert = /* glsl */`
attribute vec2 uv2; attribute vec4 bo; attribute vec3 tu,tv; varying vec4 vBo; varying vec3 vTu; varying vec3 vTv; varying vec3 vP; varying vec3 vG; varying vec2 vL; varying vec2 vUv; invariant gl_Position;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vG=normalize(mat3(modelMatrix)*normal); vL=uv2; vUv=uv; vBo=bo; vTu=tu; vTv=tv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const lumieres = /* glsl */`
uniform sampler2D tL; uniform float uAmb; varying vec3 vP; varying vec3 vG; varying vec2 vL; varying vec2 vUv; varying vec4 vBo; varying vec3 vTu; varying vec3 vTv; float E[ET*4];
uniform vec2 uTL;
vec4 doux4(vec2 uv){
#ifdef FIN
  vec2 p=uv*uTL-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 a=w0+w1, b=w2+w3, A=(i-.5+w1/a)/uTL, C=(i+1.5+w3/b)/uTL;
  return (texture2D(tL,vec2(A.x,A.y))*a.x+texture2D(tL,vec2(C.x,A.y))*b.x)*a.y+(texture2D(tL,vec2(A.x,C.y))*a.x+texture2D(tL,vec2(C.x,C.y))*b.x)*b.y;
#else
  return texture2D(tL,uv);
#endif
}
void lit(vec2 l,vec2 fc){ float g=(alea(fc+fract(uT*7.31)*61.)-.5)*.0032; for(int k=0;k<ET;k++){ vec4 a=doux4(vec2(l.x,(l.y+float(k))/float(ET))); E[k*4]=a.x;E[k*4+1]=a.y;E[k*4+2]=a.z;E[k*4+3]=a.w; } for(int i=0;i<NS+1;i++){ float e=max(E[i]+g,0.); E[i]=e*e*e*.7; } }
vec3 diffuse(vec3 p,vec3 g,vec3 n){ vec3 s=vec3(0.);
  for(int i=0;i<NS;i++){ float e=E[i]; if(e<.00004) continue; vec3 L=normalize(uS[i]+uN[i]*.4-p); float r=(max(dot(n,L),0.)+.22)/(max(dot(g,L),0.)+.22); s+=uC[i]*e*clamp(r,.15,3.2); }
  vec3 L=normalize(uEO+uEN*.5-p); float r=(max(dot(n,L),0.)+.35)/(max(dot(g,L),0.)+.35); return s*1.9+uCS*E[NS]*uAmb*clamp(r,.3,2.2); }
vec3 reflets(vec3 p,vec3 n,vec3 v,float r){ vec3 R=reflect(-v,n), c=vec3(0.);
  for(int i=0;i<NS;i++){ if(E[i]<.0004) continue; float f=dot(R,uN[i]); if(f>-.02) continue; float t=dot(uS[i]-p,uN[i])/f; if(t<=0.) continue; vec3 q=p+R*t-uS[i]; vec2 d=max(vec2(abs(dot(q,uU[i])),abs(q.y))-uW[i],0.); float w=.12+t*r; c+=uC[i]*exp(-dot(d,d)/(w*w))*min(1.,6./(w*w*3.+1.))*smoothstep(0.,.03,E[i]); }
  return c+refletE(p,R,r)*smoothstep(0.,.006,E[NS]+.004); }
`;
const matiere = /* glsl */`
uniform float uNoir,uMouille;
void paroi(vec3 g,out vec3 n,out vec3 v,out float hum,out vec3 al,out float ru){ float loin=length(cameraPosition-vP); v=(cameraPosition-vP)/loin; mur(vP,g,loin,1.,al,n,ru);
  float z=texture2D(tTaches,vec2(vP.x+vP.z,vP.x-vP.z)/7.).b; hum=max(smoothstep(1.25,.05,vP.y+(z-.5)*1.7)*(1.-abs(g.y)),uMouille*step(.5,g.y)*smoothstep(.36,.60,z)); al*=1.-.52*hum; ru=mix(ru,.24,hum*.8);
  // les arêtes : un chanfrein de deux centimètres, un peu usé, qui accroche la lumière
  if(vBo.z>0.){ vec2 px=fwidth(vBo.xy)+1e-4, a=vBo.xy, b=vBo.zw-vBo.xy, d=min(a,b); float us=texture2D(tTaches,(vBo.xy+vP.xz)*.55).a; float w=.012+.020*us; vec2 e=(1.-smoothstep(vec2(w*.4),vec2(w)+px,d))*min(vec2(1.),vec2(w)/px); n=normalize(n+vTu*(a.x<b.x?-1.:1.)*e.x*.95+vTv*(a.y<b.y?-1.:1.)*e.y*.95); al*=1.+.45*max(e.x,e.y)*us; ru=mix(ru,.42,max(e.x,e.y)*.6); } }
`;
export const beton = (n, o) => commun(n, o) + lumieres + matiere + /* glsl */`
void main(){ vec3 g=normalize(vG); lit(vL,gl_FragCoord.xy); float ao=E[NS+1]; vec3 n,v,al; float hum,ru; 
  if(uNoir>.5){ v=normalize(cameraPosition-vP); float f=pow(1.-max(dot(g,v),0.),5.); vec3 c=reflets(vP,g,v,.10)*(.05+.6*f)+diffuse(vP,g,g)*.010; gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); return; }
  paroi(g,n,v,hum,al,ru);
  vec3 c=al*(diffuse(vP,g,n)+uCS*rayB(vP+g*.02)*max(dot(n,-uDB),0.)*smoothstep(.0,.12,dot(g,-uDB))*uSoleil+lampe(vP,n)*ao);
  float f=pow(1.-max(dot(n,v),0.),5.); c+=reflets(vP,normalize(mix(n,g,hum*.6)),v,ru*.62)*(.034+.50*f*(1.-ru*.55)+.05*hum*step(.5,g.y))*(1.25-ru)*ao;
  gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); }`;
// lettres coulées dans le béton (creux) ou peintes dessus
export const lettres = (n, o) => commun(n, o) + lumieres + matiere + /* glsl */`
uniform sampler2D tMot; uniform float uPeint,uProf,uAllume,uLignes; uniform vec2 uTaille;
void main(){ vec3 g=normalize(vG); lit(vL,gl_FragCoord.xy); float ao=E[NS+1]; vec3 n,v,al; float hum,ru; paroi(g,n,v,hum,al,ru); vec3 T,B; T=normalize(cross(vec3(0.,1.,0.),g)); B=cross(g,T);
  float m; vec3 ex=uCS*0.; float ombre=1.;
  if(uPeint>.5){ m=texture2D(tMot,vUv).r; float us=texture2D(tTaches,vP.zy/1.9+vP.xy/2.3).a; m*=smoothstep(.10,.34,us); al=mix(al,vec3(.46,.46,.44)*(.75+.4*us),m); if(m<.01) discard; }
  else { // creux : le fond recule, les bords prennent la lumière
    vec3 vt=vec3(dot(v,T),dot(v,B),max(dot(v,g),.2)); vec2 pr=-vt.xy/vt.z*uProf/uTaille; float m0=texture2D(tMot,vUv).r; m=texture2D(tMot,vUv+pr).r; vec2 e=vec2(.03)/uTaille; vec2 gr=vec2(texture2D(tMot,vUv+vec2(e.x,0.)).r-texture2D(tMot,vUv-vec2(e.x,0.)).r,texture2D(tMot,vUv+vec2(0.,e.y)).r-texture2D(tMot,vUv-vec2(0.,e.y)).r);
    vec3 L=normalize(uEO+uEN*.5-vP); vec3 lt=vec3(dot(L,T),dot(L,B),max(dot(L,g),.12)); vec2 so=lt.xy/lt.z*uProf/uTaille; for(int k=1;k<=6;k++) ombre=min(ombre,mix(1.,texture2D(tMot,vUv+pr+so*float(k)/6.).r,.9));
    float li=floor((1.-vUv.y)*uLignes)/uLignes; float al2=smoothstep(0.,1.,(uAllume-li*.62)/.38); al2*=1.-.25*exp(-al2*3.)*step(.5,fract(uT*9.+li*7.))*step(al2,.9); float fond=m*m0; ex=uBlanc*al2*(fond*(1.02+.10*vUv.y)*mix(vec3(1.),al*5.5,.38)+(m0-fond)*al*1.5); float bord=clamp(length(gr)*1.2,0.,1.)*m0; n=normalize(n+(T*gr.x+B*gr.y)*1.6*m0); al=mix(al,al*.62,m*m0); ombre=mix(1.,ombre,m*m0); }
  vec3 c=al*(diffuse(vP,g,n)*mix(.35,1.,ombre)+uCS*rayB(vP+g*.02)*max(dot(n,-uDB),0.)*smoothstep(.0,.12,dot(g,-uDB))*uSoleil*ombre+lampe(vP,n)*ao)+ex;
  gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); }`;
export const facade = (n, o) => commun(n, o) + lumieres + /* glsl */`
void main(){ vec3 g=vec3(0.,0.,1.); vec2 p=vP.xy-vec2(0.,EY); vec3 al,n; float ru, loin=length(cameraPosition-vP); mur(vP,g,loin,1.35,al,n,ru); vec3 v=(cameraPosition-vP)/loin;
  float d=max(-large(p),0.); float e=.10; vec2 q=vec2(large(p+vec2(e,0.))-large(p-vec2(e,0.)),large(p+vec2(0.,e))-large(p-vec2(0.,e)))/(2.*e);
  // la lumière rase le mur depuis le bord de l'étoile : elle meurt vite, le bas du mur se perd dans le noir
  vec3 L=normalize(vec3(q,.15+.06*d)); float m=max(dot(n,L),0.); float bas=mix(.10,1.,smoothstep(.1,2.6,vP.y)); vec3 H=normalize(L+v); float sp=pow(max(dot(n,H),0.),mix(90.,14.,ru))*(1.1-ru);
  vec3 c=uBlanc*uOuv*((al*m+sp*.10)*(3.4*exp(-d/.22)+.85*exp(-d/.80)+.10*exp(-d/2.6)))*bas; c+=al*lampe(vP,n)*bas+al*uBlanc*.0016*bas;
  gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); }`;
export const tranche = (n, o) => commun(n, o) + lumieres + /* glsl */`
uniform float uZt,uTl; void main(){ vec3 g=normalize(vG),al,n; float ru; mur(vP,vec3(0.,0.,1.),1.,1.,al,n,ru); al=vec3(.27,.264,.254)*(.72+.56*texture2D(tDalle,vec2(vP.x+vP.y,vP.z)/2.6).r); float k=smoothstep(.02,-.9,vP.z-uZt);
  vec3 c=al*uBlanc*uTl*(.62+.95*k); gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); }`;
// la lumière dans une étoile : pleine, puis l'œil s'habitue et on voit ce qu'il y a derrière
export const lueur = (n, o) => commun(n, o) + /* glsl */`
uniform float uLueur,uAd,uVoir; uniform sampler2D tAutre; uniform vec2 uRes; varying vec3 vP;
void main(){ vec3 q=vP-uEO; vec2 p=${o && o.devant ? 'vP.xy-vec2(0.,EY)' : 'vec2(dot(q,uEX),dot(q,uEY))/uEe'}; float d=max(large(p),0.); float a=mix(exp(-d/(.05+.16*uAd))*smoothstep(0.,.45,uAd),1.,smoothstep(.62,1.,uAd)); vec3 c=uBlanc*uLueur*a; if(uVoir>0.) c+=texture2D(tAutre,gl_FragCoord.xy/uRes).rgb*uVoir; gl_FragColor=vec4(sort(c),HAUT); }`;
export const sol = (n, o) => commun(n, o) + lumieres + /* glsl */`
#define NM ${Math.max(1, o.mots || 1)}
uniform sampler2D tMir,tMots; uniform mat4 uMir; uniform vec4 uMot[NM]; uniform vec2 uMotR[NM]; uniform float uEau; uniform vec4 uDalle;
// ronds dans l'eau
vec2 ondes(vec2 p,float cel,float dens,float vit){ vec2 s=vec2(0.); vec2 id=floor(p/cel); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(float(x),float(y)); vec2 h=alea2(c); float ph=uT*vit+h.x*13.7+h.y*5.3; float k=floor(ph); vec2 r=alea2(c+k*17.13); if(r.x>dens) continue; vec2 o=(c+.15+.7*alea2(c+k*3.71+5.))*cel; float f=fract(ph); vec2 e=p-o; float d=length(e)+1e-4; float R=f*cel*.95; float w=(d-R)/(.018+.02*f); s+=e/d*sin(w*2.2)*exp(-w*w*.55)*(1.-f)*(1.-f); } return s; }
uniform float uHm; uniform vec4 uLigne;
void main(){ vec3 g=vec3(0.,1.,0.); vec2 u=vP.xz*vec2(1.,-1.);
  #ifdef ENTREE
  float dedans=step(vP.z,-.9);
  #else
  float dedans=1.;
  #endif
  vec3 v=cameraPosition-vP; float loin=length(v); v/=loin; vec2 fc=gl_FragCoord.xy;
  // dalles de béton lissé de 4,25 m, joints sciés
  vec2 q=u/4.25, dx=dFdx(u), dy=dFdy(u), id=floor(q), f=q-id; vec2 h=alea2(id+5.); vec4 t=textureGrad(tDalle,u/2.8+h*7.,dx/2.8,dy/2.8); vec4 z=texture2D(tTaches,u/9.3+.13), z2=texture2D(tTaches,u/27.+.41); float px=max(length(dx),length(dy));
  vec2 ej=min(f,1.-f)*4.25; float jo=(1.-smoothstep(.003,.006+px,min(ej.x,ej.y)))*min(1.,.010/(px+.002))*dedans;
  float ea=z2.b*.62+z.b*.38; float fl=smoothstep(.490,.545,ea+(.5-t.r)*.15+uEau-.02*jo), mo=smoothstep(.22,.50,ea+(z.a-.5)*.10+uEau); if(dedans<.5){ fl=1.; mo=1.; }
  float dal=0.; if(uDalle.z>0.){ float d=length(vP.xz-uDalle.xy); dal=smoothstep(uDalle.z+.01,uDalle.z-.01,d); }
  // marquage peint au sol
  float mot=0.; vec2 gx=dFdx(vP.xz), gy=dFdy(vP.xz); for(int i=0;i<NM;i++){ vec2 q=vP.xz-uMot[i].xy; vec2 r=uMotR[i]; q=vec2(q.x*r.x-q.y*r.y,q.x*r.y+q.y*r.x)/uMot[i].zw; if(abs(q.x)<.495&&abs(q.y)<.49){ vec2 e=vec2(1.,-1./float(NM))/uMot[i].zw; vec2 ga=vec2(gx.x*r.x-gx.y*r.y,gx.x*r.y+gx.y*r.x), gb=vec2(gy.x*r.x-gy.y*r.y,gy.x*r.y+gy.y*r.x); mot=max(mot,textureGrad(tMots,vec2(q.x+.5,1.-(float(i)+q.y+.5)/float(NM)),ga*e,gb*e).r); } }
  float us=texture2D(tTaches,u/1.7+.2).a*.55+t.g*.45; mot*=smoothstep(.18,.36,us)*(1.-.30*fl)*(1.-jo);
  float ru=mix(.52,.20,mo)*mix(.55,1.45,t.g); ru=mix(ru,.52,mot*.8); ru=mix(ru,dedans>.5?.018:.034,fl); ru=mix(ru,.9,jo*(1.-fl));
  vec2 mn=(t.ba-.5)*2.; float k=1.5*exp(-loin*.05)*(1.-.96*fl); vec3 n=normalize(vec3(mn.x*k,1.,-mn.y*k)); n=normalize(n+vec3(sin(vP.x*1.7+uT*.6+sin(vP.z*2.1)),0.,cos(vP.z*1.9-uT*.5))*.0014*fl);
  vec2 on=vec2(0.);
  #ifdef PLUIE
  float pm=smoothstep(-1.2,.3,large((vP.xz-uEO.xz)*vec2(1.,-1.)/uEe)*uEe); on=(ondes(vP.xz,.46,.9,1.5)+ondes(vP.xz+7.3,.31,.8,1.9)*.7)*pm*.10; on+=ondes(vP.xz*.9+3.1,.9,.16,.8)*.03;
  #else
  on=ondes(vP.xz,1.7,.07,.5)*.030*fl;
  #endif
  on*=exp(-loin*.06); n=normalize(n+vec3(on.x,0.,on.y));
  vec3 al=vec3(.066,.0645,.062)*pow(t.r/.55,1.8)*mix(.82,1.18,z.r)*mix(.88,1.12,h.x)*mix(1.,.70,mo); al=mix(al,vec3(.40,.395,.38)*(.62+.6*us),mot); al*=mix(1.,.58,fl)*(1.-.8*jo);
  if(dal>0.){ vec3 ad=vec3(.25,.245,.236)*(.6+.8*t.r)*mix(.7,1.2,z.r); al=mix(al,ad*mix(1.,.62,fl),dal); }
  float ao=1.; if(dedans>.5){ lit(vL,fc); ao=E[NS+1]; } else for(int i=0;i<ET*4;i++) E[i]=0.;
  vec3 c=al*(diffuse(vP,g,n)+uCS*rayB(vP)*max(dot(n,-uDB),0.)*uSoleil*1.6+lampe(vP,n)*ao);
  #ifdef ENTREE
  c+=al*uBlanc*rayA(vP)*max(dot(n,normalize(SA-vP)),0.)*3.2*dedans;
  #endif
  if(uLigne.w>.001&&dedans>.5){ // le fil : une ligne de lumière dans la dalle, qui s'allume à mesure qu'on avance
    float dx2=abs(vP.x-uLigne.x), pz=fwidth(vP.x)+.0005, on2=smoothstep(uLigne.z-.35,uLigne.z+.05,vP.z), da=smoothstep(uLigne.y+.02,uLigne.y,vP.z); float li=(1.-smoothstep(.024,.024+pz,dx2))*min(1.,.048/pz); float av=max(uLigne.z-vP.z,0.), dl=dx2*dx2+av*av; c=mix(c,vec3(.010),li*da); c+=uBlanc*li*da*mix(.11,1.5,on2)*uLigne.w; c+=al*uBlanc*da*uLigne.w*(.16*on2/(dx2+.05)+.05/(dl+.12))*1.4; }
  // reflet du lieu : net au pied des choses, de plus en plus fondu avec la hauteur, selon l'état du sol
  vec4 m=uMir*vec4(vP,1.); vec2 r=m.xy/m.w; r+=n.xz*vec2(.05,.10)*(1.-.6*fl)+on*vec2(.35,.7); float ha=textureLod(tMir,r,3.5).a*12., d=ha/max(v.y,.035), s=ru*d/(loin+d); vec3 Rf=vec3(0.); float w=0.;
  float lod=clamp(log2(s*.42*uHm+1.),0.,6.); for(int i=0;i<11;i++){ float t=(float(i)-5.)/5., q=exp(-t*t*2.2); Rf+=textureLod(tMir,r+vec2((mod(float(i),3.)-1.)*.16*s,t*.85*s),lod).rgb*q; w+=q; } Rf/=w;
  float F=.024+.976*pow(1.-max(dot(normalize(mix(g,n,.5)),v),0.),4.4); F*=mix(1.,.40,smoothstep(.05,.8,ru)); F*=(1.-.40*mot)*(1.-.35*dal*(1.-fl)); if(dedans<.5) F*=.92*exp(-max(vP.z,0.)*.035);
  c=c*(1.-F*.8)+Rf*F;
  gl_FragColor=vec4(sort(air(c,vP,fc)),1.); }`;
// tubes et chemins de câbles : acier peint, éclairé par la carte de lumière du plafond
export const metal = (n, o) => commun(n, o) + lumieres + /* glsl */`
uniform float uPlat; void main(){ vec3 n=normalize(vG), v=cameraPosition-vP; float loin=length(v); v/=loin; lit(vL,gl_FragCoord.xy); float us=texture2D(tTaches,vec2(vP.z/3.1,vP.x+vP.y)).a, sa=texture2D(tTaches,vec2(vP.z/11.,vP.y*.3)).r; vec3 al=mix(vec3(.072,.071,.069),vec3(.105,.103,.10),sa)*(.75+.5*us); float ru=.30+.30*us;
  if(uPlat>.5&&n.y<-.5){ float pz=fwidth(vP.z)*1.2, z=abs(fract(vP.z/.16)-.5)*.16, x=abs(fract((vUv.x*uPlat)/.09)-.5)*.09; al*=1.-.85*(1.-smoothstep(.045,.047+pz,z))*(1.-smoothstep(.016,.018+pz,x))*min(1.,.05/(pz+.01)); }
  vec3 c=al*(diffuse(vP,vec3(0.,-1.,0.),n)*1.25+lampe(vP,n)); float f=pow(1.-max(dot(n,v),0.),5.); c+=reflets(vP,n,v,ru)*(.10+.6*f)*(1.1-ru); gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); }`;
// la housse : satin noir, plis, bord éclairé
export const housse = (n, o) => commun(n, o) + /* glsl */`
uniform sampler2D tHousse; varying vec3 vP; varying vec3 vG; varying vec2 vUv; varying vec2 vL; void main(){ vec3 g=normalize(vG), v=cameraPosition-vP; float loin=length(v); v/=loin; vec4 t=texture2D(tHousse,vUv); vec3 px=dFdx(vP),py=dFdy(vP); vec2 ux=dFdx(vUv),uy=dFdy(vUv); float de=ux.x*uy.y-uy.x*ux.y; vec3 T=normalize((px*uy.y-py*ux.y)*sign(de)+1e-6), B=normalize((py*ux.x-px*uy.x)*sign(de)+1e-6); vec2 m=(t.ba-.5)*2.; vec3 n=normalize(T*m.x*1.25+B*m.y*1.25+g); if(vL.x>.5) n=g;
  float ao=smoothstep(-.02,.42,vP.y)*(.45+.55*smoothstep(.2,1.,t.g)); vec3 al=mix(vec3(.105,.104,.106),vec3(.016),vL.x)*(.6+.8*t.r); vec3 c=al*(directs(vP,n)*ao+uCS*rayB(vP)*max(dot(n,-uDB),0.)*uSoleil*.8+lampe(vP,n));
  vec3 R=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),3.), ru=mix(.38,.6,vL.x); vec3 s=refletE(vP,R,ru); for(int i=0;i<NS;i++){ float fr=dot(R,uN[i]); if(fr>-.02) continue; float k=dot(uS[i]-vP,uN[i])/fr; if(k<=0.) continue; vec3 q=vP+R*k-uS[i]; vec2 d=max(vec2(abs(dot(q,uU[i])),abs(q.y))-uW[i],0.); float w=.12+k*ru; s+=uC[i]*exp(-dot(d,d)/(w*w))*min(1.,6./(w*w*3.+1.)); }
  c+=s*(.085+1.55*f)*ao*(1.-.6*vL.x); gl_FragColor=vec4(sort(air(c,vP,gl_FragCoord.xy)),HAUT); }`;
export const film = (n, o) => commun(n, o) + /* glsl */`
uniform sampler2D tFilm,tFilm2; uniform float uForce,uCoupe,uPlein; uniform vec2 uDim; uniform vec4 uCadre,uCadre2; varying vec3 vP; varying vec3 vG; varying vec2 vUv;
void main(){ vec3 c=lin(texture2D(tFilm,uCadre.xy+vUv*uCadre.zw).rgb); vec3 v=normalize(cameraPosition-vP);
  if(uCoupe>-.5){ // l'avant et l'après, coupés à l'angle de l'étoile
    float a=(vUv.x-.5)*uDim.x+(vUv.y-.5)*uDim.y*.7054, l=(uCoupe-.5)*(uDim.x+uDim.y*.7054)*1.04; vec3 d=lin(texture2D(tFilm2,uCadre2.xy+vUv*uCadre2.zw).rgb); float w=fwidth(a); c=mix(c,d,smoothstep(l-w,l+w,a)); c=mix(c,vec3(1.6),(1.-smoothstep(.012,.012+w*1.5,abs(a-l)))*step(.002,uCoupe)*step(uCoupe,.998)); }
  vec2 e=min(vUv,1.-vUv)*uDim; float be=min(e.x,e.y), pb=fwidth(be)+1e-4; float b=smoothstep(.020-pb*.5,.020+pb*.5,be); c*=b*uForce*mix(.72+.28*max(dot(v,normalize(vG)),0.),1.,uPlein);
  c+=vec3(.05,.05,.052)*(1.-b)*(1.-uPlein)*(1.-smoothstep(.002,.004+pb,abs(be-.018)))*min(1.,.006/pb)*uForce+lampe(vP,normalize(vG))*mix(.045,.014,b); vec3 f=air(c,vP,gl_FragCoord.xy); gl_FragColor=vec4(sort(mix(f,c,uPlein)),HAUT); }`;
export const ferme = (n, o) => commun(n, o) + /* glsl */`
uniform float uFerme; varying vec3 vP; void main(){ vec3 al,n; float ru; mur(vP,vec3(0.,0.,1.),length(cameraPosition-vP),1.35,al,n,ru); gl_FragColor=vec4(al*(lampe(vP,n)+uBlanc*.0016),uFerme); }`;
// poussière qui flotte, éclairée par les films
export const airV = (n, o) => commun(n, o).replace('precision highp float;', '').replace(/\/\*F\*\/[\s\S]*?\/\*f\*\//, '') + /* glsl */`
attribute vec3 h; uniform float uH; varying vec3 vC; void main(){ vec3 b=vec3(22.,7.6,24.); vec3 p=position*b+vec3(sin(uT*.11+h.x*30.)*.7+uT*.05,sin(uT*.09+h.y*30.)*.5-uT*.02,cos(uT*.10+h.z*30.)*.7+uT*.06); vec3 o=vec3(cameraPosition.x-11.,0.,cameraPosition.z-12.); p.xz=o.xz+mod(p.xz-o.xz,b.xz); p.y=mod(p.y,8.);
  vec3 c=vec3(0.); for(int i=0;i<NS;i++){ vec3 L=uS[i]-p; float d=dot(L,L); c+=uC[i]*max(dot(uN[i],-normalize(L)),0.)*7./(6.+d); }
  #ifdef ENTREE
  c*=step(p.z,-1.); c+=uBlanc*rayA(p)*.8;
  #endif
  c+=uCS*rayB(p)*.7; vC=c*(.25+.75*h.x)*.5; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float s=uH*(.010+.018*h.z*h.z)/-q.z; gl_PointSize=clamp(s,1.,9.); vC*=min(1.,s)*smoothstep(.2,1.4,-q.z); }`;
export const airF = `precision highp float; varying vec3 vC; void main(){ float a=smoothstep(.5,.05,length(gl_PointCoord-.5)); gl_FragColor=vec4(vC*a,1.); }`;
// la pluie, seulement là où l'étoile est ouverte
export const pluieV = (n, o) => commun(n, o).replace('precision highp float;', '').replace(/\/\*F\*\/[\s\S]*?\/\*f\*\//, '') + /* glsl */`
attribute vec3 ou,h; uniform float uHaut; varying vec3 vC; varying vec2 vQ; void main(){ float vit=8.5+4.*h.x; vec3 p=vec3(ou.x,mod(ou.y-uT*vit,uHaut),ou.z); float lg=.34+.34*h.x; vec3 d=normalize(p-cameraPosition); vec3 l=normalize(cross(d,vec3(0.,1.,0.))); float z=length(p-cameraPosition); float la=max(.0042,z*.00052); vec3 w=p+vec3(0.,position.y*lg,0.)+l*position.x*la; vQ=position.xy*2.;
  vec3 c=uCS*rayB(p)*.42+uCS*.010; for(int i=0;i<NS;i++){ vec3 L=uS[i]-p; c+=uC[i]*max(dot(uN[i],-normalize(L)),0.)*2.2/(6.+dot(L,L)); } vC=c*(.4+.6*h.y)*smoothstep(.4,2.,z)*(.0042/la*.6+.4); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const pluieF = `precision highp float; varying vec3 vC; varying vec2 vQ; void main(){ float a=max(1.-vQ.x*vQ.x,0.)*smoothstep(1.,.2,abs(vQ.y)); gl_FragColor=vec4(vC*a,1.); }`;
