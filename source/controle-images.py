# CONTRÔLE À PASSER APRÈS CHAQUE MODIFICATION : python3 controle-images.py ANCIEN_DOSSIER NOUVEAU_DOSSIER. Seule la zone voulue doit changer
# contrôle : chaque arrêt de chaque page, version A contre version B, image contre image
import sys,http.server,threading,functools,base64,json,numpy as np,cv2,re
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
class Srv(http.server.ThreadingHTTPServer):
    def handle_error(s,*a): pass
A,B=sys.argv[1:3]; IM={}
for p,d in ((8781,A),(8782,B)): threading.Thread(target=Srv(('127.0.0.1',p),functools.partial(H,directory=d)).serve_forever,daemon=True).start()
PG=[('accueil',''),('projets','projets/'),('services','services/'),('studio','studio/'),('contact','contact/')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for k,port in (('A',8781),('B',8782)):
        g=b.new_context(viewport=dict(width=960,height=540),locale='fr-BE',bypass_csp=True).new_page(); g.on('pageerror',lambda e: print('ERREUR',k,str(e)[:200]))
        for nom,u in PG:
            g.goto(f'http://127.0.0.1:{port}/{u}?test',wait_until='load'); g.wait_for_function('window.essai===1',timeout=180000); g.evaluate('n=>window.photo(n,"",0)',nom); ar=g.evaluate('()=>Object.entries(NOVA.V.ar).map(([k,v])=>[k,v.t])')
            if k=='A': IM[nom]=dict(ar=ar,A={},B={})
            L=IM[nom]['ar']+([['passage 1',1.2],['passage 2',18.0]] if nom=='accueil' else [])
            for id,t in L:
                g.evaluate('([n,t])=>window.photo(n,"",t)',[nom,t]); d=g.evaluate('([n,t])=>window.photo(n,"",t)',[nom,t]); IM[nom][k][id]=(t,cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1),g.evaluate("()=>[...document.querySelectorAll('.a')].map(a=>a.innerText.trim()).join('|').length"))
            if k=='B' and [a[0] for a in ar]!=[a[0] for a in IM[nom]['ar']] : print('ARRÊTS DIFFÉRENTS',nom)
            if k=='B' and any(abs(x[1]-y[1])>1e-6 for x,y in zip(ar,IM[nom]['ar'])): print('RYTHME DIFFÉRENT',nom)
    b.close()
for nom in IM:
    for id in IM[nom]['A']:
        t,a,ta=IM[nom]['A'][id]; _,c,tc=IM[nom]['B'][id]; d=cv2.absdiff(a,c).max(2); m=(d>14).mean()*100; ys,xs=np.nonzero(d>14); z=f'zone x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}' if len(xs)>40 else ''
        print(f'{nom:9s} {id:14s} t {t:6.2f}  pixels changés {m:6.2f} %  {z} {"TEXTE DIFFÉRENT" if ta!=tc else ""}')
        if m>.3: cv2.imwrite(f'/tmp/diff-{nom}-{id}.png',np.hstack([a,c]))
