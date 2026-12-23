# Le plan des salles. Lu par le calcul de lumière (cuire.c) et par la page (three.js). Mètres, y vers le haut, on avance vers -z.
import json,math,struct,sys
V=lambda a,b:tuple(p+q for p,q in zip(a,b)); K=lambda a,k:tuple(p*k for p in a)
class Salle:
    def __init__(s,id,**h): s.id=id; s.h=h; s.plans=[]; s.boites=[]; s.cyl=[]; s.ch=[]; s.lum=[]; s.et=None; s.dec={}
    def plan(s,n,d,alb=.42,et=0): s.plans.append((*n,d,alb,et))          # la salle est du côté n.x < d
    def quad(s,o,u,v,n,d,mat='beton',nom=None,nu=None):
        lu=math.dist(u,(0,0,0)); lv=math.dist(v,(0,0,0)); c=dict(o=o,u=u,v=v,n=n,w=max(4,round(lu*d)),h=max(4,round(lv*d)),mat=mat)
        if nom: c['nom']=nom
        if nu: c['nu']=nu
        s.ch.append(c)
    def boite(s,c,h,r=0,mat='beton',emet=-1,sauf=(),d=7,alb=None,vu=1):        # faces : 0 avant(+z) 1 gauche 2 droite 3 arrière 4 dessus 5 dessous
        s.boites.append((*c,*h,r,(.05 if mat=='noir' else .42) if alb is None else alb,emet)); hx,hy,hz=h; co,si=math.cos(r),math.sin(r)
        R=lambda x,y,z:(co*x+si*z,y,-si*x+co*z); A=lambda p:V(c,R(*p))
        F=[((-hx,-hy,hz),(2*hx,0,0),(0,2*hy,0),(0,0,1)),((-hx,-hy,-hz),(0,0,2*hz),(0,2*hy,0),(-1,0,0)),((hx,-hy,hz),(0,0,-2*hz),(0,2*hy,0),(1,0,0)),((hx,-hy,-hz),(-2*hx,0,0),(0,2*hy,0),(0,0,-1)),((-hx,hy,hz),(2*hx,0,0),(0,0,-2*hz),(0,1,0)),((-hx,-hy,-hz),(2*hx,0,0),(0,0,2*hz),(0,-1,0))]
        for i,(o,u,v,n) in enumerate(F):
            if not vu or i in sauf or (emet>=0 and i==0): continue
            s.quad(A(o),R(*u),R(*v),R(*n),d,mat)
            if mat=='beton': s.ch[-1]['bz']=1
    def colonne(s,x,z,r,y0,y1,n=14,d=6):
        s.cyl.append((x,z,r*math.cos(math.pi/n)*.999,y0,y1,.42))
        for i in range(n):
            a,b=2*math.pi*i/n,2*math.pi*(i+1)/n; p=(x+r*math.sin(a),y0,z+r*math.cos(a)); q=(x+r*math.sin(b),y0,z+r*math.cos(b)); m=(a+b)/2
            s.quad(p,tuple(e-f for e,f in zip(q,p)),(0,y1-y0,0),(math.sin(m),0,math.cos(m)),d,nu=((math.sin(a),0,math.cos(a)),(math.sin(b),0,math.cos(b))))
    def ecran(s,id,x,z,r,w,h,y0=.42,e=.36,socle=True,lum=None,film=True):
        i=len(s.lum) if lum is None else lum
        if lum is None: s.lum.append(dict(x=x,y=y0+h/2,z=z,r=r,w=w,h=h,id=id))
        s.boite((x,y0+h/2,z),(w/2,h/2,e/2),r,'noir',i)
        if socle and y0>0: s.boite((x,y0/2-.01,z),(w/2+.25,y0/2,.55),r,sauf=(5,))
        s.h.setdefault('ecrans',[]).append(dict(id=id,x=x,y=y0+h/2,z=z,r=r,w=w,h=h,e=e,lum=i))
    def etoile(s,O,X,Y,N,db,ech=1,soleil=1.): s.et=dict(O=O,X=X,Y=Y,N=N,db=K(db,1/math.dist(db,(0,0,0))),ech=ech,soleil=soleil)
    def salle(s,X,Y,Z0,Z1,ds=8,dp=5,dm=6,etf=0,etp=0):
        L=Z0-Z1; s.h.update(X=X,Y=Y,Z0=Z0,Z1=Z1)
        s.plan((1,0,0),X); s.plan((-1,0,0),X); s.plan((0,1,0),Y,et=etp); s.plan((0,-1,0),0,.10); s.plan((0,0,1),Z0); s.plan((0,0,-1),-Z1,et=etf)
        s.quad((-X,0,Z0),(2*X,0,0),(0,0,-L),(0,1,0),ds,'sol'); s.quad((-X,Y,Z0),(2*X,0,0),(0,0,-L),(0,-1,0),dp,'perce' if etp else 'beton','plafond')
        s.quad((-X,0,Z0),(0,0,-L),(0,Y,0),(1,0,0),dm,nom='gauche'); s.quad((X,0,Z0),(0,0,-L),(0,Y,0),(-1,0,0),dm,nom='droite'); s.quad((-X,0,Z1),(2*X,0,0),(0,Y,0),(0,0,1),dm,'perce' if etf else 'beton','fond')
        s.quad((X,0,Z0),(-2*X,0,0),(0,Y,0),(0,0,-1),dm-2,nom='entree')
    def fin(s):
        W=1024
        for c in s.ch:
            c['o'],c['u'],c['v'],c['n']=[[round(x,4) for x in c[k]] for k in 'ouvn']
            if c['h']>220 and c['h']>c['w'] and 'nu' not in c: c['u'],c['v'],c['w'],c['h']=c['v'],c['u'],c['h'],c['w']; c['t']=1
            while c['w']>W-4: c['w']=W-4
        x=y=2; sh=0; M=4
        for i in sorted(range(len(s.ch)),key=lambda i:-s.ch[i]['h']):
            c=s.ch[i]
            if x+c['w']+2>W: x=2; y+=sh+M; sh=0
            c['ax'],c['ay']=x,y; x+=c['w']+M; sh=max(sh,c['h'])
        H=(y+sh+2+3)//4*4; nl=len(s.lum); s.W,s.H=W,H
        json.dump(dict(id=s.id,W=W,H=H,N=nl,charts=s.ch,lum=s.lum,etoile=s.et,**s.h),open(f'plans/{s.id}.json','w'),separators=(',',':'))
        with open(f'plans/{s.id}.bin','wb') as f:
            f.write(struct.pack('8i',W,H,len(s.ch),len(s.boites),len(s.cyl),len(s.plans),nl,1 if s.et else 0)); e=s.et or dict(O=(0,0,0),X=(1,0,0),Y=(0,1,0),N=(0,0,1),db=(0,0,1),ech=1,soleil=0)
            f.write(struct.pack('17f',*e['O'],*e['X'],*e['Y'],*e['N'],*e['db'],e['ech'],e['soleil']))
            for p in s.plans: f.write(struct.pack('6f',*map(float,p)))
            for b in s.boites: f.write(struct.pack('9f',*map(float,b)))
            for c in s.cyl: f.write(struct.pack('6f',*map(float,c)))
            for c in s.ch: f.write(struct.pack('4i12f',c['ax'],c['ay'],c['w'],c['h'],*c['o'],*c['u'],*c['v'],*c['n']))
        print(s.id,W,H,'cartes',len(s.ch),'boîtes',len(s.boites),'points',sum(c['w']*c['h'] for c in s.ch),'lumières',nl)
