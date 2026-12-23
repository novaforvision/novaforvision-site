# L’écran du Mac et le clavier : lieu/t/montage.webp. Il faut à côté 25 vignettes du clip (t0.jpg à t24.jpg, une par seconde) et son son brut (son.raw, 8 kHz mono, float)
import numpy as np, random, base64, os
random.seed(12)
s=np.fromfile('son.raw',np.float32); D=len(s)/8000; N=1500; k=len(s)//N; a=np.sqrt((s[:N*k].reshape(N,k)**2).mean(1)); pk=np.abs(s[:N*k].reshape(N,k)).max(1); a/=a.max(); pk/=pk.max()
W=1990-150 # largeur de la ligne de temps
def onde(x0,x1,h,g=1,dec=0):
    i0=int(x0/W*N); i1=int(x1/W*N); p=[]; n=max(2,int(x1-x0)//2)
    v=[pk[(i0+dec+int(j/n*(i1-i0)))%N]*g for j in range(n)]; up=' '.join(f'{j*2},{h/2-min(1,q)*h*.44:.1f}' for j,q in enumerate(v)); dn=' '.join(f'{j*2},{h/2+min(1,q)*h*.44:.1f}' for j,q in reversed(list(enumerate(v))))
    return f'<svg width="{x1-x0:.0f}" height="{h}" style="position:absolute;left:0;top:0"><polygon points="{up} {dn}" fill="rgba(255,255,255,.42)"/></svg>'
im=lambda i:'data:image/jpeg;base64,'+base64.b64encode(open(f't{i}.jpg','rb').read()).decode()
bons=[1,2,3,4,5,6,7,8,9,10,12,13,14,15,17,18,20,22,23,24]
f=lambda n:'data:font/woff2;base64,'+base64.b64encode(open(f'../polices/{n}','rb').read()).decode()
clips=''; H=1324
# pistes : de haut en bas V5..V1 puis A1..A4 ; chacune (hauteur, genre)
y=0; pistes=[('V5',34),('V4',34),('V3',40),('V2',46),('V1',74),('A1',58),('A2',44),('A3',40),('A4',40)]
tete=''
for nom,h in pistes:
    if nom=='A1': y+=8
    tete+=f'<div class="tt" style="top:{y}px;height:{h-3}px"><b>{nom}</b><i></i><i></i></div><div class="lane" style="top:{y}px;height:{h-3}px"></div>'
    def clip(x0,x1,c,txt='',inn=''):
        global clips
        clips+=f'<div class="c" style="left:{x0:.0f}px;width:{x1-x0-2:.0f}px;top:{y}px;height:{h-3}px;background:{c}">{inn}<span>{txt}</span></div>'
    if nom=='V1':
        x=0; j=0
        while x<W-30:
            l=random.choice([46,58,70,92,110,64,38,130]); l=min(l,W-x); i=bons[j%len(bons)]; j+=1; clip(x,x+l,'#24394a','',f'<img src="{im(i)}" style="height:100%;position:absolute;left:0;top:0;opacity:.92">'+(f'<img src="{im(i)}" style="height:100%;position:absolute;left:105px;top:0;opacity:.55">' if l>108 else '')); x+=l
    elif nom=='V2':
        for x0,l,i in [(120,150,8),(430,90,12),(640,210,14),(1010,120,17),(1240,160,22),(1530,190,24)]: clip(x0,x0+l,'#24394a','',f'<img src="{im(i)}" style="height:100%;position:absolute;left:0;top:0;opacity:.9">')
    elif nom=='V3':
        for x0,l in [(60,64),(210,40),(300,96),(520,60),(700,44),(812,120),(1080,52),(1180,70),(1420,88),(1600,50),(1700,96)]: clip(x0,x0+l,'#5a3d78','VFX')
    elif nom=='V4':
        for x0,l in [(0,330),(360,480),(880,360),(1290,540)]: clip(x0,x0+l,'#2d5b57','Étalonnage')
    elif nom=='V5':
        for x0,l in [(96,30),(250,24),(505,36),(690,26),(1000,30),(1236,26),(1524,34),(1690,24)]: clip(x0,x0+l,'#8a5a22')
    elif nom=='A1': clip(0,W,'#1f5a40','',onde(0,W,h-3,.95))
    elif nom=='A2': [clip(x0,x0+l,'#1f4f6b','',onde(x0,x0+l,h-3,.8,300)) for x0,l in [(40,420),(520,610),(1190,560)]]
    elif nom=='A3': [clip(x0,x0+l,'#6b4a1f','SFX',onde(x0,x0+l,h-3,1.1,700)) for x0,l in [(88,80),(240,60),(420,110),(640,70),(806,150),(1070,84),(1230,130),(1512,96),(1684,130)]]
    elif nom=='A4': [clip(x0,x0+l,'#6b4a1f','SFX',onde(x0,x0+l,h-3,1.1,1100)) for x0,l in [(180,120),(496,64),(690,60),(1004,170),(1420,70),(1590,120)]]
    y+=h
bin_=''.join(f'<div class="v"><img src="{im(i)}"><p>PLAN_{n+1:02d}</p></div>' for n,i in enumerate([1,3,5,7,9,10,12,14,17,20,23,24]))
regl=''.join(f'<div class="r"><p>{n}</p><em><u style="width:{v}%"></u></em><q>{t}</q></div>' for n,v,t in [('Exposition',56,'0,3'),('Contraste',68,'18'),('Hautes lumières',34,'−22'),('Ombres',44,'−8'),('Saturation',61,'112'),('Température',40,'5 200'),('Grain',28,'14'),('Halo',36,'20')])
# clavier : rangées [(largeur, lettre)]
rg=[[(1.5,'esc')]+[(1.04,f'F{i}') for i in range(1,13)]+[(1.0,'')],
    [(1,c) for c in '@&é"\'(§è!çà)-']+[(1.55,'⌫')],[(1.55,'⇥')]+[(1,c) for c in 'AZERTYUIOP^$']+[(1,'↵')],
    [(1.8,'⇪')]+[(1,c) for c in 'QSDFGHJKLMù`']+[(.75,'')],[(1.3,'⇧')]+[(1,c) for c in '<WXCVBN,;:=']+[(2.25,'⇧')],
    [(1,'fn'),(1,'⌃'),(1,'⌥'),(1.25,'⌘'),(5.1,''),(1.25,'⌘'),(1,'⌥'),(1,'◂'),(1,'▴▾'),(1,'▸')]]
KW,KH=1640,681; kb=''; yy=14; rh=[76]+[106]*5; m=12
for r,h in zip(rg,rh):
    tot=sum(w for w,_ in r); u=(KW-28-m*(len(r)-1))/tot; x=14.
    for w,c in r: kb+=f'<div class="k" style="left:{x:.1f}px;top:{yy}px;width:{w*u:.1f}px;height:{h}px;font-size:{22 if len(c)>1 else 34}px">{c}</div>'; x+=w*u+m
    yy+=h+m
html=f'''<meta charset=utf8><style>@font-face{{font-family:T;src:url({f("geist-latin-500-normal.woff2")})}}*{{box-sizing:border-box;margin:0;padding:0}}body{{width:2048px;height:2048px;background:#000;font:500 19px T;color:#b9bcc2;position:relative;overflow:hidden}}
.ui{{position:absolute;left:0;top:0;width:2048px;height:{H}px;background:#0c0d0f}}.p{{position:absolute;background:#17181b;border-radius:7px;overflow:hidden}}
.b{{position:absolute;left:0;top:0;width:2048px;height:44px;background:#121316;display:flex;align-items:center;padding:0 22px;gap:34px}}.b s{{width:15px;height:15px;border-radius:50%;background:#3a3c41;margin-right:-22px}}.b b{{color:#e8e9ec;font-weight:500;margin:0 auto}}
.v{{width:166px}}.v img{{width:166px;height:112px;object-fit:cover;border-radius:4px;display:block}}.v p{{font-size:14px;margin-top:4px;color:#85888f}}
.r{{display:flex;align-items:center;gap:12px;height:43px;font-size:17px}}.r p{{width:138px;color:#9a9da4}}.r em{{flex:1;height:4px;border-radius:2px;background:#303238;position:relative}}.r u{{position:absolute;left:0;top:0;height:4px;border-radius:2px;background:#8f949e}}.r q{{quotes:none;width:52px;text-align:right;color:#d5d7dc}}
.tt{{position:absolute;left:0;width:140px;background:#1d1e22;border-radius:3px;display:flex;align-items:center;gap:10px;padding:0 12px;font-size:16px}}.tt b{{font-weight:500;color:#d5d7dc;margin-right:auto}}.tt i{{width:11px;height:11px;border-radius:3px;background:#3b3d44}}.lane{{position:absolute;left:150px;right:0;background:#131417;border-radius:3px}}
.c{{position:absolute;margin-left:150px;border-radius:4px;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.10)}}.c span{{position:absolute;left:7px;top:4px;font-size:14px;color:rgba(255,255,255,.80)}}
.kb{{position:absolute;left:0;top:1340px;width:{KW}px;height:{KH}px;background:#000}}.k{{position:absolute;background:#f00;border-radius:13px;color:#ff0;display:flex;align-items:center;justify-content:center;font-family:T,'DejaVu Sans'}}</style>
<div class=ui><div class=b><s></s><s></s><s></s><span style="margin-left:26px">Fichier</span><span>Séquence</span><span>Effets</span><b>NOUNOU, montage final</b><span>25 i/s</span><span>4K</span></div>
<div class=p style="left:12px;top:54px;width:560px;height:690px;padding:16px"><div style="display:grid;grid-template-columns:repeat(3,166px);gap:12px 14px">{bin_}</div></div>
<div class=p style="left:584px;top:54px;width:1052px;height:690px;background:#000"></div>
<div class=p style="left:1648px;top:54px;width:388px;height:690px;padding:18px 20px"><p style="color:#e8e9ec;margin-bottom:8px">Couleur</p>{regl}
<svg width="348" height="240" style="margin-top:14px;background:#0d0e10;border-radius:5px"><path d="M0 235 C40 232 50 120 84 96 S130 190 170 176 S230 60 262 118 S320 226 348 232 V240 H0Z" fill="rgba(200,70,60,.55)"/><path d="M0 236 C30 234 60 150 96 130 S150 204 196 186 S250 110 280 150 S326 230 348 234 V240 H0Z" fill="rgba(90,160,110,.50)"/><path d="M0 236 C24 230 44 96 76 118 S140 214 190 206 S260 168 296 190 S330 232 348 235 V240 H0Z" fill="rgba(80,120,200,.50)"/></svg></div>
<div class=p style="left:12px;top:756px;width:2024px;height:556px;padding:0"><div style="position:absolute;left:18px;top:13px;color:#7fb2ff;font-size:23px">00:01:12:08</div><div style="position:absolute;left:167px;top:12px;right:0;height:34px;background:repeating-linear-gradient(90deg,#4a4d55 0 1.5px,transparent 1.5px 23px) left bottom/100% 9px no-repeat,repeating-linear-gradient(90deg,#7b7f88 0 2px,transparent 2px 115px) left bottom/100% 17px no-repeat"></div>
<div style="position:absolute;left:17px;top:56px;width:1990px;height:490px">{tete}{clips}</div></div></div>
<div class=kb>{kb}</div>'''
open('ui.html','w').write(html)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport=dict(width=2048,height=2048)); g.goto('file://'+os.path.abspath('ui.html')+''); g.wait_for_timeout(600); g.screenshot(path='ui.png'); b.close()
from PIL import Image; Image.open('ui.png').convert('RGB').resize((1024,1024),Image.LANCZOS).save('../lieu/t/montage.webp',quality=84,method=6)
