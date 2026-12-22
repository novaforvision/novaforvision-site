// Calcul de la lumière d'une salle : ombres douces et rebonds, un canal par source. ./cuire salle rayons
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
#include <string.h>
#include <omp.h>
#define NB 256
#define NCY 64
#define A32 __attribute__((aligned(32)))
static float cx[NB]A32,cy[NB]A32,cz[NB]A32,hx[NB]A32,hy[NB]A32,hz[NB]A32,cr[NB]A32,sr[NB]A32,al[NB]; static int em[NB],nb,nbs,nc_,np_,NLt,hasE;
static float kx[NCY]A32,kz[NCY]A32,kr[NCY]A32,k0[NCY]A32,k1[NCY]A32,ka[NCY]; static int ncs;
static float pl[24][6]; static float E[17]; static uint8_t st[512*1024];
typedef struct{uint64_t s;}R; static inline float rnd(R*r){r->s^=r->s<<13;r->s^=r->s>>7;r->s^=r->s<<17;return (uint32_t)(r->s>>32)*2.3283064e-10f;}
typedef struct{float t;float n[3];int e;float alb;}Hit;
static inline float dot(const float*a,const float*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static int etoile(const float*q){ float d[3]={q[0]-E[0],q[1]-E[1],q[2]-E[2]}; float x=dot(d,E+3)/E[15],y=dot(d,E+6)/E[15]; int u=(int)((x/18+.5f)*1024),v=(int)((.5f-y/9)*512); return u>=0&&u<1024&&v>=0&&v<512&&st[v*1024+u]>127; }
static void hit(const float*o,const float*d,Hit*h){
  float t=1e9f; int f=-1; for(int i=0;i<np_;i++){float dn=dot(pl[i],d); if(dn>1e-7f){float q=(pl[i][3]-dot(pl[i],o))/dn; if(q<t){t=q;f=i;}}}
  float tn[NB]A32;
  #pragma omp simd aligned(cx,cy,cz,hx,hy,hz,cr,sr,tn:32)
  for(int i=0;i<nbs;i++){ float px=o[0]-cx[i],py=o[1]-cy[i],pz=o[2]-cz[i];
    float lx=cr[i]*px-sr[i]*pz,lz=sr[i]*px+cr[i]*pz,dx=cr[i]*d[0]-sr[i]*d[2],dz=sr[i]*d[0]+cr[i]*d[2],dy=d[1];
    float ix=1.f/(dx+(dx>=0?1e-9f:-1e-9f)),iy=1.f/(dy+(dy>=0?1e-9f:-1e-9f)),iz=1.f/(dz+(dz>=0?1e-9f:-1e-9f));
    float ax=(-hx[i]-lx)*ix,bx=(hx[i]-lx)*ix,ay=(-hy[i]-py)*iy,by=(hy[i]-py)*iy,az=(-hz[i]-lz)*iz,bz=(hz[i]-lz)*iz;
    float x0=ax<bx?ax:bx,x1=ax<bx?bx:ax,y0=ay<by?ay:by,y1=ay<by?by:ay,z0=az<bz?az:bz,z1=az<bz?bz:az;
    float a=x0>y0?x0:y0; a=a>z0?a:z0; float b=x1<y1?x1:y1; b=b<z1?b:z1; tn[i]=(a<b&&a>1e-4f)?a:1e9f; }
  int bi=-1; for(int i=0;i<nb;i++) if(tn[i]<t){t=tn[i];bi=i;}
  int ci=-1; if(nc_){ float tc[NCY]A32; float A=d[0]*d[0]+d[2]*d[2]+1e-12f;
    #pragma omp simd aligned(kx,kz,kr,k0,k1,tc:32)
    for(int i=0;i<ncs;i++){ float px=o[0]-kx[i],pz=o[2]-kz[i],B=px*d[0]+pz*d[2],Cc=px*px+pz*pz-kr[i]*kr[i],D=B*B-A*Cc; float s=(-B-sqrtf(D>0?D:0))/A,y=o[1]+d[1]*s; tc[i]=(D>0&&s>1e-3f&&y>k0[i]&&y<k1[i])?s:1e9f; }
    for(int i=0;i<nc_;i++) if(tc[i]<t){t=tc[i];ci=i;bi=-1;} }
  h->t=t;h->e=-1;
  if(ci>=0){ h->n[0]=(o[0]+d[0]*t-kx[ci])/kr[ci];h->n[1]=0;h->n[2]=(o[2]+d[2]*t-kz[ci])/kr[ci];h->alb=ka[ci]; }
  else if(bi<0){ if(f<0){h->alb=0;h->n[0]=h->n[1]=0;h->n[2]=1;return;} for(int i=0;i<3;i++)h->n[i]=-pl[f][i]; h->alb=pl[f][4];
    if(pl[f][5]>.5f){ float q[3]={o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t}; if(etoile(q))h->e=NLt; } }
  else { float p[3]={o[0]+d[0]*t-cx[bi],o[1]+d[1]*t-cy[bi],o[2]+d[2]*t-cz[bi]}; float lx=cr[bi]*p[0]-sr[bi]*p[2],lz=sr[bi]*p[0]+cr[bi]*p[2];
    float ex=fabsf(fabsf(lx)-hx[bi]),ey=fabsf(fabsf(p[1])-hy[bi]),ez=fabsf(fabsf(lz)-hz[bi]); float nx=0,ny=0,nz=0;
    if(ez<=ex&&ez<=ey)nz=lz>0?1:-1; else if(ex<=ey)nx=lx>0?1:-1; else ny=p[1]>0?1:-1;
    h->n[0]=cr[bi]*nx+sr[bi]*nz;h->n[1]=ny;h->n[2]=-sr[bi]*nx+cr[bi]*nz; h->alb=al[bi]; if(em[bi]>=0&&nz>0)h->e=em[bi]; }
}
static void cosd(const float*n,float a,float b,float*d){ float r=sqrtf(a),p=6.2831853f*b,x=r*cosf(p),y=r*sinf(p),z=sqrtf(1-a); float s=n[2]>=0?1:-1,q=-1/(s+n[2]),c=n[0]*n[1]*q;
  float t[3]={1+s*n[0]*n[0]*q,s*c,-s*n[0]},u[3]={c,s+n[1]*n[1]*q,-n[1]}; for(int i=0;i<3;i++)d[i]=x*t[i]+y*u[i]+z*n[i]; }
// lumière directe qui entre par l'étoile
static float soleil(const float*p,const float*n){ if(!hasE||E[16]<=0)return 0; float L[3]={-E[12],-E[13],-E[14]}; float c=dot(n,L); if(c<=0)return 0; float dn=dot(L,E+9); if(fabsf(dn)<1e-5f)return 0; float d[3]={E[0]-p[0],E[1]-p[1],E[2]-p[2]}; float t=dot(d,E+9)/dn; if(t<=0)return 0; float q[3]={p[0]+L[0]*t,p[1]+L[1]*t,p[2]+L[2]*t}; if(!etoile(q))return 0; Hit h; hit(p,L,&h); return h.t>t-.02f?c*E[16]:0; }
// lumière du ciel par l'étoile : on vise un point de l'étoile à chaque rebond, le résultat est lisse même dans une grande salle
static float (*pe)[2]; static int npe; static float aire;
static void prep(void){ pe=malloc(sizeof(float)*2*1024*512); for(int v=0;v<512;v++)for(int u=0;u<1024;u++) if(st[v*1024+u]>127){ pe[npe][0]=((u+.5f)/1024-.5f)*18*E[15]; pe[npe][1]=(.5f-(v+.5f)/512)*9*E[15]; npe++; } aire=npe*(18.f/1024)*(9.f/512)*E[15]*E[15]; }
static float ciel(const float*p,const float*n,R*r){ if(!hasE)return 0; int i=(int)(rnd(r)*npe); if(i>=npe)i=npe-1; float x=pe[i][0]+(rnd(r)-.5f)*.0176f,y=pe[i][1]+(rnd(r)-.5f)*.0176f,d[3]; for(int q=0;q<3;q++)d[q]=E[q]+E[3+q]*x+E[6+q]*y-p[q]; float l2=dot(d,d),l=sqrtf(l2); for(int q=0;q<3;q++)d[q]/=l; float a=dot(n,d),b=-dot(E+9,d); if(a<=0||b<=0)return 0; Hit h; hit(p,d,&h); return h.t>l-.03f?a*b*aire/(3.14159265f*l2+aire*.25f):0; }
int main(int c,char**v){ int SPP=atoi(v[2]); char nm[200]; sprintf(nm,"plans/%s.bin",v[1]); FILE*f=fopen(nm,"rb"); int hd[8]; fread(hd,4,8,f); int W=hd[0],H=hd[1],nch=hd[2]; nb=hd[3];nc_=hd[4];np_=hd[5];NLt=hd[6];hasE=hd[7]; fread(E,4,17,f); nbs=(nb+7)/8*8; ncs=(nc_+7)/8*8;
  for(int i=0;i<np_;i++)fread(pl[i],4,6,f);
  for(int i=0;i<NB;i++){cx[i]=0;cy[i]=-9999;cz[i]=0;hx[i]=hy[i]=hz[i]=.01f;cr[i]=1;sr[i]=0;em[i]=-1;}
  for(int i=0;i<nb;i++){float b[9];fread(b,4,9,f);cx[i]=b[0];cy[i]=b[1];cz[i]=b[2];hx[i]=b[3];hy[i]=b[4];hz[i]=b[5];cr[i]=cosf(b[6]);sr[i]=sinf(b[6]);al[i]=b[7];em[i]=(int)b[8];}
  for(int i=0;i<NCY;i++){kx[i]=kz[i]=1e5f;kr[i]=.01f;k0[i]=k1[i]=0;} for(int i=0;i<nc_;i++){float b[6];fread(b,4,6,f);kx[i]=b[0];kz[i]=b[1];kr[i]=b[2];k0[i]=b[3];k1[i]=b[4];ka[i]=b[5];}
  int(*ci)[4]=malloc(nch*16);float(*cf)[12]=malloc(nch*48); for(int i=0;i<nch;i++){fread(ci[i],4,4,f);fread(cf[i],4,12,f);} fclose(f);
  f=fopen("etoile.raw","rb");fread(st,1,sizeof st,f);fclose(f); prep();
  int NC=NLt+3; float*out=calloc((size_t)W*H*NC,4); int G=(int)sqrtf(SPP); if(NB<nb||NCY<nc_){puts("trop");return 1;}
  for(int k=0;k<nch;k++){ int w=ci[k][2],h=ci[k][3]; const float*o=cf[k],*u=o+3,*vv=o+6,*n=o+9;
   #pragma omp parallel for schedule(dynamic,2)
   for(int j=0;j<h;j++)for(int i=0;i<w;i++){ float a=(float)i/(w-1),b=(float)j/(h-1); a=a<.01f?.01f:a>.99f?.99f:a; b=b<.01f?.01f:b>.99f?.99f:b;
     float P[3]; for(int q=0;q<3;q++)P[q]=o[q]+u[q]*a+vv[q]*b+n[q]*.004f; float*O=out+((size_t)(ci[k][1]+j)*W+ci[k][0]+i)*NC; int in=0;
     for(int q=0;q<nb;q++){float px=P[0]-cx[q],py=P[1]-cy[q],pz=P[2]-cz[q],lx=cr[q]*px-sr[q]*pz,lz=sr[q]*px+cr[q]*pz; if(fabsf(lx)<hx[q]&&fabsf(py)<hy[q]&&fabsf(lz)<hz[q])in=1;}
     for(int q=0;q<nc_;q++){float px=P[0]-kx[q],pz=P[2]-kz[q]; if(px*px+pz*pz<kr[q]*kr[q]*.98f&&P[1]>k0[q]&&P[1]<k1[q])in=1;}
     if(in){O[NC-1]=0;continue;} O[NC-1]=1; R r={0x9E3779B97F4A7C15ull*(uint64_t)(k*7919+j*104729+i*31+1)}; for(int q=0;q<4;q++)rnd(&r); float acc[40]={0};
     for(int s=0;s<G*G;s++){ float p[3]={P[0],P[1],P[2]},nn[3]={n[0],n[1],n[2]},d[3],T=1; acc[NLt]+=ciel(p,nn,&r); cosd(nn,((s%G)+rnd(&r))/G,((s/G)+rnd(&r))/G,d);
       for(int bo=0;bo<5;bo++){ Hit hh; hit(p,d,&hh); if(bo==0)acc[NLt+1]+=1-expf(-hh.t/1.5f); if(hh.e>=0){if(hh.e<NLt)acc[hh.e]+=T;break;} T*=hh.alb; if(T<.004f)break; for(int q=0;q<3;q++)p[q]+=d[q]*hh.t+hh.n[q]*.003f; acc[NLt]+=T*(soleil(p,hh.n)+ciel(p,hh.n,&r)); cosd(hh.n,rnd(&r),rnd(&r),d); } }
     for(int q=0;q<NC-1;q++)O[q]=acc[q]/(G*G); } }
  sprintf(nm,"plans/%s.raw",v[1]); f=fopen(nm,"wb");fwrite(out,4,(size_t)W*H*NC,f);fclose(f); }
