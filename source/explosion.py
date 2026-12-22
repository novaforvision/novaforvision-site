# L'impact de l'étoile (intro) : l'air se retire, un silence très court, une frappe énorme et mate, puis le grondement roule et s'éloigne. Accordé sur la note tenue du site (la, 55 Hz).
import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt,fftconvolve
R=48000; T=2.35; D=10.5; N=int(R*D); t=np.arange(N)/R; g=np.random.default_rng(7); u=t-T; ap=u>=0; U=np.maximum(u,0)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=R,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=R,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=R,output='sos'),x)
br=lambda:g.standard_normal((2,N)); arr=lambda a:np.where(ap,1-np.exp(-U/a),0) # arrivée douce : l'onde a voyagé
# avant : l'air est aspiré vers l'étoile, il monte puis se coupe net. Ce court silence donne son poids au coup sans avoir à monter le volume
k=np.clip((t-(T-1.5))/1.5,0,1); co=np.clip((T-.045-t)/.02,0,1); av=np.stack([bp(x,90,260)*k**2.2*.9+bp(x,260,900)*k**4*.42 for x in br()])*co*1.05
# la frappe : une peau énorme. La hauteur tombe d'un coup, la saturation donne des harmoniques qu'on entend aussi sur un ordinateur portable
f=43+150*np.exp(-U/.026)+34*np.exp(-U/.16); p=2*np.pi*np.cumsum(np.where(ap,f,0))/R; e1=arr(.0016)*(np.exp(-U/.11)*.85+np.exp(-U/.46)*.30); co1=np.sin(p)*e1; coup=np.tanh(co1*3.1)/np.tanh(3.1)*np.exp(-U/1.5)*.86
# le choc : la matière, mate, sans rien d'aigu ni de claquant
ch=np.zeros((2,N))
for a,b,at,d,v in [(140,420,.002,.075,1.9),(380,1100,.0012,.032,1.15),(1000,2300,.001,.014,.42)]: ch+=np.stack([bp(x,a,b) for x in br()])*arr(at)*np.exp(-U/d)*v
# le grondement roule derrière, le filtre se ferme avec la distance
gr=np.zeros((2,N))
for a,b,d,m,v in [(60,150,1.9,.05,2.2),(110,260,1.2,.03,1.7),(220,620,.62,.012,1.25)]:
    n=br(); ro=1+.35*np.sin(2*np.pi*.9*t+a)*np.exp(-U/3); gr+=np.stack([bp(x,a,b) for x in n])*arr(m)*np.exp(-U/d)*v*ro
# la note du site respire derrière
no=np.zeros((2,N))
for f0,a in [(55,.5),(82.5,.30),(110,.26),(165,.09)]:
    for c,de in ((0,-1),(1,1)): no[c]+=a*np.sin(2*np.pi*f0*(1+de*.0016)*U)
no*=arr(.5)*np.exp(-U/2.8)*.16
# quelques poussières d'étoile, à peine audibles, très loin derrière
ec=np.zeros((2,N)); H=[440,659.3,880,1318.5,1760]
for i in range(46):
    a=.25+g.exponential(1.25)
    if a>5: continue
    s=int((T+a)*R); d=g.uniform(.35,1.1); n=min(int(d*5*R),N-s); q=np.arange(n)/R; fr=H[g.integers(len(H))]*2**(g.normal(0,6)/1200); e=np.exp(-q/d*1.8)*(1-np.exp(-q/.03))*.010*np.exp(-a*.35)*g.uniform(.3,1); x=np.sin(2*np.pi*fr*q)*e; pan=np.clip(g.normal(0,.6),-1,1); ec[0,s:s+n]+=x*np.sqrt((1-pan)/2); ec[1,s:s+n]+=x*np.sqrt((1+pan)/2)
sec=np.stack([lp(z,2600,1) for z in av+coup*.80+ch*.80+gr*.62+no])
m=int(R*6); q=np.arange(m)/R; ir=np.stack([lp(g.standard_normal(m),1300)*np.exp(-q/1.5) for _ in (0,1)])*np.clip(q/.02,0,1); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
re=np.stack([fftconvolve((coup*.8+ch[c]*.8+gr[c]*.7+ec[c]*3.2),ir[c])[:N] for c in (0,1)])
x=hp(sec*.90+re*.36+ec*.5,40); x*=np.clip((D-t)/2.6,0,1)**1.4; x=np.tanh(x*1.15); x/=np.abs(x).max()
CRETE=float(sys.argv[1]) if len(sys.argv)>1 else .50; x*=CRETE
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(R),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','160k','site/media/sfx/nova-impact.mp3'],input=(x.T*32767).astype('<i2').tobytes())
y=x.mean(0); B=[(20,80),(80,300),(300,1000),(1000,3000),(3000,12000)]; Y=[sosfilt(butter(3,b,'band',fs=R,output='sos'),y) for b in B]
for a in [-.5,-.1,0,.05,.1,.2,.35,.5,.75,1,1.5,2,3,4,5,6]:
    s=slice(int((T+a)*R),int((T+a+.1)*R)); print(f'{a:+.2f}s crete {np.abs(y[s]).max():.3f}  rms {20*np.log10(np.sqrt((y[s]**2).mean())+1e-6):6.1f} |',' '.join(f'{20*np.log10(np.sqrt((v[s]**2).mean())+1e-6):6.1f}' for v in Y))
