# béton banché et bitume mouillé, fabriqués par calcul (aucune image extérieure), raccordables
import numpy as np, cv2
def noise(N,b,lo,hi,seed,ax=1,ay=1):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(N)*N; fx,fy=np.meshgrid(f*ax,f*ay); k=np.sqrt(fx*fx+fy*fy); k[0,0]=1
    a=k**(-b); a[(k<lo)|(k>hi)]=0; im=np.fft.ifft2(a*np.fft.fft2(r.standard_normal((N,N)))).real; im-=im.mean(); return (im/im.std()).astype(np.float32)
def normal(h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,1,0)-np.roll(h,-1,0))*s; l=np.sqrt(gx*gx+gy*gy+1)
    return np.dstack([1/l,-gy/l,-gx/l])*.5+.5     # BGR = z,y,x (y vers le haut)
def save(n,im,q): cv2.imwrite('pub/t/'+n,(np.clip(im,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
N=2048; m=N/4.8   # 4,8 m : panneaux de coffrage 2,4 x 1,2 m
big=noise(N,1.7,1,30,1); mid=noise(N,1.25,14,400,2); fin=noise(N,.35,200,1024,3); drip=noise(N,1.1,4,700,4,ax=1,ay=14); cloud=noise(N,1.5,3,60,9)
bul=noise(N,.25,70,300,5); holes=np.clip((bul-2.9)*2.4,0,1); holes=cv2.GaussianBlur(holes,(0,0),1.1)
h=.30*mid+.10*fin+.25*cloud-3.2*holes; col=.50+.050*big+.035*mid+.018*fin+.030*drip+.03*cloud-.20*holes
rng=np.random.default_rng(12); pw,ph=N//2,N//4; yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
for r in range(4):
    for c in range(2):
        s=(slice(r*ph,(r+1)*ph),slice(c*pw,(c+1)*pw)); col[s]+=rng.normal(0,.028); 
        lx,ly=xx[s]-c*pw,yy[s]-r*ph; sx,sy=rng.normal(0,.9,2); h[s]+=(lx/pw-.5)*sx+(ly/ph-.5)*sy     # panneaux pas parfaitement alignés
        for u in (.125,.5,.875):
            for v in (.25,.75):
                d=np.hypot(lx-u*pw,ly-v*ph)/m; e=np.clip((.026-d)/.004,0,1); h[s]-=9*e; col[s]-=.30*e; ring=np.exp(-((d-.034)/.006)**2); h[s]+=.8*ring; col[s]-=.05*np.exp(-(d/.09)**2)
                st=np.exp(-((lx-u*pw)/m/.018)**2)*np.clip((ly-v*ph)/m/.35,0,1)*np.exp(-np.clip((ly-v*ph)/m,0,9)/.28); col[s]-=.07*st*(ly>v*ph)
for y in range(0,N,ph): d=np.minimum(np.abs(yy-y),np.abs(yy-y-N)); e=np.exp(-(d/2.2)**2); h-=5.5*e; col-=.20*e; col-=.03*np.exp(-(d/16)**2)
for x in range(0,N,pw): d=np.minimum(np.abs(xx-x),np.abs(xx-x-N)); e=np.exp(-(d/2.2)**2); h-=5.5*e; col-=.20*e; col-=.03*np.exp(-(d/16)**2)
c=np.dstack([col*.985,col*.995,col]); save('beton.webp',c,82); save('beton-n.webp',normal(h,.42),86)
M=1024
g=noise(M,.1,130,512,8); g2=noise(M,.9,20,300,10); ha=.55*np.maximum(g,-.6)+.35*g2; save('bitume-n.webp',normal(ha,.5),84)
fl=noise(M,2.4,1,40,11)+.035*noise(M,1.6,16,300,13); fl=np.argsort(np.argsort(fl.ravel())).reshape(M,M)/(M*M); us=noise(M,.75,6,512,14); us=np.argsort(np.argsort(us.ravel())).reshape(M,M)/(M*M)
gr=.5+.16*g+.10*g2
save('sol.webp',np.dstack([gr,us,fl]),88)      # R flaques, V usure, B grain
s=cv2.imread('pub/t/etoile.png',0)
