# La voiture sous sa housse (Poly Haven « covered_car », CC0) : un seul fichier binaire et une image de matière.
import json,numpy as np,cv2,sys,os,struct
D=sys.argv[1]; O='site/lieu/' if os.path.isdir('site') else '../lieu/'; g=json.load(open(D+'/voiture.gltf')); B=open(D+'/covered_car.bin','rb').read()
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; t={5123:np.uint16,5125:np.uint32,5126:np.float32}[a['componentType']]; return np.frombuffer(B,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
P,N,U,I,F=[],[],[],[],[]; k=0
for nd in g['nodes']:
    p=g['meshes'][nd['mesh']]['primitives'][0]; q=acc(p['attributes']['POSITION'])+np.array(nd.get('translation',[0,0,0])); P.append(q); N.append(acc(p['attributes']['NORMAL'])); U.append(acc(p['attributes']['TEXCOORD_0'])); I.append(acc(p['indices']).ravel().astype(np.int64)+k); F.append(np.full(len(q),0 if 'covered_car' ==nd['name'] else 1)); k+=len(q)
P,N,U,I,F=[np.concatenate(x) for x in(P,N,U,I,F)]; U=np.clip(U,0,1); assert k<65536
import io,base64
with io.BytesIO() as f:
    f.write(struct.pack('2I',k,len(I))); f.write(np.round(P/2.4*32767).astype('<i2').tobytes()); f.write(np.round(U*65535).astype('<u2').tobytes()); f.write(I.astype('<u2').tobytes()); f.write(np.c_[np.round(N*127),F*127].astype(np.int8).tobytes()); json.dump(dict(b=base64.b64encode(f.getvalue()).decode()),open(O+'voiture.json','w'))
M=896; r=lambda n:cv2.resize(cv2.imread(f'{D}/textures/covered_car_{n}_1k.jpg'),(M,M),interpolation=cv2.INTER_AREA); d,a,n=r('diff'),r('arm'),r('nor_gl')
im=np.zeros((M*2,M*2),np.uint8); im[:M,:M]=np.clip(d.mean(-1)*1.6,0,255); im[:M,M:]=a[...,2]; im[M:,:M]=n[...,2]; im[M:,M:]=n[...,1]; cv2.imwrite(O+'t/voiture.webp',im,[cv2.IMWRITE_WEBP_QUALITY,84]); print(k,len(I)//3,os.path.getsize(O+'voiture.json')//1024,os.path.getsize(O+'t/voiture.webp')//1024,'Ko')
