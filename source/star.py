import re,json,numpy as np,cv2
from shapely.geometry import Polygon
from shapely.ops import unary_union
s=open('pub/nova-star.svg').read(); polys=[]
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
            for t in np.linspace(0,1,9)[1:]: pts.append((1-t)**3*cur+3*(1-t)**2*t*v[0]+3*(1-t)*t*t*v[1]+t**3*v[2])
            cur=v[2]
    if pts: rings.append(pts)
    for r in rings: polys.append(Polygon([(x+tx-595.1648,y+ty) for x,y in r]).buffer(0))
u=unary_union(polys).buffer(2.2).buffer(-1.2); g=list(u.geoms) if hasattr(u,'geoms') else [u]; g=max(g,key=lambda a:a.area)
x0,y0,x1,y1=g.bounds; print(g.bounds,len(polys),g.area, g.centroid)
W=14.0; k=W/(x1-x0); cx,cy=(x0+x1)/2,(y0+y1)/2
P=[[round((x-cx)*k,4),round((y-cy)*k,4)] for x,y in g.simplify(1.2).exterior.coords][:-1]
json.dump(P,open('src/star.json','w')); print(len(P),'pts',(y1-y0)*k,'m haut')
# distance signée (m), carte 12 m x 6 m, ±1,5 m
SX,SY=1024,512; S=4; im=np.zeros((SY*S,SX*S),np.uint8); q=np.array([[ (x/18+.5)*SX*S,(.5-y/9)*SY*S] for x,y in P],np.int32); cv2.fillPoly(im,[q],255)
d=cv2.distanceTransform(im,cv2.DIST_L2,5)-cv2.distanceTransform(255-im,cv2.DIST_L2,5); d=cv2.resize(d,(SX,SY),interpolation=cv2.INTER_AREA)*(18/(SX*S))
cv2.imwrite('pub/t/etoile.png',np.clip((d/4+.5)*255,0,255).astype(np.uint8)); cv2.imwrite('/tmp/ck/star.jpg',cv2.resize(im,(1024,512)))
