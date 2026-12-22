# Prépare les matières scannées (Poly Haven, CC0) : quatre plans gris par matière (ton, rugosité, relief x, relief y) rangés 2 x 2.
import cv2,numpy as np,os,sys
H=sys.argv[1]; O='site/lieu/t/' if os.path.isdir('site') else '../lieu/t/'
def lit(n,k,N,g=1):
    a=cv2.imread(f'{H}/{n}-{k}.jpg',cv2.IMREAD_COLOR); return cv2.resize(a,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def centre(a,m,s,lo=.02,hi=.98): a=(a-a.mean())/(a.std()+1e-6)*s+m; return np.clip(a,lo,hi)
def range4(nom,p,q):
    if len(p[0])>600: # version légère pour les téléphones
        pp=[cv2.resize(np.float32(a),(768,768),interpolation=cv2.INTER_AREA) for a in p]; range_(nom+'-p',pp,q-4)
    range_(nom,p,q)
def range_(nom,p,q):
    N=p[0].shape[0]; im=np.zeros((N*2,N*2),np.float32); im[:N,:N],im[:N,N:],im[N:,:N],im[N:,N:]=p; rng=np.random.default_rng(3); im=np.clip(np.floor(im*255+.5+(rng.random(im.shape)-.5)*.6),0,255).astype(np.uint8); cv2.imwrite(O+nom+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(nom,im.shape,os.path.getsize(O+nom+'.webp')//1024,'Ko')
def boucle(N,ec,g,e=1.): # bruit doux qui se répète
    z=np.random.default_rng(g).standard_normal((N,N)); fy=np.fft.fftfreq(N)*N; fx=np.fft.fftfreq(N)*N; r=np.hypot(fy[:,None]*e,fx[None]); F=np.fft.fft2(z)*np.exp(-(r/ec)**2)*(r>0); a=np.real(np.fft.ifft2(F)); return (a-a.mean())/a.std()
N=1536
# le mur : un panneau de coffrage de 1,8 m, avec ses bulles, ses coulures et ses bords
d=lit('concrete_wall_009','diff',N); g=d.mean(-1); r=lit('concrete_wall_009','rough',N).mean(-1); n=lit('concrete_wall_009','nor',N)
g=np.clip((g-g.mean())*1.30+.60,.02,.98); r=np.clip((r-r.mean())*.85+.56,.12,.98)
range4('mur',[g,r,n[...,2],n[...,1]],82)
# le sol : dalle de béton lissée, rayée par le passage
d=lit('concrete_floor_worn_001','diff',N); g=d.mean(-1); r=lit('concrete_floor_worn_001','rough',N).mean(-1); n=lit('concrete_floor_worn_001','nor',N); a=lit('clean_asphalt','nor',N); ag=lit('clean_asphalt','diff',N).mean(-1)
g=np.clip((g-g.mean())*2.2+(ag-ag.mean())*.9+.55,.02,.98); r=np.clip((r-r.mean())*1.6+.50,.05,.98); nx=(n[...,2]-.5)*1.5+(a[...,2]-.5)*.8+.5; ny=(n[...,1]-.5)*1.5+(a[...,1]-.5)*.8+.5
range4('dalle',[g,r,np.clip(nx,0,1),np.clip(ny,0,1)],78)
# les grandes variations : nuages, coulures verticales, eau, usure de la peinture
M=512; cl=boucle(M,4,1)*.6+boucle(M,14,2)*.4; co=boucle(M,60,3,.10)*.75+boucle(M,14,4,.35)*.4; ea=boucle(M,5,5)*.62+boucle(M,13,6)*.34+boucle(M,44,7)*.12; us=boucle(M,60,8)*.5+boucle(M,150,9)*.45+boucle(M,12,10)*.4
f=lambda a:np.clip(a/a.std()*.19+.5,0,1); range4('taches',[f(cl),f(co),f(ea),f(us)],88)