Zp,Xp,Yp=(0,0,1),(1,0,0),(0,1,0)

# format de chaque film (largeur / hauteur) : l'écran prend la forme du film, rien n'est coupé
RATIO=dict(ndrangetha=1698/1080,wz=1600/1080,crame=1596/1080,bellodallas=1596/1080,killcam=4/3,back=4/3,jamaiquaine=4/3,demandeashh=9/16,nounou=1600/1080,deuss=1600/1080)
def nef():
    s=Salle('nef'); ids=['oakley','loewe','ndrangetha','beymen-ski','wz','crame']; n=len(ids); Z1=-20-17*n-3.0
    s.salle(9.5,8.4,-.9,Z1,etf=1); k=0; L=(-.9-Z1)/2; M=(-.9+Z1)/2
    while -3-8.5*k>Z1+1.5:
        z=-3-8.5*k; k+=1
        for q in(-1,1):
            s.boite((q*6.9,4.2,z),(.36,4.2,.78),sauf=(4,5)); s.boite((q*6.9,.16,z),(.50,.16,.95),sauf=(5,),d=6)              # pilier et son pied
            s.boite((q*6.62,6.98,z),(.66,.32,.52),sauf=(4,),d=5); s.boite((q*6.46,6.60,z),(.46,.10,.44),d=5)                  # la console qui porte la poutre
        s.boite((0,7.80,z),(9.5,.50,.36),sauf=(1,2,4),d=4)
    for q in(-1,1):
        s.boite((q*3.3,8.08,M),(.17,.32,L),sauf=(0,3,4),d=3.4)                                                                # poutres longues : le plafond devient un caisson
        s.boite((q*8.98,4.62,M),(.52,.11,L),sauf=(0,3,2 if q>0 else 1),d=4); s.boite((q*9.36,.30,M),(.14,.30,L),sauf=(0,3,5,2 if q>0 else 1),d=4)   # tablette et pied de mur
    for i,d in enumerate(ids):
        c=1 if i%2==0 else -1; r=RATIO.get(d,16/9); h=4.05 if r>1.6 else 4.35; s.ecran(d,c*2.65,-20-17*i,-c*.42,round(h*r,3),h)
    # le poste de travail devant l'étoile du fond, discret, là où était la voiture : le bureau, le tabouret et celui qui monte (on ne calcule que leur ombre)
    a,k=.46,1.85; x,z=3.35,Z1+7.0; s.h['poste']=[x,z,a,k]; ca,sa=k*math.cos(a),k*math.sin(a)   # k : agrandi sur place, pour tenir la place qu'avait la voiture
    for (lx,y,lz),d in [((0,.714,-.515),(.81,.013,.38)),((-.54,.36,-.515),(.040,.34,.028)),((.54,.36,-.515),(.040,.34,.028)),((-.54,.018,-.515),(.039,.014,.33)),((.54,.018,-.515),(.039,.014,.33)),((-.055,.85,-.53),(.178,.115,.03)),((0,.80,.06),(.19,.32,.12)),((-.23,.88,-.02),(.06,.13,.12)),((.23,.88,-.02),(.06,.13,.12)),((0,1.21,-.06),(.095,.13,.10)),((0,.54,-.08),(.19,.07,.25)),((-.14,.27,-.265),(.055,.25,.085)),((.14,.27,-.265),(.055,.25,.085)),((-.14,.05,-.27),(.05,.05,.15)),((.14,.05,-.27),(.05,.05,.15)),((0,.43,.042),(.165,.034,.165)),((0,.09,.042),(.025,.09,.025))]: s.boite((x+lx*ca+lz*sa,k*y,z-lx*sa+lz*ca),tuple(k*q for q in d),a,alb=.05,vu=0)
    s.h['tubes']=[dict(x=-5.55,y=7.02,r=.095,z0=-1.2,z1=Z1+.6),dict(x=-5.28,y=7.07,r=.045,z0=-1.2,z1=Z1+.6),dict(x=5.45,y=7.05,w=.42,h=.07,z0=-1.2,z1=Z1+.6)]
    s.etoile((0,3.7,Z1),Xp,Yp,Zp,(0,-.55,1)); return s

