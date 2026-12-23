# Les sons du personnage : de vrais enregistrements libres (CC0, Freesound), découpés, nettoyés, rangés dans un seul fichier -> media/sfx/poste.mp3 et src/poste-sons.json
import numpy as np,json,subprocess,sys,os
from scipy.signal import butter,sosfiltfilt
sr=44100; B=sys.argv[1]; S=sys.argv[2]; J=sys.argv[3] # dossier des .mp3 d'origine, sortie son, sortie repères
lit=lambda n:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{B}/{n}.mp3','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def filt(a,lo,hi):
    a=sosfiltfilt(butter(2,lo,'high',fs=sr,output='sos'),a); return sosfiltfilt(butter(2,hi,'low',fs=sr,output='sos'),a)
def coupe(a,t,d,av=.004,fin=.03,deb=.002):
    i=int((t-av)*sr); x=a[i:i+int((d+av)*sr)].copy(); n=int(deb*sr); x[:n]*=np.linspace(0,1,n); m=int(fin*sr); x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2; return x
eff=lambda x:np.sqrt(np.sort(x**2)[-int(.02*sr):].mean()) # niveau des 20 ms les plus fortes
R={}
def lot(nom,src,lo,hi,L,niv,jeu=.35,rond=4.,**k): # rond : au-delà de tant de fois le niveau, la pointe est arrondie
    a=filt(lit(src),lo,hi); o=[]
    for t,d in L: x=coupe(a,t,d,**k); o.append((x,eff(x)))
    m=np.median([e for _,e in o]); R[nom]=[np.tanh(x/e/rond)*rond*niv*(e/m)**jeu for x,e in o] # on garde une partie des écarts naturels
lot('touche',853602,320,8500,[(.807,.112),(6.811,.112),(10.831,.12),(13.609,.112),(14.395,.13),(16.579,.13),(16.759,.112),(17.409,.13),(21.061,.13),(26.779,.118),(29.285,.13),(29.481,.112)],.20,rond=2.2,fin=.035)
lot('clic',467490,300,6500,[(.613,.40),(1.061,.40),(1.747,.40),(2.641,.40)],.20,rond=2.4,fin=.06)
lot('talon',677069,210,3600,[(.655,.13),(1.815,.13),(2.353,.13),(4.793,.13),(5.391,.13),(7.187,.13)],.22,rond=2.4,fin=.07)
lot('pose',677069,190,3800,[(.041,.18),(8.969,.18),(11.363,.18)],.22,rond=2.4,fin=.09)
lot('frotte',329514,160,3800,[(3.187,.24),(3.909,.24),(5.231,.26),(5.929,.28)],.16,fin=.10,deb=.03,av=.02)
lot('glisse',754550,350,3200,[(1.10,.42),(1.32,.42),(2.40,.40)],.10,fin=.16,deb=.09)
lot('jean',481081,250,6000,[(8.5,.75),(11.9,.75),(14.3,.75)],.12,rond=1.6,fin=.25,deb=.10)
lot('tissu',481075,220,6000,[(2.2,1.0),(.45,.9),(14.0,1.0)],.14,rond=1.6,fin=.30,deb=.10)
lot('siege',464252,150,3200,[(.62,.80),(8.35,.75),(4.75,.80)],.10,rond=1.6,fin=.25,deb=.05)
# un repère net au début : chaque navigateur ajoute son propre silence au mp3, on se recale dessus
g=int(.06*sr); y=[np.zeros(g)]; r=np.zeros(int(.12*sr)); r[:int(.004*sr)]=np.sin(np.arange(int(.004*sr))/sr*2*np.pi*3000)*.9; y.append(r); p=len(r); C={}
for k,L in R.items():
    C[k]=[]
    for x in L: C[k].append([round(p/sr,4),round(len(x)/sr,4)]); y+= [np.clip(x,-.98,.98),np.zeros(g)]; p+=len(x)+g
y=np.concatenate(y).astype(np.float32); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',S],input=y.tobytes(),check=True); json.dump(C,open(J,'w'),separators=(',',':')); y.tofile('/tmp/poste.raw')
print({k:len(v) for k,v in C.items()},round(len(y)/sr,1),'s',os.path.getsize(S)//1024,'Ko','crête',round(20*np.log10(np.abs(y).max()),1))
