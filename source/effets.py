# Les deux boucles du site : un moment fort par film. Entre deux films, l'écran s'éteint, un temps de noir, puis le suivant s'allume. python3 effets.py clips | campagnes
import subprocess,numpy as np,cv2,sys,json
QUOI=sys.argv[1]
if QUOI=='clips': # écran de Mikail, page Studio
    M,W,H,FPS,SORTIE,DEB='site/media/full/',1600,1018,25,'effets',('22','3700k')
    S=[('ndrangetha',[(8.02,11.0)]),('back',[(2.24,4.36),(5.98,7.36)]),('crame',[(16.32,19.54)]),('wz',[(4.90,8.20)]),('bellodallas',[(.44,2.06),(3.92,5.14)]),('ndrangetha',[(5.16,7.22),(22.98,24.94)]),
       ('killcam',[(6.18,7.46),(8.88,9.46),(12.06,12.92),(16.90,17.46)]),('jamaiquaine',[(6.88,7.64),(8.88,9.90),(15.2,17.3)]),('crame',[(24.12,25.16),(28.34,30.36)])]
else: # écran Campagnes IA, page Services. Beymen Ski : la scène du début, le skieur, le bonhomme de neige, rien d'autre
    M,W,H,FPS,SORTIE,DEB='site/media/',1600,900,24,'campagnes',('20','3600k')
    S=[('oakley/film',[(3.68,4.56),(9.20,11.40),(15.20,18.10)]),('beymen-ski/film',[(0.0,3.20),(20.50,23.96),(15.60,18.05)]),('loewe/film',[(0.0,3.90)]),('beymen/film',[(5.45,8.10),(13.20,15.50)]),('entiers/tea-storm',[(2.05,3.60),(3.68,5.25)])]
E,NOIR,A=round(FPS*.46),round(FPS*(.52 if QUOI=='clips' else .34)),round(FPS*.72)   # l'extinction, le noir, l'allumage
def lit(c,a,b):
    w,h=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0:s=x',M+c+'.mp4'],capture_output=True,text=True).stdout.strip().split('x')); r=W/H
    if w/h>r: k=round(h*r); cr=f'crop={k}:{h}:0:0'
    else: k=round(w/r); cr=f'crop={w}:{k}:0:{h-k}'
    n=round((b-a)*FPS); d=subprocess.run(['ffmpeg','-v','error','-ss',f'{a-.004 if a>.01 else 0:.3f}','-i',M+c+'.mp4','-frames:v',str(n),'-vf',f'{"setpts=N/25/TB," if c=="wz" else ""}{cr},scale={W}:{H}:flags=lanczos','-r',str(FPS),'-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout
    return np.frombuffer(d,np.uint8).reshape(-1,H,W,3)
doux=lambda x:x*x*(3-2*x); X=np.arange(256)/255
def zoome(im,s): return im if abs(s-1)<1e-4 else cv2.warpAffine(im,np.float32([[s,0,W/2*(1-s)],[0,s,H/2*(1-s)]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def eclat(im,k): # la lumière d'un projecteur : les ombres partent d'abord, les hautes lumières restent en dernier. k = 1 : plein, 0 : noir
    l=X**2.2; y=np.maximum(l*k**1.6-(1-k)*.10*(1-l),0)**(1/2.2); return cv2.LUT(im,np.clip(y*255,0,255).astype(np.uint8))
def flou(im,s): 
    if s<.6: return im
    q=cv2.resize(im,(W//2,H//2),interpolation=cv2.INTER_AREA); q=cv2.GaussianBlur(q,(0,0),s/2); return cv2.resize(q,(W,H),interpolation=cv2.INTER_LINEAR)
P=[np.concatenate([lit(c,a,b) for a,b in m]) for c,m in S]
out=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','slow','-crf',DEB[0],'-maxrate',DEB[1],'-bufsize','9000k','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart',f'site/media/entiers/{SORTIE}.mp4'],stdin=subprocess.PIPE)
t=0; reperes=[]; vide=np.zeros((H,W,3),np.uint8).tobytes()
for i,p in enumerate(P):
    reperes.append(round(t/FPS,3)); n=len(p)
    for j,f in enumerate(p):
        a=min(1,(j+1)/A); e=min(1,(n-1-j)/E)
        if a<1: u=doux(a); f=eclat(flou(zoome(f,1.035-.035*u),11*(1-u)**1.5),u)
        if e<1: u=doux(e); f=eclat(zoome(f,1.02-.02*u),u)
        out.stdin.write(f.tobytes()); t+=1
    for _ in range(NOIR): out.stdin.write(vide); t+=1
out.stdin.close(); out.wait(); cv2.imwrite(f'site/media/entiers/{SORTIE}.jpg',P[0][A+4],[cv2.IMWRITE_JPEG_QUALITY,86]); print(t/FPS,'s',reperes)
if QUOI!='clips': json.dump(dict(duree=round(t/FPS,3),debuts=reperes,ids=['oakley','beymen-ski','loewe','beymen','tea-storm']),open('src/campagnes.json','w'))