def puits():
    s=Salle('puits'); s.salle(13,24,-.9,-34,ds=8,dp=4,dm=5,etp=1)
    for i in range(8):
        z=-3.2-4.3*i
        for q in(-1,1): s.boite((q*12.15,12,z),(.85,12,.26),sauf=(4,5),d=4); s.boite((q*11.55,12,z),(.25,12,.12),sauf=(4,5),d=4)   # lames à deux épaisseurs
    for y in(7.2,15.2):
        for q in(-1,1): s.boite((q*11.9,y,-17.45),(1.1,.16,16.55),sauf=(1 if q<0 else 2,),d=4); s.boite((q*10.86,y+.02,-17.45),(.07,.30,16.55),sauf=(0,3),d=4)
    # l'escalier qui longe le mur de gauche jusqu'à la première coursive
    for i in range(20): s.boite((-9.9,.18*(i+1),-6.6-.62*i),(.9,.18*(i+1),.31),sauf=(3,5),d=7)
    s.boite((9.6,.5,-27),(1.5,.5,1.5),.3,sauf=(5,)); s.boite((8.2,.3,-24.2),(1.0,.3,1.0),-.2,sauf=(5,))
    s.ecran('mikail',-6.3,-4.6,math.pi+.52-1.04,round(3.5*RATIO['ndrangetha'],3),3.5); s.ecran('adem',6.3,-4.6,math.pi+.52,6.0,3.375)
    s.h['rails']=[dict(x=q*10.86,y=y+.30,z0=-1.0,z1=-33.9) for y in(7.2,15.2) for q in(-1,1)]
    # l'étoile du plafond se lit à l'endroit quand on monte vers elle
    s.etoile((0,24,-17.5),Xp,(0,0,1),(0,-1,0),(.05,-1,.03),1.05,1.6); return s

