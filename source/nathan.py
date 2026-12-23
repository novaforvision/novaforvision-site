# Le personnage au bureau : du modèle généré (Higgsfield, tâche aea6447e-8214-47e0-b1d9-fb502cc05908, .glb à télécharger dans ./glb/moi.glb) à lieu/nathan.json et lieu/t/nathan.webp
# pip install trimesh embreex xatlas fast-simplification rtree scipy opencv-python. python3 nathan.py 14000
import trimesh,numpy as np,cv2,fast_simplification,xatlas,struct,json,base64,io,sys,os
from scipy.spatial import cKDTree
rng=np.random.default_rng(3); NT=int(sys.argv[1]) if len(sys.argv)>1 else 32000; M=768
s=trimesh.load('glb/moi.glb',process=False); g=list(s.geometry.values())[0]; V=np.array(g.vertices); F=np.array(g.faces); UV=np.array(g.visual.uv); K=.709; mat=g.visual.material
base=np.asarray(mat.baseColorTexture.convert('RGB')).astype(np.float32)/255; mr=np.asarray(mat.metallicRoughnessTexture.convert('RGB')).astype(np.float32)/255; ntx=np.asarray(mat.normalTexture.convert('RGB')).astype(np.float32)/127.5-1
C=V[F].mean(1); x,y,z=C.T; ote=((y<-.302)&(np.abs(x)<.225)&(z<.045))|((y<-.36)&(y>-.9)&(np.abs(x)<.27)&(z<.055))|((y<-.5)&(z<.012)&(np.abs(x)<.23)); F=F[~ote]
# on garde le plus gros morceau
w=trimesh.Trimesh(V,F,process=False); key=np.unique(np.round(V,6),axis=0,return_inverse=True)[1].ravel(); Fk=key[F]; 
import scipy.sparse as sp; n=key.max()+1; e=np.concatenate([Fk[:,[0,1]],Fk[:,[1,2]]]); lab=sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False)[1]; lf=lab[Fk[:,0]]; b=np.bincount(lf); print('morceaux gardés',np.sort(b)[::-1][:6]); F=F[lf==b.argmax()]
# mise à l'échelle, demi-tour, silhouette un peu plus fine
P=V.copy(); yy=(P[:,1]+.94457)*K; X=-P[:,0]*K; Z=-P[:,2]*K-.10; t=np.clip((yy-.42)/.12,0,1); t=t*t*(3-2*t); u=np.clip((yy-1.06)/.10,0,1); fin=1-(.075*t*(1-.55*u)+.03*(1-t)); X=X*fin; cz=.06; Z=np.where(yy>.42,cz+(Z-cz)*np.where(Z>-.12,1-.05*t*(1-u),1),Z); P=np.stack([X,yy,Z],1)
hi=trimesh.Trimesh(P,F,process=False); 
# normales lisses du modèle fin, soudées
uq,inv=np.unique(np.round(P,6),axis=0,return_inverse=True); inv=inv.ravel(); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); NN=np.zeros((len(uq),3)); [np.add.at(NN,inv[F[:,i]],fn) for i in range(3)]; NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-12; nhi=NN[inv]
Fw=inv[F]; ok=(Fw[:,0]!=Fw[:,1])&(Fw[:,1]!=Fw[:,2])&(Fw[:,0]!=Fw[:,2]); used=np.unique(Fw[ok]); mp=-np.ones(len(uq),int); mp[used]=np.arange(len(used)); Vw=uq[used]; Fw=mp[Fw[ok]]
lv,lf_=fast_simplification.simplify(Vw.astype(np.float32),Fw.astype(np.int32),target_count=NT,agg=3); print('allégé',lv.shape,lf_.shape)
at=xatlas.Atlas(); at.add_mesh(lv.astype(np.float32),lf_.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_cost=6.; co.normal_deviation_weight=1.2; po=xatlas.PackOptions(); po.resolution=M; po.padding=4; po.bilinear=True; at.generate(co,po); vm,ix,uv=at[0]; ix=ix.astype(int); print('sommets',len(vm),'atlas',at.width,at.height,'îlots',at.chart_count,'rempli',round(at.utilization,2))
pv=lv[vm]; wn=np.zeros_like(lv,dtype=np.float64); ff=np.cross(lv[lf_[:,1]]-lv[lf_[:,0]],lv[lf_[:,2]]-lv[lf_[:,0]]); [np.add.at(wn,lf_[:,i],ff) for i in range(3)]; wn/=np.linalg.norm(wn,axis=1,keepdims=True)+1e-12; wn=np.nan_to_num(wn); z_=np.linalg.norm(wn,axis=1)<.5; print('normales vides',z_.sum()); wn[z_]=[0,0,1]; nv=wn[vm]
# cuisson : chaque point de la carte va chercher le modèle fin
tid=-np.ones((M,M),int); bc=np.zeros((M,M,3)); q=uv*M
for i,f in enumerate(ix):
    a,b_,c=q[f]; x0,y0=np.floor(q[f].min(0)-1).astype(int); x1,y1=np.ceil(q[f].max(0)+1).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,M),min(y1,M); gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); d=(b_[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b_[1]-a[1])
    if abs(d)<1e-9: continue
    l1=((gx-a[0])*(c[1]-a[1])-(c[0]-a[0])*(gy-a[1]))/d; l2=((b_[0]-a[0])*(gy-a[1])-(gx-a[0])*(b_[1]-a[1]))/d; l0=1-l1-l2; tol=.02 ; m=(l0>=-tol)&(l1>=-tol)&(l2>=-tol); r,cc=np.nonzero(m); tid[r+y0,cc+x0]=i; bc[r+y0,cc+x0]=np.stack([l0[m],l1[m],l2[m]],1)
r,c_=np.nonzero(tid>=0); T=ix[tid[r,c_]]; B=bc[r,c_]; p=(pv[T]*B[...,None]).sum(1); no=(nv[T]*B[...,None]).sum(1); no/=np.linalg.norm(no,axis=1,keepdims=True)
from trimesh.ray.ray_pyembree import RayMeshIntersector; R=RayMeshIntersector(hi); d0=.02; best=np.full(len(p),1e9); tri=-np.ones(len(p),int); hp=np.zeros_like(p)
for sg in(1,-1):
    loc,ir,it=R.intersects_location(p+no*d0*(sg>0)*1. if sg>0 else p,-no,multiple_hits=False); dd=np.linalg.norm(loc-p[ir],axis=1); k=dd<best[ir]; best[ir[k]]=dd[k]; tri[ir[k]]=it[k]; hp[ir[k]]=loc[k]
bad=(tri<0)|(best>.025); print('points sans correspondance',bad.mean().round(4)); 
if bad.any(): cp,_,ti=trimesh.proximity.closest_point(hi,p[bad]); tri[bad]=ti; hp[bad]=cp
ft=F[tri]; bb=trimesh.triangles.points_to_barycentric(P[ft],hp); bb=np.clip(np.nan_to_num(bb,nan=.333),0,1); bb/=bb.sum(1,keepdims=True); nh=(nhi[ft]*bb[...,None]).sum(1); nh/=np.linalg.norm(nh,axis=1,keepdims=True)+1e-12; hu=(UV[ft]*bb[...,None]).sum(1)
def pre(im,u): 
    h,w_=im.shape[:2]; return cv2.remap(im,(u[:,0]*w_-.5).astype(np.float32).reshape(-1,1),((1-u[:,1])*h-.5).astype(np.float32).reshape(-1,1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(len(u),-1)
def morc(im,u): return np.concatenate([pre(im,u[i:i+30000]) for i in range(0,len(u),30000)])
col=morc(base,hu); ro=morc(mr,hu)[:,1]
# repère de la face, comme le calcule la carte graphique
tr=ix[tid[r,c_]]; e1,e2=pv[tr[:,1]]-pv[tr[:,0]],pv[tr[:,2]]-pv[tr[:,0]]; vv=uv.copy(); vv[:,1]=1-vv[:,1]; d1,d2=vv[tr[:,1]]-vv[tr[:,0]],vv[tr[:,2]]-vv[tr[:,0]]; det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; det=np.where(np.abs(det)<1e-14,1e-14,det); Tn=(e1*d2[:,1:2]-e2*d1[:,1:2])/det[:,None]; Bn=(e2*d1[:,0:1]-e1*d2[:,0:1])/det[:,None]; Tn/=np.linalg.norm(Tn,axis=1,keepdims=True)+1e-12; Bn/=np.linalg.norm(Bn,axis=1,keepdims=True)+1e-12
A=np.stack([Tn,Bn,no],2); mm=np.linalg.solve(A+np.eye(3)*1e-6,nh[...,None])[...,0]; mm[mm[:,2]<.1,2]=.1; mm/=np.linalg.norm(mm,axis=1,keepdims=True)
lum=col@np.array([.35,.5,.15]); sat=(col.max(1)-col.min(1)); print('ton moyen',lum.mean().round(3))
G=np.zeros((4,M,M),np.float32); G[2:]=.5
G[0][r,c_]=lum; G[1][r,c_]=ro; G[2][r,c_]=mm[:,0]*.5+.5; G[3][r,c_]=mm[:,1]*.5+.5
hav=(tid>=0); 
for _ in range(10):
    k=np.ones((3,3)); n_=cv2.filter2D(hav.astype(np.float32),-1,k); 
    for j in range(4): f_=cv2.filter2D(G[j]*hav,-1,k); G[j]=np.where(hav,G[j],np.where(n_>0,f_/np.maximum(n_,1),G[j]))
    hav=hav|(n_>0)
# peau : les mains
kd=cKDTree(hp); _,j=kd.query(pv); peau=np.clip((sat[j]-.10)/.10,0,1)*(pv[:,2]<-.20)*(pv[:,1]>.65)
# ombre propre : le corps, le plateau, l'assise
H=.727; bo=[trimesh.creation.box((1.62,.026,.76),trimesh.transformations.translation_matrix((0,H-.013,-.515))),trimesh.creation.cylinder(.188,.07,transform=trimesh.transformations.translation_matrix((0,.417,.042))@trimesh.transformations.rotation_matrix(np.pi/2,(1,0,0))),trimesh.creation.box((3,.02,3),trimesh.transformations.translation_matrix((0,-.011,0)))]
sc=trimesh.util.concatenate([trimesh.Trimesh(P,F,process=False)]+bo); RS=RayMeshIntersector(sc); NR=160; vis=np.zeros(len(lv)); u1,u2=rng.random((2,NR)); rr=np.sqrt(u1); ph=2*np.pi*u2; dl=np.stack([rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-u1)],1); a=np.where(np.abs(wn[:,1:2])<.9,[[0,1,0]],[[1,0,0]]); tx=np.cross(a,wn); tx/=np.linalg.norm(tx,axis=1,keepdims=True); by=np.cross(wn,tx)
for d in dl:
    di=tx*d[0]+by*d[1]+wn*d[2]; o=lv+wn*.006; h=RS.intersects_any(o,di); vis+=1-h
vis/=NR; av=np.clip(vis[vm]*1.25,0,1)**.62; print('ombre propre',np.percentile(vis,[5,50,95]).round(2))
I=ix.astype('<u2').ravel(); k=len(pv); assert k<65536; f=io.BytesIO(); f.write(struct.pack('2I',k,len(I))); f.write(np.round(pv/1.5*32767).astype('<i2').tobytes()); uu=uv.copy(); uu[:,1]=1-uu[:,1]; f.write(np.round(np.clip(uu,0,1)*65535).astype('<u2').tobytes()); f.write(I.tobytes()); f.write(np.c_[np.round(nv*127),np.round(peau*127)].astype(np.int8).tobytes()); f.write(np.round(av*255).astype(np.uint8).tobytes())
O='../lieu/'; json.dump(dict(b=base64.b64encode(f.getvalue()).decode()),open(O+'nathan.json','w')); im=np.zeros((M*2,M*2),np.uint8); q8=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8); im[:M,:M]=q8(G[0]); im[:M,M:]=q8(G[1]); im[M:,:M]=q8(G[2]); im[M:,M:]=q8(G[3]); cv2.imwrite(O+'t/nathan.webp',im,[cv2.IMWRITE_WEBP_QUALITY,86]); pass
dos=pv[(nv[:,2]>.5)&(np.abs(pv[:,0])<.12)]; print('dos : y',dos[:,1].min().round(2),dos[:,1].max().round(2)); 
for h_ in(.55,.65,.75,.85,.9,.95,1.0,1.05,1.1,1.2,1.3): 
    b_=pv[np.abs(pv[:,1]-h_)<.012]; print(h_,'x',b_[:,0].min().round(3),b_[:,0].max().round(3),'z',b_[:,2].min().round(3),b_[:,2].max().round(3))
ma=pv[peau>.5]; print('mains',ma.min(0).round(3),ma.max(0).round(3)); print('Ko',os.path.getsize(O+'nathan.json')//1024,os.path.getsize(O+'t/nathan.webp')//1024,'bornes',pv.min(0).round(3),pv.max(0).round(3))
