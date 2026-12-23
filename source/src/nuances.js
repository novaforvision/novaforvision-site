// Les matières du lieu (GLSL). Une salle = un nombre de sources (n) et quelques options.
export const commun = (n, o = {}) => /* glsl */`
precision highp float;
#define NS ${n}
#define NE ${n + 2}
#define ET ${Math.ceil((n + 2) / 4)}
${o.entree ? '#define ENTREE' : ''}
${o.pluie ? '#define PLUIE' : ''}
${o.fin ? '#define FIN' : ''}
${o.perce ? '#define PERCE' : ''}
#define NSP ${o.spots || 1}
uniform sampler2D tEtoile, tMur, tDalle, tTaches;
uniform vec3 uC[NS], uS[NS], uN[NS], uU[NS]; uniform vec2 uW[NS];
uniform vec3 uEO, uEX, uEY, uEN, uDB, uCS, uBlanc; uniform float uEe, uSoleil, uFais, uPortee, uBras, uBrume, uZ0, uFlou;
uniform float uT, uOuv; uniform vec4 uLampe,uSpots[NSP];
const vec3 SA=vec3(0.,5.4,-15.); const float EY=3.7;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
#define HAUT clamp(vP.y/12.,0.,1.)
// ce qui brille est borné avant le lissage des bords : les contours restent nets, le halo rend l'éclat
vec3 sort(vec3 c){ float m=max(c.r,max(c.g,c.b)); return c*min(1.,1.5/max(m,1e-4)); }
float fin(vec2 p){ vec2 u=p/vec2(18.,9.)+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return -1.; return texture2D(tEtoile,u).r-.5; }
float large(vec2 p){ vec2 q=clamp(p,vec2(-8.9,-4.4),vec2(8.9,4.4)); vec4 e=texture2D(tEtoile,q/vec2(18.,9.)+.5); float f=e.r-.5; return mix(f,(e.g-.5)*12.,smoothstep(.3,.45,abs(f)))-length(p-q); }
float masque(vec2 p,float w){ return smoothstep(-w,w,w<.3?fin(p):large(p)); }
// une lumière qui s'étale perd ses parties fines : les bras de l'étoile s'éteignent avant son cœur
float fuite(vec2 p,float w){ return smoothstep(-.14*w,w,w<.3?fin(p):large(p)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float alea(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 alea2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
#ifdef ENTREE
float rayA(vec3 p){ if(p.z<0.) return 0.; float k=-SA.z/(p.z-SA.z); vec2 q=mix(SA.xy,p.xy,k)-vec2(0.,EY); float d=length(p-SA); return masque(q,.012+.010*p.z)*225./(d*d)*uOuv; }
#endif
// lumière qui entre par l'étoile de la salle
float rayB(vec3 p){ float h=dot(p-uEO,uEN); if(h<0.) return 0.; float s=h/dot(uDB,uEN); vec3 q=p-uDB*s-uEO; vec2 e=vec2(dot(q,uEX),dot(q,uEY))/uEe; float w=.02+uFlou*s/uEe;
  #ifdef PLUIE
  float k=smoothstep(1.,12.,h); if(k<=0.) return fuite(e,w); if(k>=1.) return fuite(vec2(e.x,-e.y),w); return mix(fuite(e,w),fuite(vec2(e.x,-e.y),w),k);
  #else
  return fuite(e,w);
  #endif
}
// lueur de l'air autour des films
vec3 brume(vec3 ro,vec3 rd,float t){
  vec3 c=vec3(0.); float a=0.; if(ro.z>uZ0){ if(rd.z>-1e-4) return c; a=(uZ0-ro.z)/rd.z; if(a>=t) return c; }
  for(int i=0;i<NS;i++){ if(uC[i].x+uC[i].y+uC[i].z<.002) continue; vec3 L=uS[i]+uN[i]*1.6-ro; float b=dot(L,rd), h=sqrt(max(dot(L,L)-b*b,0.)+5.5); c+=uC[i]*uW[i].x*uW[i].y*.1372*(atan((t-b)/h)-atan((a-b)/h))/h; }
  return c*uBrume;
}
vec3 air(vec3 c,vec3 p){ vec3 v=p-cameraPosition; float t=length(v); v/=t; return c*exp(-t*.0085)+brume(cameraPosition,v,t); }
void axes(vec3 g,out vec3 T,out vec3 B){ T=normalize(abs(g.y)>.5?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),g)); B=cross(g,T); }
/*F*/// le mur : béton coulé en panneaux de 1,8 m. Chaque panneau prend une autre partie de la matière, un autre ton : rien ne se répète
void mur(vec3 p,vec3 g,float loin,float k,out vec3 al,out vec3 n,out float ru){
  vec3 T,B; axes(g,T,B); vec2 u=vec2(dot(p,T),dot(p,B)), q=u/1.8, dx=dFdx(q), dy=dFdy(q), id=floor(q), f=q-id; vec2 h=alea2(id+g.xz*17.3+g.y*5.1+3.), h2=alea2(id*1.7+g.zx*9.1+11.);
  vec2 s=vec2(h.x>.5?-1.:1.,h.y>.5?-1.:1.), w=(f-.5)*s+.5; w.y=fract(w.y+floor(h2.x*3.)/3.); vec4 t=textureGrad(tMur,w,dx*s,dy*s);
  vec4 z=texture2D(tTaches,u/13.+g.xz*.37); float co=texture2D(tTaches,vec2(u.y/12.,u.x/6.1)+g.xz*.21).g, px=max(length(dx),length(dy))*1.8;
  al=vec3(.232,.226,.217)*pow(t.r/.60,2.9)*mix(.70,1.24,z.r)*mix(.58,1.30,co)*mix(.80,1.16,h2.y); ru=clamp(mix(.26,.95,t.g)+(z.a-.5)*.22-(1.-co)*.10,.18,1.);
  vec2 e=min(f,1.-f)*1.8; float jo=min(e.x,e.y), kj=min(1.,.012/(px+.003)); jo=(1.-smoothstep(.003,.006+px,jo))*kj; al*=1.-.80*jo; ru=mix(ru,1.,jo);
  vec2 tr=vec2(abs(w.x-.5)-.333,min(abs(w.y-.12),abs(w.y-.86)))*1.8; float d=length(tr), kt=min(1.,.013/(px+.002)); float cr=(1.-smoothstep(.013,.016+px,d))*kt; al*=1.-.82*cr; float bo=(1.-smoothstep(.004,.010+px,abs(d-.021)))*kt*.6;
  vec2 m=(t.ba-.5)*2.*s; m=m*k*2.9*exp(-loin*.026)+tr/max(d,.001)*bo*.5*vec2(sign(w.x-.5),1.)*s; n=normalize(T*m.x+B*m.y+g); }/*f*/
// la lampe du visiteur : elle suit le curseur et révèle la matière
vec3 spot(vec3 p,vec3 n){ float r=0.; for(int i=0;i<NSP;i++){ if(uSpots[i].w<.002) continue; vec3 S=uSpots[i].xyz-p; float d=dot(S,S); if(d>90.) continue; S*=inversesqrt(d); r+=uSpots[i].w*(smoothstep(.885,.955,S.y)*(.55+.45*smoothstep(.93,.995,S.y))+.035*smoothstep(.2,.9,S.y))*max(dot(n,S),0.)*32./(4.+d); } return vec3(1.,.95,.87)*r; }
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
// dans le puits, les côtés, le haut et l'entrée se perdent dans le noir
float penombre(vec3 p){
  #ifdef PLUIE
  float x=max(abs(p.x)-6.2,0.)/2.9, y=max(p.y-9.5,0.)/6.5, z=max(p.z+13.,0.)/7.; vec3 o=p-uEO; return .035+.965*max(exp(-x*x-y*y*.8-z*z*.7),.9*exp(-dot(o,o)/30.));
  #else
  return 1.;
  #endif
}
vec3 diffuse(vec3 p,vec3 g,vec3 n){ vec3 s=vec3(0.);
  for(int i=0;i<NS;i++){ float e=E[i]; if(e<.00004) continue; vec3 L=normalize(uS[i]+uN[i]*.4-p); float r=(max(dot(n,L),0.)+.22)/(max(dot(g,L),0.)+.22); s+=uC[i]*e*clamp(r,.15,3.2); }
  vec3 L=normalize(uEO+uEN*.5-p); float r=(max(dot(n,L),0.)+.35)/(max(dot(g,L),0.)+.35); return s*1.9+uCS*E[NS]*uAmb*penombre(p)*clamp(r,.3,2.2); }
vec3 reflets(vec3 p,vec3 n,vec3 v,float r){ vec3 R=reflect(-v,n), c=vec3(0.);
  for(int i=0;i<NS;i++){ if(E[i]<.0004) continue; float f=dot(R,uN[i]); if(f>-.02) continue; float t=dot(uS[i]-p,uN[i])/f; if(t<=0.) continue; vec3 q=p+R*t-uS[i]; vec2 d=max(vec2(abs(dot(q,uU[i])),abs(q.y))-uW[i],0.); float w=.12+t*r; c+=uC[i]*exp(-dot(d,d)/(w*w))*min(1.,6./(w*w*3.+1.))*smoothstep(0.,.03,E[i]); }
  return c+refletE(p,R,r)*smoothstep(0.,.006,E[NS]+.004); }
`;
const matiere = /* glsl */`
uniform float uNoir,uMouille,uRim;
void paroi(vec3 g,out vec3 n,out vec3 v,out float hum,out vec3 al,out float ru){ float loin=length(cameraPosition-vP); v=(cameraPosition-vP)/loin; mur(vP,g,loin,1.,al,n,ru);
  float z=texture2D(tTaches,vec2(vP.x+vP.z,vP.x-vP.z)/7.).b; hum=max(smoothstep(1.25,.05,vP.y+(z-.5)*1.7)*(1.-abs(g.y)),uMouille*step(.5,g.y)*smoothstep(.36,.60,z)); al*=1.-.52*hum; ru=mix(ru,.24,hum*.8);
  // les arêtes : un chanfrein de deux centimètres, un peu usé, qui accroche la lumière
  if(vBo.z>0.){ vec2 px=fwidth(vBo.xy)+1e-4, a=vBo.xy, b=vBo.zw-vBo.xy, d=min(a,b); float us=texture2D(tTaches,(vBo.xy+vP.xz)*.55).a; float w=.012+.020*us; vec2 e=(1.-smoothstep(vec2(w*.4),vec2(w)+px,d))*min(vec2(1.),vec2(w)/px); n=normalize(n+vTu*(a.x<b.x?-1.:1.)*e.x*.95+vTv*(a.y<b.y?-1.:1.)*e.y*.95); al*=1.+.45*max(e.x,e.y)*us; ru=mix(ru,.42,max(e.x,e.y)*.6); } }
`;
export const beton = (n, o) => commun(n, o) + lumieres + matiere + /* glsl */`
void main(){ vec3 g=normalize(vG); lit(vL,gl_FragCoord.xy); float ao=E[NS+1]; vec3 n,v,al; float hum,ru; 
  if(uNoir>.5){ v=normalize(cameraPosition-vP); float f=pow(1.-max(dot(g,v),0.),5.); vec3 c=reflets(vP,g,v,.10)*(.05+.6*f)+diffuse(vP,g,g)*.010; gl_FragColor=vec4(sort(air(c,vP)),HAUT); return; }
  paroi(g,n,v,hum,al,ru);
  vec3 c=al*(diffuse(vP,g,n)+uCS*rayB(vP+g*.02)*max(dot(n,-uDB),0.)*smoothstep(.0,.12,dot(g,-uDB))*uSoleil+lampe(vP,n)*ao);
  float f=pow(1.-max(dot(n,v),0.),5.); c+=reflets(vP,normalize(mix(n,g,hum*.6)),v,ru*.62)*(.034+.50*f*(1.-ru*.55)+.05*hum*step(.5,g.y))*(1.25-ru)*ao;
  #ifdef PERCE
  { vec3 q=vP-uEO; vec2 p=vec2(dot(q,uEX),dot(q,uEY))/uEe; float d=max(-large(p),0.)*uEe, e=.10; vec2 q2=vec2(large(p+vec2(e,0.))-large(p-vec2(e,0.)),large(p+vec2(0.,e))-large(p-vec2(0.,e)))/(2.*e); vec3 L=normalize(uEX*q2.x+uEY*q2.y+g*(.13+.07*d)); vec3 H=normalize(L+v); float sp=pow(max(dot(n,H),0.),mix(90.,14.,ru))*(1.1-ru);
    c+=uCS*uRim*(al*max(dot(n,L),0.)+sp*.05)*(1.5*exp(-d/.20)+.62*exp(-d/.85)+.10*exp(-d/2.8)); }
  #endif
  gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
// lettres coulées dans le béton (creux) ou peintes dessus
export const lettres = (n, o) => commun(n, o) + lumieres + matiere + /* glsl */`
uniform sampler2D tMot; uniform float uPeint,uProf,uAllume,uLignes,uGroupe; uniform vec2 uTaille;
void main(){ vec3 g=normalize(vG); lit(vL,gl_FragCoord.xy); float ao=E[NS+1]; vec3 n,v,al; float hum,ru; paroi(g,n,v,hum,al,ru); vec3 T,B; T=normalize(cross(vec3(0.,1.,0.),g)); B=cross(g,T);
  float m; vec3 ex=uCS*0.; float ombre=1.;
  if(uPeint>.5){ m=texture2D(tMot,vUv).r; float us=texture2D(tTaches,vP.zy/1.9+vP.xy/2.3).a; m*=smoothstep(.10,.34,us); al=mix(al,vec3(.46,.46,.44)*(.75+.4*us),m); if(m<.01) discard; }
  else { // creux : le fond recule, les bords prennent la lumière
    vec3 vt=vec3(dot(v,T),dot(v,B),max(dot(v,g),.2)); vec2 pr=-vt.xy/vt.z*uProf/uTaille; float m0=texture2D(tMot,vUv).r; m=texture2D(tMot,vUv+pr).r; vec2 e=vec2(.03)/uTaille; vec2 gr=vec2(texture2D(tMot,vUv+vec2(e.x,0.)).r-texture2D(tMot,vUv-vec2(e.x,0.)).r,texture2D(tMot,vUv+vec2(0.,e.y)).r-texture2D(tMot,vUv-vec2(0.,e.y)).r);
    vec3 L=normalize(uEO+uEN*.5-vP); vec3 lt=vec3(dot(L,T),dot(L,B),max(dot(L,g),.12)); vec2 so=lt.xy/lt.z*uProf/uTaille; for(int k=1;k<=6;k++) ombre=min(ombre,mix(1.,texture2D(tMot,vUv+pr+so*float(k)/6.).r,.9));
    float li=floor((1.-vUv.y)*uLignes)/uLignes; float al2=smoothstep(0.,1.,(min(uAllume,1.)-li*.62)/.38); float retrait=1.-.74*clamp(uAllume-1.,0.,1.)*step(li,uGroupe-.01); al2*=1.-.25*exp(-al2*3.)*step(.5,fract(uT*9.+li*7.))*step(al2,.9); float fond=m*m0, dz=0.; for(int k=1;k<=10;k++) dz+=texture2D(tMot,vUv+pr*(float(k)-.5)/10.).r*.1; /* profondeur touchée sur le flanc : claire au fond, sombre au bord */ fond*=smoothstep(.72,.97,dz); ex=uBlanc*al2*retrait*(fond*(1.02+.10*vUv.y)*mix(vec3(1.),al*5.5,.38)+(m0-fond)*al*(.10+2.6*dz*dz*dz)); float bord=clamp(length(gr)*1.2,0.,1.)*m0; n=normalize(n+(T*gr.x+B*gr.y)*1.6*m0); al=mix(al,al*.62,m*m0); ombre=mix(1.,ombre,m*m0); }
  vec3 c=al*(diffuse(vP,g,n)*mix(.35,1.,ombre)+uCS*rayB(vP+g*.02)*max(dot(n,-uDB),0.)*smoothstep(.0,.12,dot(g,-uDB))*uSoleil*ombre+lampe(vP,n)*ao)+ex;
  gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
export const facade = (n, o) => commun(n, o) + lumieres + /* glsl */`
void main(){ vec3 g=vec3(0.,0.,1.); vec2 p=vP.xy-vec2(0.,EY); vec3 al,n; float ru, loin=length(cameraPosition-vP); mur(vP,g,loin,1.35,al,n,ru); vec3 v=(cameraPosition-vP)/loin;
  float d=max(-large(p),0.); float e=.10; vec2 q=vec2(large(p+vec2(e,0.))-large(p-vec2(e,0.)),large(p+vec2(0.,e))-large(p-vec2(0.,e)))/(2.*e);
  // la lumière rase le mur depuis le bord de l'étoile : elle meurt vite, le bas du mur se perd dans le noir
  vec3 L=normalize(vec3(q,.15+.06*d)); float m=max(dot(n,L),0.); float bas=mix(.10,1.,smoothstep(.1,2.6,vP.y)); vec3 H=normalize(L+v); float sp=pow(max(dot(n,H),0.),mix(90.,14.,ru))*(1.1-ru);
  vec3 c=uBlanc*uOuv*((al*m+sp*.10)*(3.1*exp(-d/.13)+.92*exp(-d/.62)+.13*exp(-d/2.4)))*bas; c+=al*lampe(vP,n)*bas+al*uBlanc*.0016*bas;
  gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
export const tranche = (n, o) => commun(n, o) + lumieres + /* glsl */`
uniform float uTl,uEp; void main(){ vec3 g=normalize(vG), Z=vec3(0.,0.,1.), T=normalize(cross(Z,g)), v=cameraPosition-vP; float loin=length(v); v/=loin; if(dot(g,v)<0.) g=-g; // x : le long du contour, y : la profondeur, en mètres
  vec2 q=vUv, u=q/vec2(1.55,1.55), dx=dFdx(u), dy=dFdy(u); float px=max(length(dFdx(q)),length(dFdy(q))), pan=floor(q.x/2.4); vec2 h=alea2(vec2(pan,3.)), w=u+h*7.3; w=abs(fract(w*.5)*2.-1.); vec2 w2=abs(fract((u*2.9+h.yx*3.)*.5)*2.-1.); vec4 t=textureGrad(tMur,w.yx,dx.yx,dy.yx), t2=textureGrad(tMur,w2,dx*2.9,dy*2.9), z=texture2D(tTaches,vec2(q.x/6.,q.y/3.)+h), co=texture2D(tTaches,vec2(q.x/2.1,q.y/9.+h.y));
  vec3 al=vec3(.235,.228,.218)*pow(t.r/.60,3.6)*pow(t2.r/.60,2.1)*mix(.62,1.30,z.r)*mix(.62,1.26,co.g)*mix(.84,1.14,h.x); float ru=clamp(mix(.28,.95,t.g)-(1.-co.g)*.12,.2,1.);
  // joints de coffrage en travers, bulles, et l'arête avant ébréchée
  float jx=abs(fract(q.x/2.4)-.5)*2.4; jx=1.2-jx; float jo=(1.-smoothstep(.004,.008+px,jx))*min(1.,.014/(px+.003)); al*=1.-.78*jo; float li=abs(fract(q.y/.225+.5)-.5)*.225; al*=1.-.30*(1.-smoothstep(.001,.004+px,li))*min(1.,.006/(px+.002));
  float ar=1.-smoothstep(.018,.050+.030*z.a,min(q.y,uEp-q.y)+.05*(t2.r-.6)), ecl=smoothstep(.56,.68,texture2D(tTaches,q*1.3).a+.22*ar)*ar; al*=1.+.34*ar; al=mix(al,vec3(.115,.110,.103)*(.6+.9*t2.g),ecl); ru=mix(ru,1.,ecl);
  vec2 m=(t.ba-.5)*2.+(t2.ba-.5)*1.5; m*=3.1*exp(-loin*.05); m.y+=(ecl-.5)*ar*.5; vec3 n=normalize(g+T*m.y+Z*m.x);
  // la lumière vient de l'autre côté : elle rase la tranche et se perd vers nous
  float k=clamp(q.y/uEp,0.,1.); vec3 L=normalize(-Z*.86+g*.42+T*.16), H=normalize(L+v); float r=max(dot(n,L),0.), d=max(dot(n,g),0.); float at=.10+.32*k+1.15*k*k*k; vec3 c=al*uBlanc*uTl*(r*at*2.5+d*(.05+.13*k)); c+=uBlanc*uTl*pow(max(dot(n,H),0.),mix(70.,12.,ru))*(1.1-ru)*at*.055; c+=al*lampe(vP,n);
  gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
// la lumière dans une étoile : pleine, puis l'œil s'habitue et on voit ce qu'il y a derrière
export const lueur = (n, o) => commun(n, o) + /* glsl */`
uniform float uLueur,uAd,uVoir,uImage; uniform sampler2D tAutre,tFilm; uniform vec4 uCadre; uniform vec2 uRes; varying vec3 vP;
void main(){ vec3 q=vP-uEO; vec2 p=${o && o.devant ? 'vP.xy-vec2(0.,EY)' : 'vec2(dot(q,uEX),dot(q,uEY))/uEe'}; float d=max(large(p),0.); float a=mix(exp(-d/(.035+.12*uAd))*smoothstep(0.,.45,uAd),1.,smoothstep(.62,1.,uAd)); vec3 c=uBlanc*uLueur*a; if(uImage>0.){ vec2 f=uCadre.xy+clamp(p/vec2(14.4,8.1)+.5,0.,1.)*uCadre.zw; vec3 im=lin(texture2D(tFilm,f).rgb); c=mix(c,im*1.25+uBlanc*.9*exp(-d/.018),uImage); } if(uVoir>0.) c+=texture2D(tAutre,gl_FragCoord.xy/uRes).rgb*uVoir; gl_FragColor=vec4(sort(c),HAUT); }`;
export const sol = (n, o) => commun(n, o) + lumieres + /* glsl */`
#define NM ${Math.max(1, o.mots || 1)}
uniform sampler2D tMir,tMots; uniform mat4 uMir; uniform vec4 uMot[NM]; uniform vec2 uMotR[NM]; uniform float uEau;
// ronds dans l'eau
vec2 ondes(vec2 p,float cel,float dens,float vit){ vec2 s=vec2(0.); vec2 id=floor(p/cel); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(float(x),float(y)); vec2 h=alea2(c); float ph=uT*vit+h.x*13.7+h.y*5.3; float k=floor(ph); vec2 r=alea2(c+k*17.13); if(r.x>dens) continue; vec2 o=(c+.15+.7*alea2(c+k*3.71+5.))*cel; float f=fract(ph); vec2 e=p-o; float d=length(e)+1e-4; float R=f*cel*.95; float w=(d-R)/(.018+.02*f); s+=e/d*sin(w*2.2)*exp(-w*w*.55)*(1.-f)*(1.-f); } return s; }
uniform float uHm; uniform vec2 uMotE[NM]; uniform sampler2D tOndes;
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
  // marquage peint au sol
  float mot=0., vif=0., lui=0., fp=9.; vec2 gx=dFdx(vP.xz), gy=dFdy(vP.xz); for(int i=0;i<NM;i++){ vec2 q=vP.xz-uMot[i].xy; vec2 r=uMotR[i]; q=vec2(q.x*r.x-q.y*r.y,q.x*r.y+q.y*r.x)/uMot[i].zw; float av=uMotE[i].y-(q.x+.5)*.8, on=smoothstep(0.,.14,av)*uMotE[i].x; if(uMotE[i].x>.001){ vec2 e=max(abs(q)-vec2(.44,.36),0.)*uMot[i].zw; lui+=on*exp(-dot(e,e)*1.5); } if(abs(q.x)<.495&&abs(q.y)<.49){ vec2 e=vec2(1.,-1./float(NM))/uMot[i].zw; vec2 ga=vec2(gx.x*r.x-gx.y*r.y,gx.x*r.y+gx.y*r.x), gb=vec2(gy.x*r.x-gy.y*r.y,gy.x*r.y+gy.y*r.x); float mm=textureGrad(tMots,vec2(q.x+.5,1.-(float(i)+q.y+.5)/float(NM)),ga*e,gb*e).r; mot=max(mot,mm); vec2 tt=vec2(1024.,float(textureSize(tMots,0).y)); fp=min(fp,max(length(ga*e*tt),length(gb*e*tt))); vif=max(vif,mm*on*(1.+1.4*exp(-av*av*60.))); } } if(mot>.002){ float net=clamp((mot-.5)/max(fwidth(mot)*1.1,.02)+.5,0.,1.); net=mix(mot,net,smoothstep(3.,1.2,fp)); vif*=net/mot; mot=net; }
  float us=texture2D(tTaches,u/1.7+.2).a*.55+t.g*.45; float use=smoothstep(.18,.36,us)*(1.-jo); mot*=use*(1.-.30*fl); vif*=mix(1.,use,.55)*(.80+.35*t.r);
  float ru=mix(.52,.20,mo)*mix(.55,1.45,t.g); ru=mix(ru,.52,mot*.8); ru=mix(ru,dedans>.5?.018:.034,fl); ru=mix(ru,.9,jo*(1.-fl));
  vec2 mn=(t.ba-.5)*2.; float k=1.5*exp(-loin*.05)*(1.-.96*fl); vec3 n=normalize(vec3(mn.x*k,1.,-mn.y*k)); n=normalize(n+vec3(sin(vP.x*1.7+uT*.6+sin(vP.z*2.1)),0.,cos(vP.z*1.9-uT*.5))*.0014*fl);
  vec2 on=vec2(0.);
  #ifdef PLUIE
  float pm=smoothstep(-1.2,.3,large((vP.xz-uEO.xz)*vec2(1.,-1.)/uEe)*uEe); if(pm>.002){ on=(texture2D(tOndes,vP.xz/4.8).xy+texture2D(tOndes,vP.xz/3.04+.37).zw*.7)*pm*.060; } if(loin<34.) on+=ondes(vP.xz*.9+3.1,.7,.12,.9)*.014;
  #else
  if(fl>.004) on=ondes(vP.xz,1.7,.07,.5)*.030*fl;
  #endif
  on*=exp(-loin*.06); n=normalize(n+vec3(on.x,0.,on.y));
  vec3 al=vec3(.060,.0585,.056)*pow(t.r/.55,2.2)*mix(.82,1.18,z.r)*mix(.88,1.12,h.x)*mix(1.,.70,mo); al=mix(al,vec3(.40,.395,.38)*(.62+.6*us),mot); al*=mix(1.,.58,fl)*(1.-.8*jo);
  float ao=1.; if(dedans>.5){ lit(vL,fc); ao=E[NS+1]; } else for(int i=0;i<ET*4;i++) E[i]=0.;
  
  #ifdef PLUIE
  // la lumière de l'étoile tombe sur du béton mouillé : bord doux, grain visible, les ronds de pluie la font trembler
  float ra=rayB(vP+vec3(on.x,0.,on.y)*1.6), ca=1.+dot(on,vec2(5.,-4.)); vec3 c=al*(diffuse(vP,g,n)+uCS*ra*max(ca,.25)*max(dot(n,-uDB),0.)*uSoleil*(.35+1.1*pow(t.r/.55,2.))+lampe(vP,n)*ao);
  #else
  vec3 c=al*(diffuse(vP,g,n)+uCS*rayB(vP)*max(dot(n,-uDB),0.)*uSoleil*1.6+lampe(vP,n)*ao);
  #endif

  #ifdef ENTREE
  c+=al*uBlanc*rayA(vP)*max(dot(n,normalize(SA-vP)),0.)*3.2*dedans;
  #endif
  c+=uBlanc*(vif*.95+al*lui*.85);
  // reflet du lieu : net au pied des choses, de plus en plus fondu avec la hauteur, selon l'état du sol
  vec4 m=uMir*vec4(vP,1.); vec2 r=m.xy/m.w; r+=n.xz*vec2(.05,.10)*(1.-.6*fl)+on*vec2(.35,.7); float ha=textureLod(tMir,r,3.5).a*12., d=ha/max(v.y,.035), s=ru*d/(loin+d); vec3 Rf=vec3(0.); float w=0.;
  float lod=clamp(log2(s*.42*uHm+1.),0.,6.); for(int i=0;i<11;i++){ float t=(float(i)-5.)/5., q=exp(-t*t*2.2); Rf+=textureLod(tMir,r+vec2((mod(float(i),3.)-1.)*.16*s,t*.85*s),lod).rgb*q; w+=q; } Rf/=w;
  float F=.024+.976*pow(1.-max(dot(normalize(mix(g,n,.5)),v),0.),4.4); F*=mix(1.,.40,smoothstep(.05,.8,ru)); F*=1.-.40*mot; if(dedans<.5) F*=.92*exp(-max(vP.z,0.)*.035);
  c=c*(1.-F*.8)+Rf*F;
  gl_FragColor=vec4(sort(air(c,vP)),1.); }`;
// tubes et chemins de câbles : acier peint, éclairé par la carte de lumière du plafond
export const metal = (n, o) => commun(n, o) + lumieres + /* glsl */`
uniform float uPlat; void main(){ vec3 n=normalize(vG), v=cameraPosition-vP; float loin=length(v); v/=loin; lit(vL,gl_FragCoord.xy); float us=texture2D(tTaches,vec2(vP.z/3.1,vP.x+vP.y)).a, sa=texture2D(tTaches,vec2(vP.z/11.,vP.y*.3)).r; vec3 al=mix(vec3(.072,.071,.069),vec3(.105,.103,.10),sa)*(.75+.5*us); float ru=.30+.30*us;
  if(uPlat>.5&&n.y<-.5){ float pz=fwidth(vP.z)*1.2, z=abs(fract(vP.z/.16)-.5)*.16, x=abs(fract((vUv.x*uPlat)/.09)-.5)*.09; al*=1.-.85*(1.-smoothstep(.045,.047+pz,z))*(1.-smoothstep(.016,.018+pz,x))*min(1.,.05/(pz+.01)); }
  vec3 c=al*(diffuse(vP,vec3(0.,-1.,0.),n)*1.25+lampe(vP,n)); float f=pow(1.-max(dot(n,v),0.),5.); c+=reflets(vP,n,v,ru)*(.10+.6*f)*(1.1-ru); gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
export const film = (n, o) => commun(n, o) + /* glsl */`
uniform sampler2D tFilm,tFilm2; uniform float uForce,uCoupe,uPlein; uniform vec2 uDim; uniform vec4 uCadre,uCadre2; varying vec3 vP; varying vec3 vG; varying vec2 vUv;
void main(){ vec3 c=lin(texture2D(tFilm,uCadre.xy+vUv*uCadre.zw).rgb); vec3 v=normalize(cameraPosition-vP);
  if(uCoupe>-.5){ // l'avant et l'après, coupés à l'angle de l'étoile
    float a=(vUv.x-.5)*uDim.x+(vUv.y-.5)*uDim.y*.7054, l=(uCoupe-.5)*(uDim.x+uDim.y*.7054)*1.04; vec3 d=lin(texture2D(tFilm2,uCadre2.xy+vUv*uCadre2.zw).rgb); float w=fwidth(a); c=mix(c,d,smoothstep(l-w,l+w,a)); c=mix(c,vec3(1.6),(1.-smoothstep(.012,.012+w*1.5,abs(a-l)))*step(.002,uCoupe)*step(uCoupe,.998)); }
  vec2 e=min(vUv,1.-vUv)*uDim; float be=min(e.x,e.y), pb=fwidth(be)+1e-4; float b=smoothstep(.020-pb*.5,.020+pb*.5,be); c*=b*uForce*mix(.72+.28*max(dot(v,normalize(vG)),0.),1.,uPlein);
  c+=vec3(.05,.05,.052)*(1.-b)*(1.-uPlein)*(1.-smoothstep(.002,.004+pb,abs(be-.018)))*min(1.,.006/pb)*uForce+lampe(vP,normalize(vG))*mix(.045,.014,b); vec3 f=air(c,vP); gl_FragColor=vec4(sort(mix(f,c,uPlein)),HAUT); }`;
export const ferme = (n, o) => commun(n, o) + /* glsl */`
uniform float uFerme; varying vec3 vP; void main(){ vec3 al,n; float ru; mur(vP,vec3(0.,0.,1.),length(cameraPosition-vP),1.35,al,n,ru); gl_FragColor=vec4(al*(lampe(vP,n)+uBlanc*.0016),uFerme); }`;
// poussière qui flotte, éclairée par les films
export const airV = (n, o) => commun(n, o).replace('precision highp float;', '').replace(/\/\*F\*\/[\s\S]*?\/\*f\*\//, '') + /* glsl */`
attribute vec3 h; uniform float uH; varying vec3 vC; void main(){ vec3 b=vec3(22.,7.6,24.); vec3 p=position*b+vec3(sin(uT*.11+h.x*30.)*.7+uT*.05,sin(uT*.09+h.y*30.)*.5-uT*.02,cos(uT*.10+h.z*30.)*.7+uT*.06); vec3 o=vec3(cameraPosition.x-11.,0.,cameraPosition.z-12.); p.xz=o.xz+mod(p.xz-o.xz,b.xz); p.y=mod(p.y,8.);
  vec3 c=vec3(0.); for(int i=0;i<NS;i++){ vec3 L=uS[i]-p; float d=dot(L,L); c+=uC[i]*max(dot(uN[i],-normalize(L)),0.)*7./(6.+d); }
  #ifdef ENTREE
  c*=step(p.z,-1.); c+=uBlanc*rayA(p)*.8;
  #endif
  c+=uCS*rayB(p)*.7; vC=c*(.25+.75*h.x)*.5; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float s=uH*(.0055+.0085*h.z*h.z)/-q.z; gl_PointSize=clamp(s,1.,4.5); vC*=min(1.,s*s)*smoothstep(.5,2.2,-q.z); }`;
export const airF = `precision highp float; varying vec3 vC; void main(){ float a=smoothstep(.5,.05,length(gl_PointCoord-.5)); gl_FragColor=vec4(vC*a,1.); }`;
// la pluie, seulement là où l'étoile est ouverte
export const pluieV = (n, o) => commun(n, o).replace('precision highp float;', '').replace(/\/\*F\*\/[\s\S]*?\/\*f\*\//, '') + /* glsl */`
attribute vec3 ou,h; uniform float uHaut,uH; varying vec3 vC; varying vec2 vQ; void main(){ float vit=8.2+2.6*h.x; vec3 p=vec3(ou.x+(h.z-.5)*.10,mod(ou.y-uT*vit,uHaut),ou.z); float lg=.30+.24*h.x; vec3 d=p-cameraPosition; float z=length(d); d/=z; vec3 l=normalize(cross(d,vec3(0.,1.,0.))+1e-5); float px=z/uH, la=max(.0016,px*.95), fi=min(1.,.0016/la*2.2+.10); // jamais moins d'un point de large : on baisse alors l'éclat
  vec3 w=p+vec3(0.,position.y*lg,0.)+l*position.x*la; vQ=position.xy*2.; float dos=pow(max(dot(d,vec3(0.,1.,0.)),0.),3.); // quand on regarde vers le ciel, les gouttes ne deviennent pas des traits
  vec3 c=uCS*rayB(p)*.62+uCS*.006; for(int i=0;i<NS;i++){ vec3 L=uS[i]-p; c+=uC[i]*max(dot(uN[i],-normalize(L)),0.)*2.2/(6.+dot(L,L)); } vC=c*(.22+.62*h.y*h.y)*fi*smoothstep(1.6,6.5,z)*(1.-.82*dos)*exp(-z*.012); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const pluieF = `precision highp float; varying vec3 vC; varying vec2 vQ; void main(){ float a=max(1.-vQ.x*vQ.x,0.)*smoothstep(-1.,.1,vQ.y)*smoothstep(1.,.35,vQ.y); gl_FragColor=vec4(vC*a,1.); }`;
// les impacts : une couronne de quelques millimètres là où la goutte touche le sol
export const eclatV = (n, o) => commun(n, o).replace('precision highp float;', '').replace(/\/\*F\*\/[\s\S]*?\/\*f\*\//, '') + /* glsl */`
attribute vec3 ou,h; uniform float uH; varying vec3 vC; varying vec2 vQ; varying float vF; void main(){ float ph=uT*(2.2+h.x)+h.y*17.; vec2 a=alea2(ou.xz*3.1+floor(ph)*1.37)-.5; vec3 p=vec3(ou.x+a.x*.9,.004,ou.z+a.y*.9); vF=fract(ph)*2.6; vec3 d=p-cameraPosition; float z=length(d); vec3 l=normalize(vec3(d.z,0.,-d.x)); float ta=(.022+.030*h.z)*(.35+vF); vec3 w=p+l*position.x*2.*ta+vec3(0.,(position.y+.5)*ta*1.1,0.); vQ=position.xy*2.; vC=uCS*(rayB(p)*.55+.004)*step(vF,1.)*(1.-vF)*smoothstep(1.5,4.,z)*min(1.,ta*uH/z*.5); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const eclatF = `precision highp float; varying vec3 vC; varying vec2 vQ; varying float vF; void main(){ vec2 q=vec2(vQ.x,(vQ.y+1.)*.5); float r=length(vec2(q.x,q.y*1.2)); float a=exp(-pow((r-.55-.3*vF)/.16,2.))*smoothstep(0.,.2,q.y)+.6*exp(-dot(q,q)*9.); gl_FragColor=vec4(vC*a,1.); }`;
/* ---------- l'air : rayons et brume calculés à part, à mi-définition, puis lissés ---------- */
export const volume = (n, o) => commun(n, o) + /* glsl */`
precision highp sampler3D; uniform sampler2D uProf;
#define BX 7.6
#define BY 3.2
 uniform sampler3D tFum; uniform mat4 uInv; uniform vec3 uOeil; uniform int uPas; uniform float uImg; varying vec2 u;
// une vraie fumée : trois tailles de volutes qui glissent l'une dans l'autre
float fumee(vec3 p){ vec3 q=p*vec3(.075,.095,.075)+vec3(uT*.006,-uT*.004,uT*.005); float a=texture(tFum,q).r, b=texture(tFum,q*2.6+vec3(.31,uT*.012,.17)).r, c=texture(tFum,q*6.7+vec3(-uT*.02,.4,.2)).r; return clamp((a*.56+b*.30+c*.14-.30)*2.6,.06,1.7); }
void main(){ float z=texture2D(uProf,u).r; vec4 w=uInv*vec4(vec3(u,z)*2.-1.,1.); vec3 P=w.xyz/w.w, ro=uOeil, rd=P-ro; float t=length(rd); rd/=t; vec2 fc=gl_FragCoord.xy; float j=fract(ign(fc)+uImg*.618034), N=float(uPas); vec3 c=vec3(0.);
  #ifdef ENTREE
  if(ro.z>-.5&&uOuv>0.){ float e=t; if(rd.z<0.) e=min(e,max(ro.z,0.)/-rd.z); float s=min(e,34.)/N, a=0.; for(int i=0;i<64;i++){ if(i>=uPas)break; vec3 p=ro+rd*(float(i)+j)*s; float ra=rayA(p); if(ra>.0004) a+=ra*fumee(p); } c+=uBlanc*a*s*.0125; }
  #endif
  if(uFais>0.&&uCS.x+uCS.y+uCS.z>.006){ float h0=dot(ro-uEO,uEN), dv=dot(rd,uEN), b=0., e=min(t,70.); if(abs(dv)>1e-4){ float t0=-h0/dv, t1=(uPortee-h0)/dv; b=max(b,min(t0,t1)); e=min(e,max(t0,t1)); } else if(h0>uPortee) e=-1.;
    { float cd=1./dot(uDB,uEN); vec3 o=ro-uEO; vec2 a0=vec2(dot(o,uEX)-dot(uDB,uEX)*h0*cd,dot(o,uEY)-dot(uDB,uEY)*h0*cd)/uEe, a1=vec2(dot(rd,uEX)-dot(uDB,uEX)*dv*cd,dot(rd,uEY)-dot(uDB,uEY)*dv*cd)/uEe; a1+=vec2(lessThan(abs(a1),vec2(1e-5)))*2e-5; vec2 m1=(-vec2(BX,BY)-a0)/a1, m2=(vec2(BX,BY)-a0)/a1, lo=min(m1,m2), hi=max(m1,m2); b=max(b,max(lo.x,lo.y)); e=min(e,min(hi.x,hi.y)); }
    if(b<e){ float M=clamp(ceil((e-b)/.8)+5.,6.,N*.7), s=(e-b)/M, a=0.; int nb=int(M); for(int i=0;i<64;i++){ if(i>=nb)break; float l=b+(float(i)+j)*s; vec3 p=ro+rd*l; float ra=rayB(p); if(ra<.004) continue; float h=dot(p-uEO,uEN); a+=ra*fumee(p)*(1.-smoothstep(uPortee*.25,uPortee,h))*(1.-uBras*smoothstep(1.6,4.6,abs(dot(p-uEO,uEX))/uEe))*smoothstep(.4,3.4,l); } c+=uCS*a*s*uFais; } }
  for(int k=0;k<NSP;k++){ if(uSpots[k].w<.002) continue; vec3 q=ro-uSpots[k].xyz; float a=dot(rd.xz,rd.xz), b=dot(q.xz,rd.xz), h=sqrt(max(dot(q.xz,q.xz)-b*b/max(a,1e-4),0.)); if(h>3.) continue; float m=-b/max(a,1e-4), W=3./sqrt(max(a,1e-4)), e=max(m-W,0.), f=min(m+W,t); if(f<=e) continue; float s=(f-e)/14., r=0.; for(int i=0;i<14;i++){ vec3 p=ro+rd*(e+(float(i)+j)*s); vec3 S=uSpots[k].xyz-p; float d=length(S); r+=smoothstep(.885,.955,S.y/d)*fumee(p)/(1.2+d*d*.22); } c+=vec3(1.,.95,.87)*r*s*uSpots[k].w*.026; }
  gl_FragColor=vec4(c,t); }`;

/* ---------- le poste de travail : bureau, portable, et celui qui monte ---------- */
export const posteV = /* glsl */`
attribute vec2 uv2; attribute vec4 bo; varying vec4 vBo; varying vec3 vP; varying vec3 vG; varying vec2 vL; varying vec2 vUv; varying vec3 vQ; varying vec3 vNl; uniform float uT; invariant gl_Position;
#ifdef VIVANT
uniform vec4 uCorps,uBassin,uJambes,uPieds,uDoigts; uniform vec2 uMain; uniform vec3 uGeste; // tête (hoche, tourne, penche) ; bassin (côté, haut, tourne, penche) ; jambes (talon g, d, genou g, d) ; pieds (glisse g, d, lève g, d)
mat2 tour(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
#endif
void main(){ vec3 q=position, n=normal; vQ=position; vNl=normal;
  #ifdef VIVANT
  float bras=smoothstep(.16,.36,-q.z)*(1.-smoothstep(uCorps.x-.10,uCorps.x+.02,q.y))*smoothstep(.62,.69,q.y);
  // les jambes : le talon bat, le genou s'ouvre, le pied change de place. La hanche ne bouge pas
  { bool g=q.x<0.; float sous=1.-smoothstep(.59,.66,q.y), m=mix(smoothstep(.03,-.26,q.z)*smoothstep(0.,.06,abs(q.x)),1.,1.-smoothstep(.34,.50,q.y))*sous, bas=1.-smoothstep(.12,.52,q.y), ta=g?uJambes.x:uJambes.y, ge=g?uJambes.z:uJambes.w; vec2 pi=g?uPieds.xz:uPieds.yw;
    q.y+=m*(ta*mix(clamp((q.z+.38)/.20,0.,1.),.72,smoothstep(.06,.22,q.y))+pi.y*mix(1.,.7,smoothstep(.10,.50,q.y))); q.x+=(g?-1.:1.)*ge*smoothstep(.03,.50,q.y)*m; q.z+=pi.x*bas*m; }
  // il respire
  float b=sin(uT*1.45)+.25*sin(uT*2.9+.6), to=smoothstep(uCorps.z,uCorps.x-.16,q.y)*(1.-bras); q+=n*b*.0022*to*(1.-.7*smoothstep(uCorps.x-.02,uCorps.x+.08,q.y)); q.y+=b*.0030*to; q.z+=b*.0016*to;
  // il se recale : le bassin et le dos bougent, les mains restent sur le clavier et les genoux suivent à peine
  { float k=smoothstep(.40,.50,q.y)*mix(smoothstep(-.28,.0,q.z),1.,smoothstep(.60,.68,q.y))*(1.-bras); vec3 c=vec3(0.,.50,.06), d=q-c; mat2 A=tour(uBassin.w*k), B=tour(uBassin.z*k); d.yz=A*d.yz; n.yz=A*n.yz; d.xz=B*d.xz; n.xz=B*n.xz; q=c+d+vec3(uBassin.xy,0.)*k; }
  // il tourne la tête
  { float te=smoothstep(uCorps.x-.05,uCorps.x+.11,position.y); vec3 c=vec3(0.,uCorps.x,uCorps.y)+vec3(uBassin.xy,0.), d=q-c; mat2 A=tour(uGeste.x*te), B=tour(uGeste.y*te), C=tour(uGeste.z*te); d.xy=C*d.xy; n.xy=C*n.xy; d.yz=A*d.yz; n.yz=A*n.yz; d.xz=B*d.xz; n.xz=B*n.xz; q=c+d; }
  // les mains : la droite glisse sur le pavé et clique, les doigts se lèvent puis frappent
  { float ma=smoothstep(uCorps.w+.16,uCorps.w,position.z)*bras, bout=smoothstep(uCorps.w+.075,uCorps.w,position.z)*bras; if(position.x>0.){ q.xz+=uMain*ma; q.y+=(uDoigts.z*.016-uDoigts.w*.004)*bout; } else q.y+=(position.x<-.10?uDoigts.x:uDoigts.y)*.016*bout; }
  #endif
  vec4 w=modelMatrix*vec4(q,1.); vP=w.xyz; vG=normalize(mat3(modelMatrix)*n); vL=uv2; vUv=uv; vBo=bo; gl_Position=projectionMatrix*viewMatrix*w; }`;
const poste = /* glsl */`
varying vec3 vP; varying vec3 vG; varying vec2 vL; varying vec2 vUv; varying vec4 vBo; varying vec3 vQ; varying vec3 vNl;
uniform mat4 uPos; uniform vec3 uMO,uMX,uMY,uMN,uMC; uniform vec2 uMW; uniform vec4 uBu; uniform float uBh,uFond;
vec3 loc(vec3 p){ return (uPos*vec4(p,1.)).xyz; } vec3 locd(vec3 d){ return normalize(mat3(uPos)*d); }
// ce que le plateau et l'écran ouvert cachent (repère du poste)
float plateau(vec3 p,vec3 d,float mou){ if(p.y>uBh-.012||d.y<.01) return 1.; float t=(uBh-.013-p.y)/d.y; vec2 e=uBu.zw-abs(p.xz+d.xz*t-uBu.xy); float w=.006+t*mou; return 1.-smoothstep(-w,w,min(e.x,e.y)); }
float capot(vec3 p,vec3 d,float mou){ float f=dot(d,uMN); if(abs(f)<.02) return 1.; float t=dot(uMO-p,uMN)/f; if(t<.004) return 1.; vec3 q=p+d*t-uMO; vec2 e=uMW+.006-abs(vec2(dot(q,uMX),dot(q,uMY))); float w=.004+t*mou; return 1.-smoothstep(-w,w,min(e.x,e.y)); }
// l'écran du portable éclaire ce qu'il a devant lui
vec3 ecranL(vec3 p,vec3 n){ vec3 L=uMO-p; float d=dot(L,L), A=4.*uMW.x*uMW.y; L*=inversesqrt(d); return uMC*pow(max(dot(uMN,-L),0.),1.2)*max(dot(n,L)*.85+.15,0.)*A/(3.1416*d+A)*plateau(p,L,.12); }
vec3 ecranR(vec3 p,vec3 R,float ru){ float f=dot(R,uMN); if(f>-.01) return vec3(0.); float t=dot(uMO-p,uMN)/f; if(t<=0.) return vec3(0.); vec3 q=p+R*t-uMO; vec2 d=abs(vec2(dot(q,uMX),dot(q,uMY)))-uMW; float w=.006+t*ru; return uMC*(1.-smoothstep(-w,w,max(d.x,d.y)))*min(1.,.12/(w+.05)); }
// la lumière de la salle sur le poste : l'étoile devant lui, les films, et ce que les murs renvoient dans son dos
vec3 salle(vec3 p,vec3 n,vec3 q,float ao){ vec3 s=vec3(0.); for(int i=0;i<NS;i++){ if(uC[i].x+uC[i].y+uC[i].z<.002) continue; vec3 L=uS[i]-p; float d=dot(L,L), A=4.*uW[i].x*uW[i].y; L*=inversesqrt(d); s+=uC[i]*max(dot(uN[i],-L),0.)*max(dot(n,L)*.9+.1,0.)*A/(3.1416*d+A); }
  for(int i=0;i<3;i++){ vec3 L=uEO+uEX*(float(i)-1.)*3.8*uEe-p; float d=dot(L,L), A=(i==1?6.:2.)*uEe*uEe; L*=inversesqrt(d); vec3 l=locd(L); s+=uCS*1.5*max(dot(uEN,-L),0.)*max(dot(n,L)*.94+.06,0.)*A/(3.1416*d+A)*plateau(q,l,.35)*capot(q,l,.30); }
  vec3 m=uCS*uFond*(.20+.42*max(n.y,0.)+1.45*pow(max(dot(n,normalize(vec3(-.62,.50,.60))),0.),1.5)+.30*max(dot(n,normalize(vec3(.8,.2,.55))),0.)); return (s*1.9+m)*ao; }
`;
// le mobilier et le portable : couleur, rugosité et métal sont portés par les sommets
export const objet = (n, o) => commun(n, o) + poste + /* glsl */`
uniform sampler2D tMontage; uniform float uClavier; uniform vec4 uCap[4]; uniform vec4 uCap2[4];
float corps(vec3 p,vec3 n){ float a=1.; for(int i=0;i<4;i++){ vec3 A=uCap[i].xyz, B=uCap2[i].xyz-A; float r=uCap[i].w; if(r<=0.) continue; vec3 d=A+B*clamp(dot(p-A,B)/dot(B,B),0.,1.)-p; float l=max(length(d),r*.7); a*=1.-clamp(dot(n,d)/l*.6+.4,0.,1.)*r*r/(l*l)*.95; } return max(a,.04); }
void main(){ vec3 n=normalize(vG), v=cameraPosition-vP; float loin=length(v); v/=loin; vec3 q=vQ, nl=normalize(vNl); vec3 al=vBo.rgb; float ru=vBo.a, me=vL.x, mo=vL.y; vec3 em=vec3(0.);
  float us=texture2D(tTaches,q.xz*.9+q.yy*.7).a, gr=texture2D(tMur,q.xz*2.2+q.yx*1.7).r;
  if(mo>.5&&mo<1.5){ vec2 u=vec2(vUv.x*1640./2048.,1.-(1340.+(1.-vUv.y)*681.)/2048.); vec4 k=texture2D(tMontage,u); al=mix(vec3(.004),vec3(.020),k.r); em=vec3(.92,.96,1.)*k.g*uClavier; ru=mix(.7,.42,k.r); }
  else if(mo>1.5&&mo<2.5){ vec2 e=min(vUv,1.-vUv)*vec2(.156,.098); float b=min(e.x,e.y); al*=1.-.55*(1.-smoothstep(.0004,.0010+fwidth(b),b)); }
  else if(mo>2.5){ vec2 g=vUv*vec2(.022,.116)/.0019, f=fract(g)-.5; float px=fwidth(g.x)+.02; al*=1.-.75*(1.-smoothstep(.26,.26+px,length(f)))*min(1.,.5/px); }
  else if(me<.6&&nl.y>.9&&q.y>.6){ ru=clamp(ru*(.72+.56*us),.12,.9); al*=.85+.3*gr; }
  float ao=corps(q,nl); ao*=mix(.35,1.,smoothstep(-.02,.20,q.y)); if(nl.y<-.5) ao*=.4;
  vec3 di=salle(vP,n,q,ao)+uCS*rayB(vP)*max(dot(n,-uDB),0.)*uSoleil*.8+ecranL(q,nl)*mix(1.,ao,.6), R=reflect(-v,n), rl=locd(R); vec3 F0=mix(vec3(.040),al,me); float fr=pow(1.-clamp(dot(n,v),0.,1.),5.); vec3 F=F0+(max(vec3(1.-ru),F0)-F0)*fr;
  vec3 s=refletE(vP,R,ru*ru*.85)*plateau(q+nl*.003,rl,.1)*capot(q+nl*.003,rl,ru*ru*.5)+ecranR(q,rl,ru*ru*1.1)+uCS*uFond*(.30+.9*max(R.y,0.))*ao; for(int i=0;i<NS;i++){ float f=dot(R,uN[i]); if(f>-.02||uC[i].x+uC[i].y+uC[i].z<.002) continue; float t=dot(uS[i]-vP,uN[i])/f; if(t<=0.) continue; vec3 h=vP+R*t-uS[i]; vec2 d=max(vec2(abs(dot(h,uU[i])),abs(h.y))-uW[i],0.); float w=.12+t*ru; s+=uC[i]*exp(-dot(d,d)/(w*w))*min(1.,6./(w*w*3.+1.)); }
  vec3 c=al*(1.-me)*(di+lampe(vP,n)*ao)+al*me*(di*.42+lampe(vP,n)*.5)+s*F*mix(.35,1.,ao)+em; gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
// le tissu : sweat épais, jean, peau. Le logo est imprimé dans le dos et suit les plis
export const tissu = (n, o) => commun(n, o) + poste + /* glsl */`
uniform sampler2D tPeau,tLogo; uniform vec4 uLogo; uniform float uEncre;
void main(){ vec3 g=normalize(vG+1e-6), v=cameraPosition-vP; float loin=length(v); v/=loin; if(!gl_FrontFacing) g=-g; vec4 t=texture2D(tPeau,vUv); vec3 px=dFdx(vP),py=dFdy(vP); vec2 ux=dFdx(vUv),uy=dFdy(vUv); float de=ux.x*uy.y-uy.x*ux.y; vec3 T=normalize((px*uy.y-py*ux.y)*sign(de)+1e-6), B=normalize((py*ux.x-px*uy.x)*sign(de)+1e-6); vec2 m=(t.ba-.5)*2.; vec3 nl=normalize(vNl+1e-6), n=normalize(T*m.x+B*m.y+g*sqrt(max(1.-dot(m,m),.05)));
  float peau=vL.x, creux=vL.y; vec3 q=vQ; 
  // la maille, visible de près seulement
  float pr=exp(-loin*.55); vec2 mq=abs(nl.z)>.6?q.xy:abs(nl.x)>.6?q.zy:q.xz; float mai=(texture2D(tMur,mq*7.).r-.6)*pr*(1.-peau);
  vec3 al=vec3(1.,.99,.985)*(t.r*t.r*1.5+.004)*(1.+2.8*mai); float ru=t.g; al*=mix(.50,1.,smoothstep(.07,.15,q.y)); al=mix(al,vec3(1.05,.72,.58)*t.r*t.r*1.02,peau);
  // le logo : une encre blanche mate, un peu fendue dans les plis
  float enc=0.; { vec2 u=(q.xy-uLogo.xy)/uLogo.zw+.5; float dos=smoothstep(.10,.45,nl.z)*step(0.,q.z+.2); if(dos>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ enc=texture2D(tLogo,u).r*dos*uEncre; float us=texture2D(tTaches,q.xy*2.3).a; enc*=.86+.14*smoothstep(.2,.5,us)+.5*mai; } }
  al=mix(al,vec3(.74,.73,.71),enc); ru=mix(ru,.62,enc);
  float ao=creux*mix(.30,1.,smoothstep(-.02,.30,q.y)); vec3 di=salle(vP,n,q,ao)+uCS*rayB(vP)*max(dot(n,-uDB),0.)*uSoleil*.8+ecranL(q,normalize(locd(n)))*mix(1.,creux,.5); 
  // le duvet du coton prend la lumière sur les bords
  float nv=clamp(dot(n,v),0.,1.), ra=pow(1.-nv,2.6); vec3 Ls=normalize(uEO-vP), Hs=normalize(Ls+v); vec3 st=uCS*max(dot(uEN,-Ls),0.)*.62; vec3 ll=locd(Ls); st*=plateau(q,ll,.3)*capot(q,ll,.3);
  vec3 c=al*(di+lampe(vP,n)*ao); c+=st*ra*max(dot(n,Ls)*.7+.3,0.)*mix(.34,.22,peau)*mix(creux,1.,.35)*(1.-.5*enc)*mix(.16,1.,smoothstep(.07,.17,q.y)); float sp=pow(clamp(dot(n,Hs),0.,1.),mix(60.,9.,clamp(ru,0.,1.))); c+=st*sp*mix(.010,.05,1.-ru)*creux*mix(.35,1.,smoothstep(.07,.17,q.y)); c+=ecranR(q,reflect(-normalize(locd(v)),normalize(locd(n))),ru*1.3)*.03*creux; if(!(c.r+c.g+c.b<1e3)) c=vec3(0.);
  gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
// l'écran : la table de montage, le clip dans sa fenêtre, la tête de lecture qui avance
export const moniteur = (n, o) => commun(n, o) + poste + /* glsl */`
uniform sampler2D tMontage,tFilm; uniform vec4 uCadre; uniform float uAllu,uTete;
void main(){ vec2 p=vec2(vUv.x*2048.,(1.-vUv.y)*1324.); vec3 c=lin(texture2D(tMontage,vec2(p.x/2048.,1.-p.y/2048.)).rgb)*.95; vec2 f=(p-vec2(588.,58.))/vec2(1044.,682.); float w=fwidth(p.x);
  if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.) c=lin(texture2D(tFilm,uCadre.xy+vec2(f.x,1.-f.y)*uCadre.zw).rgb)*1.25;
  float x=179.+uTete*1838., d=abs(p.x-x); if(p.y>784.&&p.y<1246.){ float l=1.-smoothstep(1.4,1.4+w,d); c=mix(c,vec3(.95,.22,.16),l*min(1.,3./w)); if(p.y<806.&&d<11.-max(p.y-795.,0.)) c=vec3(.95,.22,.16); }
  vec3 v=normalize(cameraPosition-vP); float k=.55+.45*max(dot(v,normalize(vG)),0.); vec2 e=min(vUv,1.-vUv)*vec2(1.547,1.); float b=smoothstep(.0,.006,min(e.x,e.y)); c*=uAllu*k*b;
  gl_FragColor=vec4(sort(air(c,vP)),HAUT); }`;