def atelier():
    s=Salle('atelier'); Z1=-127.; s.salle(8,6,-.9,Z1,ds=7,dp=4,dm=5,etf=1); z=-5.; L=(-.9-Z1)/2; M=(-.9+Z1)/2
    while z>Z1+2:
        for q in(-1,1): s.colonne(q*5.9,z,.46,0,5.62); s.boite((q*5.9,5.36,z),(.66,.10,.66),d=6); s.boite((q*5.9,.09,z),(.62,.09,.62),sauf=(5,),d=6)   # chapiteau et socle
        z-=8.5
    z=-3.
    while z>Z1+1: s.boite((0,5.74,z),(8,.26,.10),sauf=(1,2,4),d=3.4); z-=2.125
    for q in(-1,1): s.boite((q*7.86,.24,M),(.14,.24,L),sauf=(0,3,5,2 if q>0 else 1),d=4)
    # trois mises en scène, une travée libre pour passer à côté de chacune
    s.ecran('campagne',3.15,-19,-.42,6.6,3.7125)
    s.lum.append(dict(x=-3.75,y=1.72,z=-22.4,r=.56,w=5.0,h=2.2,id='stills'))
    for i in range(3): s.ecran(f'still{i}',-5.20+1.46*i,-21.6-.92*i,.56,1.64,2.05,.62,.16,lum=1)
    s.ecran('vfx',-2.75,-37,.42,round(4.05*RATIO['crame'],3),4.05)
    s.ecran('autour',2.9,-55,-.42,round(4.05*RATIO['ndrangetha'],3),4.05)
    s.h['etapes']=[-75.-6.6*i for i in range(6)]
    s.h['tubes']=[dict(x=-4.55,y=5.04,r=.27,z0=-1.2,z1=Z1+.6),dict(x=4.62,y=5.30,w=.46,h=.07,z0=-1.2,z1=Z1+.6),dict(x=4.10,y=5.32,r=.05,z0=-1.2,z1=Z1+.6)]
    s.etoile((0,3.0,Z1),Xp,Yp,Zp,(0,-.12,1),.78); return s

