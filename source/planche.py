# L'écran « Film » de la page Services : les images d'un film se posent une par une, on garde les bonnes et elles se mettent à bouger, puis on entre dans l'une d'elles et le film monté passe en entier. python3 planche.py
import cv2,numpy as np,subprocess,json
W,H,FPS=1600,900,24; M='site/media/loewe/'; c=cv2.VideoCapture(M+'film.mp4'); F=[]
while 1:
    o,f=c.read()
    if not o: break
    F.append(cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA))
P=[cv2.resize(cv2.imread(f'{M}0{i}-1920.jpg'),(W,H),interpolation=cv2.INTER_AREA) for i in range(1,6)]
X=np.arange(256)/255; doux=lambda x:x*x*(3-2*x); borne=lambda x:max(0,min(1,x))
def eclat(im,k):
    if k>=1: return im
    l=X**2.2; y=np.maximum(l*k**1.6-(1-k)*.10*(1-l),0)**(1/2.2); return cv2.LUT(im,np.clip(y*255,0,255).astype(np.uint8))
def entre(a,b,q): # une image entre a et b, au ralenti
    u=a+(b-a)*q; i=int(u); r=u-i; return F[i] if r<.02 or i+1>max(a,b) else cv2.addWeighted(F[i],1-r,F[i+1],r,0)
# la planche : trois sur trois. Au centre le plateau, première image du film ; les coins ne sont pas gardés
B=[P[0],(28,48),P[1],(50,73),(26,0),(75,98),P[2],(100,120),P[3]]; ORDRE=[2,6,1,8,5,0,3,7,4]
w=488; h=w*9/16; g=26; C=[((i%3-1)*(w+g),(i//3-1)*(h+g)) for i in range(9)]
T0,PAS,ALL=10,7,15; T1=T0+PAS*9+ALL+18; T2=T1+74; Z=40; T3=T2+Z; FIN=len(F); S0,NOIR=11,10; N=T3+FIN+NOIR
def plan(t):
    im=np.zeros((H,W,3),np.uint8); z=borne((t-T2)/Z); e=z*z*z*(z*(6*z-15)+10); s0=1+.035*borne(t/T2); s=s0*(W/w/s0)**e
    for i in ORDRE:
        k=doux(borne((t-T0-PAS*ORDRE.index(i))/ALL)); b=B[i]; bouge=isinstance(b,tuple)
        if not bouge: k*=1-doux(borne((t-T1-3*(i//2))/12))
        elif i!=4: k*=1-.9*doux(borne(z*1.5))
        if k<=.002: continue
        if bouge: a,f=b; q=borne((t-T1-4)/(T3-T1-4)); src=entre(a,f,q)
        else: src=b
        r=w/W*s*(.965+.035*k if z==0 else 1); x=W/2+C[i][0]*s-W*r/2; y=H/2+C[i][1]*s-H*r/2
        if x>W or y>H or x+W*r<0 or y+H*r<0: continue
        if r<.62: # petite : on réduit d'abord proprement
            kx=max(r*1.02,.05); src=cv2.resize(src,None,fx=kx,fy=kx,interpolation=cv2.INTER_AREA); r2=W*r/src.shape[1]
        else: r2=r
        m=np.float32([[r2,0,x],[0,r2,y]]); cv2.warpAffine(eclat(src,k),m,(W,H),im,flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_TRANSPARENT)
    return im
out=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','slow','-crf','20','-maxrate','3600k','-bufsize','8000k','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart','site/media/entiers/planche.mp4'],stdin=subprocess.PIPE)
for t in range(N):
    if t<T2: f=plan(t)
    elif t<T3: f=np.mean([plan(t+j/5-.4) for j in range(5)],0).astype(np.uint8)   # le flou du mouvement quand on entre dans l'image
    elif t<T3+FIN: j=t-T3; f=eclat(F[j],doux(borne((FIN-1-j)/S0)))
    else: f=np.zeros((H,W,3),np.uint8)
    out.stdin.write(f.tobytes())
out.stdin.close(); out.wait(); cv2.imwrite('site/media/entiers/planche.jpg',plan(T1-2),[cv2.IMWRITE_JPEG_QUALITY,86])
json.dump(dict(duree=round(N/FPS,3),debuts=[0,round(T1/FPS,3),round((T2+Z*.45)/FPS,3)]),open('src/planche.json','w')); print(open('src/planche.json').read())
