# CONTRÔLE À PASSER APRÈS CHAQUE MODIFICATION : python3 controle-sons.py DOSSIER_DU_SITE 8771 nom. À lancer sur l'ancienne version puis sur la nouvelle, les deux listes doivent être les mêmes (il faut NOVA.son, présent depuis le 23/12/2026)
# parcours réel, son allumé : on note chaque bruitage que le site déclenche, avec l'heure et l'endroit
import sys,http.server,threading,functools,json
from playwright.sync_api import sync_playwright
D,port,nom=sys.argv[1],int(sys.argv[2]),sys.argv[3]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
class Srv(http.server.ThreadingHTTPServer):
    def handle_error(s,*a): pass
threading.Thread(target=Srv(('127.0.0.1',port),functools.partial(H,directory=D)).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport=dict(width=480,height=270),locale='fr-BE').new_page(); err=[]; g.on('pageerror',lambda e: err.append(str(e)[:200])); g.goto(f'http://127.0.0.1:{port}/',wait_until='domcontentloaded'); g.wait_for_selector('html.pret',timeout=120000); g.wait_for_timeout(1500)
    g.evaluate("""()=>{ window.J=[]; const s=NOVA.son; for(const k of ['contact','cran','ferme','goutte','explose','retrait','geste']) if(s[k]){ const f=s[k]; s[k]=function(...a){ if(k!=='goutte') J.push([k+(k==='contact'?'('+a[0]+')':k==='geste'?'('+a[0]+')':''),+NOVA.S.t.toFixed(2),+NOVA.S.now.toFixed(1),s.actif]); else J.g=(J.g||0)+1; return f.apply(s,a); }; } }""")
    g.evaluate("document.querySelector('#go').click()"); g.wait_for_timeout(9000)
    def va(t,x=9): g.evaluate('t=>NOVA.vaA(t)',t); g.wait_for_function('([t,e])=>Math.abs(NOVA.S.t-t)<e',arg=[t,.06],timeout=120000); g.wait_for_timeout(int(x*1000))
    va(.8,1); va(2.4,6); va(4,2); va(10.4,3); va(11.6,4); va(13.1,2); va(18.7,4)
    r=g.evaluate("()=>({J:window.J.map(x=>x), g:J.g||0})"); g.evaluate("()=>{J.length=0}"); g.evaluate("NOVA.aller('/projets/')"); g.wait_for_function("()=>document.querySelector('#page').dataset.page==='projets'",timeout=90000); g.wait_for_timeout(7000); r2=g.evaluate("()=>window.J.map(x=>x)")
    g.evaluate("()=>{J.length=0}"); g.evaluate("NOVA.lire('nounou')"); g.wait_for_timeout(2500); g.keyboard.press('Escape'); g.wait_for_timeout(1500); r3=g.evaluate("()=>window.J.map(x=>x)")
    from collections import Counter
    f=lambda L:' '.join(f'{k}×{n}' if n>1 else k for k,n in Counter(x[0] for x in L if not x[0].startswith('geste')).items())
    print('##',nom); print(' accueil :',f(r['J']),'| gouttes',r['g'],'| gestes',sum(x[0].startswith('geste') for x in r['J'])); print(' lumières de la nef :',[(x[0],x[1],x[2]) for x in r['J'] if x[0].startswith('contact')]); print(' vers Projets :',f(r2)); print(' film ouvert puis fermé :',f(r3)); print(' erreurs',err[:3]); b.close()
