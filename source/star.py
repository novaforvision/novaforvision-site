# L'étoile du logo : contour fin (lissé) et carte de distance en haute définition.
import re,json,numpy as np,cv2,sys
from shapely.geometry import Polygon
from shapely.ops import unary_union
SVG,OUT=sys.argv[1:3]
s=open(SVG).read(); polys=[]
for m in re.finditer(r'<path id="[^"]*" transform="matrix\(1 0 0 1 ([-\d.]+) ([-\d.]+)\)"[^>]*? d="([^"]+)"',s):
    tx,ty=float(m[1]),float(m[2]); tk=re.findall(r'[MLCZz]|-?[\d.]+(?:e-?\d+)?',m[3]); i=0; cur=None; pts=[]; rings=[]; c=None
    while i<len(tk):
        if tk[i] in 'MLCZz': c=tk[i]; i+=1
        if c in 'Zz':
            if pts: rings.append(pts); pts=[]
            continue
        if c in 'ML':
            p=np.array([float(tk[i]),float(tk[i+1])]); i+=2
            if c=='M' and pts: rings.append(pts); pts=[]
            pts.append(p); cur=p; c='L' if c=='M' else c
        else:
            v=np.array(list(map(float,tk[i:i+6]))).reshape(3,2); i+=6
            for t in np.linspace(0,1,33)[1:]: pts.append((1-t)**3*cur+3*(1-t)**2*t*v[0]+3*(1-t)*t*t*v[1]+t**3*v[2])
            cur=v[2]
    if pts: rings.append(pts)
    for r in rings: polys.append(Polygon([(x+tx-595.1648,y+ty) for x,y in r]).buffer(0))
u=unary_union(polys).buffer(2.2,32).buffer(-1.2,32); g=list(u.geoms) if hasattr(u,'geoms') else [u]; g=max(g,key=lambda a:a.area)
x0,y0,x1,y1=g.bounds; k=14.0/(x1-x0); cx,cy=(x0+x1)/2,(y0+y1)/2
q=np.array(g.exterior.coords)[:-1]; q=(q-[cx,cy])*k
# rééchantillonne régulièrement, puis lisse le tracé sans toucher aux quatre pointes
d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[q,q[:1]],axis=0).T))]; N=4000; t=np.linspace(0,d[-1],N,endpoint=False); Q=np.c_[np.interp(t,d,np.r_[q[:,0],q[0,0]]),np.interp(t,d,np.r_[q[:,1],q[0,1]])]
r=np.hypot(Q[:,0]-0,Q[:,1]-0); tips=[i for i in range(N) if r[i]==max(r[(i+j)%N] for j in range(-260,261))]; print('pointes',[tuple(np.round(Q[i],2)) for i in tips])
w=np.ones(N); 
for i in tips: a=np.abs((np.arange(N)-i+N//2)%N-N//2); w=np.minimum(w,np.clip(a/70,0,1))
S=Q.copy(); sg=26; ke=np.exp(-.5*(np.arange(-80,81)/sg)**2); ke/=ke.sum()
for c in(0,1): S[:,c]=np.convolve(np.r_[Q[-80:,c],Q[:,c],Q[:80,c]],ke,'valid')
Q=Q*(1-w[:,None])+S*w[:,None]; g=Polygon(Q).buffer(0); P=[[round(x,4),round(y,4)] for x,y in g.simplify(.0022).exterior.coords][:-1]; print(len(P),'points')
json.dump(P,open(OUT+'/star.json','w'),separators=(',',':'))
# distance signée : deux précisions (proche ±0,5 m, loin ±6 m), 18 x 9 m
SX,SY=2048,1024; M=8; im=np.zeros((SY*4,SX*4),np.uint8); pp=np.array([[(x/18+.5)*SX*4,(.5-y/9)*SY*4] for x,y in P]); cv2.fillPoly(im,[np.round(pp*256).astype(np.int32)],255,cv2.LINE_8,8)
yy,xx=np.mgrid[0:SY,0:SX]; dd=cv2.distanceTransform(im,cv2.DIST_L2,5)-cv2.distanceTransform(255-im,cv2.DIST_L2,5); dd=cv2.resize(dd,(SX,SY),interpolation=cv2.INTER_AREA)*(18/(SX*4))
# près du bord : distance exacte au segment, pour un contour sans marche
X=(xx+.5)/SX*18-9; Y=4.5-(yy+.5)/SY*9; near=np.abs(dd)<.12; A=np.array(P); B=np.roll(A,-1,0); px,py=X[near],Y[near]; best=np.full(px.shape,9.)
for a,b in zip(A,B):
    e=b-a; h=np.clip(((px-a[0])*e[0]+(py-a[1])*e[1])/(e@e+1e-12),0,1); best=np.minimum(best,np.hypot(px-a[0]-e[0]*h,py-a[1]-e[1]*h))
sg=np.sign(dd[near]); dd[near]=best*sg
f=np.clip(dd+.5,0,1); c=np.clip(dd/12+.5,0,1)
F=np.round(f*65535).astype(np.uint32); out=np.dstack([np.zeros_like(F),np.round(c*255).astype(np.uint32),np.round(f*255).astype(np.uint32)]).astype(np.uint8)
cv2.imwrite(OUT+'/etoile.png',out); np.where(dd>0,255,0).astype(np.uint8); cv2.imwrite(OUT+'/etoile-vue.png',im[::2,::2])
(cv2.resize((np.clip(dd/(18/1024)+.5,0,1)*255).astype(np.uint8),(1024,512),interpolation=cv2.INTER_AREA)).tofile(OUT+'/etoile.raw')
