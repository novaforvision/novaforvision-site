# La couleur de chaque film, relevée cinq fois par seconde : la salle prend la lumière du film sans que le navigateur ait à relire la vidéo. python3 couleurs.py
import cv2,numpy as np,json,os
M='site/media/'; F={c:f'full/{c}.mp4' for c in 'nounou lvev2 deuss ndrangetha crame jamaiquaine killcam back bellodallas demandeashh'.split()}
F.update({c:f'entiers/{c}.mp4' for c in 'effets campagnes planche tea-storm'.split()}); F.update({c:f'{c}/film.mp4' for c in 'beymen-ski beymen oakley loewe'.split()})
R={}
for k,f in F.items():
    c=cv2.VideoCapture(M+f); fps=c.get(cv2.CAP_PROP_FPS); L=[]; i=0; n=0
    while c.grab():
        if i>=n*fps/5-1e-6:
            o,im=c.retrieve(); im=cv2.resize(im,(16,9),interpolation=cv2.INTER_AREA).astype(np.float64)/255; b,g,r=[(im[...,j]**2.2).mean() for j in range(3)]
            l=.3*r+.55*g+.15*b; q=6.6*max(l,.02)**-.38; L+=[int(round(max(0,l+(v-l)*1.5)*q*100)) for v in (r,g,b)]; n+=1
        i+=1
    R[k]=L; print(k,n,round(i/fps,1),'s')
json.dump(R,open('src/couleurs.json','w'),separators=(',',':')); print(os.path.getsize('src/couleurs.json')//1024,'Ko')
