# lumière calculée -> images 8 bits : une image grise par source, empilées, racine cubique, léger bruit contre les paliers
import os
import numpy as np,cv2,json,sys
for id in sys.argv[1:]:
    g=json.load(open(f'plans/{id}.json')); W,H,N=g['W'],g['H'],g['N']; NC=N+3; a=np.fromfile(f'plans/{id}.raw',np.float32).reshape(H,W,NC); rng=np.random.default_rng(1); out=np.zeros((H,W,NC-1),np.float32)
    for c in g['charts']:
        s=(slice(c['ay'],c['ay']+c['h']),slice(c['ax'],c['ax']+c['w'])); p=a[s][...,:NC-1]; m=a[s][...,NC-1].copy(); B=lambda x:cv2.GaussianBlur(x,(0,0),.75,borderType=cv2.BORDER_REPLICATE)
        w=B(m)+1e-6; q=np.stack([B(np.ascontiguousarray(p[...,i])*m)/w for i in range(NC-1)],-1); bad=m<.5
        if bad.any() and not bad.all():
            for _ in range(14):
                k=np.ones((3,3)); n=cv2.filter2D((~bad).astype(np.float32),-1,k); qs=np.stack([cv2.filter2D(np.ascontiguousarray(q[...,i])*(~bad),-1,k) for i in range(NC-1)],-1); f=bad&(n>0); q[f]=qs[f]/n[f][:,None]; bad=bad&~f
        ay,ax,h,w_=c['ay'],c['ax'],c['h'],c['w']; out[ay-2:ay+h+2,ax-2:ax+w_+2]=np.pad(q,((2,2),(2,2),(0,0)),'edge')
    out=np.nan_to_num(out); ge=float(.62/max(np.percentile(out[...,N][out[...,N]>0],99.7),1e-5)); ge=min(max(ge,1.),60.); out[...,N]*=ge; g['ge']=round(ge,3); json.dump(g,open(f'plans/{id}.json','w'),separators=(',',':')); json.dump(g,open(('site/lieu' if os.path.isdir('site') else '../lieu')+f'/plan-{id}.json','w'),separators=(',',':')); e=np.cbrt(np.clip(out/.7,0,1)); e[...,N+1]=np.clip(out[...,N+1],0,1); im=np.concatenate([e[...,i] for i in range(NC-1)],0)*255; im=np.clip(np.floor(im+.5+(rng.random(im.shape)-.5)*.8),0,255).astype(np.uint8)
    cv2.imwrite(('site/lieu' if os.path.isdir('site') else '../lieu')+f'/lum-{id}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90]); print(id,'max par source',np.round(out.reshape(-1,NC-1).max(0),2),im.shape)