ORDRE=['oakley','beymen-ski','beymen','loewe','tea-storm','nounou','wz','deuss','bellodallas','crame','ndrangetha','killcam','back','demandeashh','jamaiquaine']
def rotonde():
    n=len(ORDRE); R=round(4.19/math.tan(math.pi/n),2); H=9.;   # chaque pan garde la même largeur quand on ajoute un film
    s=Salle('rotonde',R=R,Y=H,X=R,Z0=R,Z1=-R); a0=2*math.pi/n; dem=R*math.tan(a0/2)
    s.plan((0,1,0),H,et=1); s.plan((0,-1,0),0,.10); s.quad((-R-1,0,R+1),(2*R+2,0,0),(0,0,-2*R-2),(0,1,0),8,'sol'); s.quad((-R-1,H,R+1),(2*R+2,0,0),(0,0,-2*R-2),(0,-1,0),5,'perce','plafond')
    for i in range(n):
        a=i*a0; nx,nz=math.sin(a),-math.cos(a); s.plan((nx,0,nz),R); t=(math.cos(a),0,math.sin(a)); p=(nx*R,0,nz*R)
        s.quad(V(p,K(t,-dem)),K(t,2*dem),(0,H,0),(-nx,0,-nz),6)
        b=a+a0/2; r2=R/math.cos(a0/2); q=r2-1.35; s.boite((math.sin(b)*q,H/2,-math.cos(b)*q),(.32,H/2,1.35),-b,sauf=(3,4,5),d=6); q2=r2-2.95; s.boite((math.sin(b)*q2,H/2,-math.cos(b)*q2),(.15,H/2,.26),-b,sauf=(3,4,5),d=6)
        s.boite((nx*(R-.55),5.55,nz*(R-.55)),(dem-.45,.12,.5),-a,sauf=(1,2,3),d=5)                                              # une tablette de béton au-dessus de chaque film
        r=RATIO.get(ORDRE[i],16/9); h=3.6 if r>1.6 else 3.95 if r>1 else 4.3; s.ecran(f'p{i}',nx*(R-1.05),nz*(R-1.05),-a,round(h*r,3),h,.5,.34)
    s.etoile((0,H,0),Xp,(0,0,-1),(0,-1,0),(0,-1,0),.62,.8); s.h['n']=n; return s

def galerie():
    s=Salle('galerie'); Z1=-128.; s.salle(6.6,6.6,-.9,Z1,ds=8,dp=4,dm=6,etf=1); z=-6.
    while z>Z1+2:
        for q in(-1,1): s.boite((q*6.2,3.3,z),(.4,3.3,.3),sauf=(4,5),d=6)
        z-=4.25
    s.ecran('film',0,-17,0,7.4,4.1625)
    for i in range(12): c=1 if i%2==0 else -1; s.ecran(f'i{i}',c*2.45,-29-7.6*i,-c*.5,5.6,3.15,.5,.24)
    s.etoile((0,3.3,Z1),Xp,Yp,Zp,(0,-.3,1),.8); return s

def sortie():
    s=Salle('sortie'); s.salle(13,17,-.9,-46,ds=8,dp=4,dm=5,etf=1)
    n=22; h=.34; p=1.0; z0=-14.
    for i in range(n): s.boite((0,h*(i+1)/2,z0-p*i-p/2),(7.5,h*(i+1)/2,p/2),sauf=(1,2,3,5),d=6)
    top=h*n; s.boite((0,top/2,(z0-p*n-46)/2),(7.5,top/2,(46+z0-p*n)/2),sauf=(1,2,3,5),d=5)
    for q in(-1,1):
        s.boite((q*8.6,4.7,-29.5),(1.1,4.7,16.5),sauf=(3,5,1 if q<0 else 2),d=5); s.boite((q*11.6,8.5,-9),(1.4,8.5,.5),sauf=(4,5),d=4); s.boite((q*11.6,8.5,-24),(1.4,8.5,.5),sauf=(4,5),d=4)
    s.boite((0,16.2,-9),(13,.8,.5),sauf=(1,2,4),d=3); s.boite((0,16.2,-24),(13,.8,.5),sauf=(1,2,4),d=3)
    s.lum.append(dict(x=0,y=-50,z=0,r=0,w=1,h=1,id='rien')); s.etoile((0,11.6,-46),Xp,Yp,Zp,(0,-.46,1),1.15,1.8); return s
if __name__=='__main__':
    for f in(nef,puits,atelier,rotonde,galerie,sortie):
        if len(sys.argv)<2 or f.__name__ in sys.argv[1:]: s=f(); s.fin()
