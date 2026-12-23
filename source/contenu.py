# Écrit les pages (FR et EN) à partir d'un seul contenu, et src/projets.json pour le lieu 3D.
import json,re,os,html
V4='tetes/'; VER='20'; S='site/' if os.path.isdir('site') else '../'
L=lambda fr,en:dict(fr=fr,en=en)
IA,CL=L('Campagne IA','AI campaign'),L('Clip','Music video')
sk=lambda n:[f'media/beymen-ski/{i:02d}' for i in range(1,n+1)]
P=[
 dict(id='oakley',t='Oakley × Meta',mot='OAKLEY',cat=1,court=IA,type=L('Spec ad · Film IA','Spec ad · AI film'),role=L('Création IA, VFX, montage, sound design et motion design','AI creation, VFX, editing, sound design and motion design'),liv=L('Film 16:9 et 9:16, motion design du logo, stills 4K','16:9 and 9:16 film, logo motion design, 4K stills'),dur=28.75,film='media/oakley/film.mp4',aff='media/oakley/film.jpg',
   im=['media/oakley/400mm-subject.jpg','media/oakley/macro-prizm-led.jpg','media/oakley/rain-world-onevision.jpg','media/oakley/unettes-sable-logo.jpg','media/oakley/end-oakley-meta.jpg']),
 dict(id='beymen-ski',t='Beymen Ski',mot='BEYMEN SKI',cat=1,court=L('Campagne','Campaign'),type=L('Campagne · Film IA et stills','Campaign · AI film and stills'),client='Beymen.com',role=L('Création IA, blocking 3D, montage et motion design du logo','AI creation, 3D blocking, editing and logo motion design'),liv=L('Film de 48 s, versions courtes, 11 stills','48 s film, short cuts, 11 stills'),dur=48.38,film='media/beymen-ski/film.mp4',aff='media/beymen-ski/film.jpg',im=[f'media/beymen-ski/{i:02d}-1920.jpg' for i in (3,1,5,4,7,2,6,8,10,9,11)]),
 dict(id='beymen',t='Beymen Home & Decor',mot='BEYMEN HOME',cat=1,court=L('Campagne','Campaign'),type=L('Campagne · Film IA et stills','Campaign · AI film and stills'),client='Beymen.com',role=L('Création IA, blocking 3D, montage et motion design du logo','AI creation, 3D blocking, editing and logo motion design'),liv=L('Film long et 3 films courts en 16:9, 1:1 et 9:16, 12 stills','Long film and 3 short films in 16:9, 1:1 and 9:16, 12 stills'),dur=27.75,film='media/beymen/film.mp4',aff='media/beymen/film.jpg',im=[f'media/beymen/{i:02d}-1920.jpg' for i in range(1,13)]),
 dict(id='loewe',t='LOEWE',mot='LOEWE',cat=1,court=IA,type=L('Spec ad · Stills et film IA','Spec ad · AI stills and film'),role=L('Création IA, stills et film','AI creation, stills and film'),liv=L('5 stills 16:9, film 16:9','5 stills 16:9, 16:9 film'),dur=5.05,film='media/loewe/film.mp4',aff='media/loewe/film.jpg',im=[f'media/loewe/{i:02d}-1920.jpg' for i in range(1,6)]),
 dict(id='tea-storm',t='Tea Storm',mot='TEA STORM',cat=1,court=IA,type=L('Spec ad · Stills IA','Spec ad · AI stills'),marque='Louis Vuitton',role=L('Stills IA','AI stills'),liv=L('10 stills 16:9','10 stills, 16:9'),aff='assets/teastorm/03-1600.jpg',im=['assets/teastorm/00-2400.jpg']+[f'assets/teastorm/{i:02d}-1600.jpg' for i in range(1,10)]),
 dict(id='nounou',t='NOUNOU',mot='NOUNOU',cat=0,artiste='Gambino La MG',court=CL,type=CL,role=L('VFX, IA et SFX','VFX, AI and SFX'),real='Lyra Film',dur=25.28,film='media/full/nounou.mp4',aff='media/poster/nounou.jpg',ig='https://www.instagram.com/reel/DhGYZl0MMhh/'),
 # le clip a pris la place du teaser le 22/12/2026 (fichiers du teaser : media/full/wz.mp4, media/poster/wz.jpg). fic : nom des fichiers quand il n'est pas celui de l'adresse
 dict(id='wz',fic='lvev2',t='LVEV #2',mot='LVEV #2',cat=0,artiste='WZ',court=CL,type=CL,role=L('Montage, VFX, IA et SFX','Editing, VFX, AI and SFX'),real='Lyra Film',dur=36.17,film='media/full/lvev2.mp4',aff='media/poster/lvev2.jpg',ig='https://www.instagram.com/reel/DgiN67sN5GN/'),
 dict(id='deuss',t='9QUATRO',mot='9QUATRO',cat=0,artiste='Deuss',court=CL,type=CL,role=L('VFX','VFX'),real='Flux Recorder',dur=40.28,film='media/full/deuss.mp4',aff='media/poster/deuss.jpg',ig='https://www.instagram.com/reel/DgxqJkaNMWh/'),
 dict(id='bellodallas',t='ZORO',mot='ZORO',cat=0,artiste='Bello & Dallas',court=CL,type=CL,role=L('VFX','VFX'),real='Kespey',dur=13.44,film='media/full/bellodallas.mp4',aff='media/poster/bellodallas.jpg'),
 dict(id='crame',t='CRAMÉ',mot='CRAMÉ',cat=0,artiste='RR',court=CL,type=CL,role=L('Montage, VFX, IA et SFX','Editing, VFX, AI and SFX'),real='Lyra Film',dur=38.08,film='media/full/crame.mp4',aff='media/poster/crame.jpg',paires=['feu','police','pont']),
 dict(id='ndrangetha',t='NDRANGETHA',mot='THABITI',cat=0,artiste='Thabiti',court=CL,type=CL,role=L('Montage, VFX, IA et SFX','Editing, VFX, AI and SFX'),real='Lyra Film',dur=35.0,film='media/full/ndrangetha.mp4',aff='media/poster/ndrangetha.jpg',ig='https://www.instagram.com/reel/Dcyn_7qtQiD/'),
 dict(id='killcam',t='KILLCAM',mot='KILLCAM',cat=0,artiste='King Kifla',court=CL,type=CL,role=L('Montage et VFX','Editing and VFX'),real='Lyra Film',dur=29.8,film='media/full/killcam.mp4',aff='media/poster/killcam.jpg',ig='https://www.instagram.com/reel/DaQpBznNIB9/'),
 dict(id='back',t='BACK',mot='BACK',cat=0,artiste='LP2.0',court=CL,type=CL,role=L('Montage et VFX','Editing and VFX'),real='Lyra Film',dur=22.95,film='media/full/back.mp4',aff='media/poster/back.jpg',ig='https://www.instagram.com/reel/DWozdhSj1l3/'),
 dict(id='demandeashh',t='DEMANDEASHH',mot='SHEU',cat=0,artiste='Sheu',court=L('Teaser IA','AI teaser'),type=L('Teaser IA','AI teaser'),role=L('Teaser IA','AI teaser'),real='NOVA',dur=33.28,film='media/full/demandeashh.mp4',aff='media/poster/demandeashh.jpg',ig='https://www.instagram.com/reel/DaArXcHsMV4/'),
 dict(id='jamaiquaine',t='JAMAÏQUAINE IS DEAD',mot='LP KILLER',cat=0,artiste='LP Killer',court=CL,type=CL,role=L('VFX','VFX'),real='Lyra Film',dur=33.69,film='media/full/jamaiquaine.mp4',aff='media/poster/jamaiquaine.jpg',ig='https://www.instagram.com/reel/DTZaV9mDPdE/'),
]
BP={p['id']:p for p in P}
CLIENTS=[('Beymen.com','beymen-ski'),('Boub’Z',0),('Bello & Dallas','bellodallas'),('Mauvais Djo',0),('La Fouine',0),('Cheu-B',0),('Oboy',0),('Ghostkillertrack',0),('Sky',0),('Miami Yacine',0),('Gambino La MG','nounou'),('Thabiti','ndrangetha'),('Sheu','demandeashh'),('WZ','wz'),('Deuss','deuss'),('LP2.0','back')]
e=html.escape
U=dict(fr=dict(accueil='',projets='projets/',services='services/',studio='studio/',contact='contact/',mentions='mentions-legales/'),en=dict(accueil='en/',projets='en/projects/',services='en/services/',studio='en/studio/',contact='en/contact/',mentions='mentions-legales/'))
T=dict(
 film=L('Voir le film','Watch the film'),projet=L('Le projet','The project'),images=L('Les images','The images'),avap=L('L’avant / après','Before / after'),ecrire=L('Écrire au studio','Write to the studio'),demarrer=L('Démarrer un projet','Start a project'),
 role=L('Rôle','Role'),liv=L('Livrables','Deliverables'),dur=L('Durée','Duration'),real=L('Réalisation','Direction'),client=L('Client','Client'),marque=L('Marque','Brand'),artiste=L('Artiste','Artist'))
def main(la):
    t=lambda d:d[la] if isinstance(d,dict) else d; f=la=='fr'; x=lambda a,b:a if f else b
    def base(page): return '../'*U[la][page].count('/') or './'
    def lien(de,a,h=''): return base(de)+U[la][a]+h
    def meta(p): return ' · '.join(q for q in [t(p['court']),p.get('artiste')] if q)
    out={}
    # ---------------- accueil
    pg='accueil'; s=[]; A=lambda id,c,cl='',n='':s.append(f'<section class="a {cl}"{chr(32)+"id="+chr(34)+id+chr(34) if id[:5]=="etape" else ""} data-a="{id}"{chr(32)+"data-n="+chr(34)+n+chr(34) if n else ""}>{c}</section>')
    li=lambda *q:'<br>'.join(f'<span class="li">{m}</span>' for m in q); duo=lambda a,b:f'<span class="un">{a}</span> <span class="deux">{b}</span>'
    A('entree',f'''<h1 class="tour">{x(li("Campagnes IA","Effets visuels","Clips"),li("AI campaigns","Visual effects","Music videos"))}</h1>
<p class="intro">{x("Un studio indépendant à Liège, pour les marques, les agences et les artistes","An independent studio in Liège, Belgium, working with brands, agencies and artists")}</p><p class="indice" aria-hidden="true">{x("Défilez pour entrer","Scroll to go in")}</p>''',n=x('Entrée','Entrance'))
    for i in ['oakley','loewe','ndrangetha','beymen-ski','wz','crame']:
        p=BP[i]; A(i,f'''<h2>{e(p["t"])}</h2><p>{e(meta(p))}</p><p class="acts"><button type="button" class="b" data-film="{i}">{t(T["film"])}</button><a class="l" href="{lien(pg,"projets","#"+i)}">{t(T["projet"])}</a></p>
<img class="plat" src="{base(pg)}{p["aff"]}" alt="{e(p["t"])}" loading="lazy" width="1600" height="900">''')
    nom=lambda n,i:f'<li{f" data-c={chr(34)}{i}{chr(34)}" if i else ""}>'+(f'<button type="button" data-film="{i}">{e(n)}<small>{x("Voir","Watch")} {e(BP[i]["t"])}</small></button>' if i else f'<span>{e(n)}</span>')+'</li>'
    A('clients',f'''<h2>{x("Ils nous ont confié<br>leurs images","They trusted us<br>with their images")}</h2><ul class="roue">{"".join(nom(n,i) for n,i in CLIENTS)}</ul>''',n='Clients')
    A('garder',f'''<p class="dit">{x(duo("Tout le monde a accès à l’IA","Peu savent quoi en garder"),duo("Everyone has access to AI","Few know what to keep"))}</p>''',n=x('Notre idée','Our view'))
    A('oeil',f'''<h2 class="plat-t">{x("L’IA propose, l’œil décide","AI proposes, the eye decides")}</h2><p class="dit petit">{x("On garde la bonne image<br>et on la finit à la main","We keep the right image<br>and finish it by hand")}</p><p class="acts"><a class="l" href="{lien(pg,"services")}">{x("Voir les services","See our services")}</a></p>''',n=x('L’IA propose, l’œil décide','AI proposes, the eye decides'))
    A('fin',f'''<h2 class="grand">{x(duo("Vous avez l’idée","On en fait l’image"),duo("You bring the idea","We make the image"))}</h2><p>{x("Devis sous 48 h, et vous validez le storyboard avant la production","Quote within 48 hours, and you approve the storyboard before production")}</p><p class="acts"><a class="b" href="{lien(pg,"contact")}">{t(T["ecrire"])}</a><a class="l" href="{lien(pg,"projets")}">{x("Voir tous les projets","See all projects")}</a></p>{pied(la,base(pg),x)}''',n='Contact')
    out[pg]='\n'.join(s)
    # ---------------- projets
    pg='projets'; s=[]
    A('intro',f'''<h1>{x("Projets","Projects")}</h1><p class="intro">{x("Cinq campagnes et dix clips ou teasers, avec les films en entier","Five campaigns and ten music videos or teasers, with the full films")}</p><p class="indice" aria-hidden="true">{x("Défilez pour tourner","Scroll to turn")}</p>''')
    for p in P:
        d=[(T['client'],p.get('client')),(T['marque'],p.get('marque')),(T['artiste'],p.get('artiste')),(T['real'],p.get('real')),(T['role'],t(p['role'])),(T['liv'],t(p['liv']) if p.get('liv') else None)]
        if p.get('dur'): d.append((T['dur'],f'{round(p["dur"])} s'))
        dl=''.join(f'<div><dt>{t(k)}</dt><dd>{e(v)}</dd></div>' for k,v in d if v); ac=''
        if p.get('film'): ac+=f'<button type="button" class="b" data-film="{p["id"]}">{t(T["film"])}</button>'
        if p.get('im'): ac+=f'<a class="{"l" if p.get("film") else "b"}" href="#images-{p["id"]}">{t(T["images"])}</a>'
        if p.get('paires'): ac+=f'<a class="l" href="#images-{p["id"]}">{t(T["avap"])}</a>'
        if p.get('ig'): ac+=f'<a class="l" href="{p["ig"]}" target="_blank" rel="noopener noreferrer">Instagram</a>'
        im=''
        for k,u in enumerate(p.get('im',[])): im+=f'<li><img src="{base(pg)}{petit(u)}" alt="{e(p["t"])}, {x("image","image")} {k+1}" loading="lazy" width="960" height="540"></li>'
        for q in p.get('paires',[]): im+=f'<li><img src="{base(pg)}media/paires/{q}-brut.jpg" alt="{x("Plan brut","Raw shot")}" loading="lazy" width="1280" height="720"></li><li><img src="{base(pg)}media/paires/{q}-fini.jpg" alt="{x("Plan fini","Final shot")}" loading="lazy" width="1280" height="720"></li>'
        s.append(f'''<article class="a fiche" id="{p["id"]}" data-a="{p["id"]}"><p class="genre">{e(t(p["type"]))}</p><h2>{e(p["t"])}</h2><dl>{dl}</dl><p class="acts">{ac}</p><img class="plat" src="{base(pg)}{p["aff"]}" alt="{e(p["t"])}" loading="lazy" width="1600" height="900">{f'<ul class="images">{im}</ul>' if im else ''}</article>''')
    s.append(f'''<nav class="index" aria-label="{x("Liste des projets","Project list")}"><p>{x("Campagnes","Campaigns")}</p><ul>{"".join(f'<li><a href="#{p["id"]}">{e(p["t"])}</a></li>' for p in P if p["cat"])}</ul><p>{x("Clips","Music videos")}</p><ul>{"".join(f'<li><a href="#{p["id"]}">{e(p["t"])}</a></li>' for p in P if not p["cat"])}</ul></nav>''')
    out[pg]='\n'.join(s)
    # ---------------- services
    pg='services'; s=[]
    A('intro',f'''<h1>Services</h1><p class="intro">{x("L’IA nous fait gagner du temps sur la fabrication, et on garde la main sur le choix des images et la finition","AI saves us time on production, and we keep control of which images stay and how they are finished")}</p><p class="indice" aria-hidden="true">{x("Défilez pour avancer","Scroll to move forward")}</p>''')
    SV=[('campagnes-ia',L('Campagnes IA','AI campaigns'),L('Le film et les visuels de votre marque, générés par IA, puis montés et finis à la main','Your brand’s film and visuals, generated with AI, then edited and finished by hand'),L('Film de campagne, stills, motion design','Campaign film, stills, motion design'),('projets','#oakley',L('Voir les cinq campagnes','See all five campaigns')),'media/beymen-ski/01-960.jpg'),
     ('clips-vfx',L('Clips et VFX','Music videos and VFX'),L('Des effets en 3D et en IA, calés sur le morceau','3D and AI effects, timed to the track'),L('VFX, montage du clip, teasers','VFX, music video edit, teasers'),('projets','#crame',L('Voir ce clip en entier','Watch this video in full')),'media/paires/feu-fini.jpg')]
    for id,h,p,li,(a,hh,tx),im in SV: s.append(f'''<section class="a" id="{id}" data-a="{id}"><h2>{t(h)}</h2><p class="texte">{t(p)}</p><p class="genre">{t(li)}</p>{x('<p class="encours">À l’écran : <b>Oakley × Meta</b></p>','<p class="encours">On screen: <b>Oakley × Meta</b></p>') if id=='campagnes-ia' else x('<p class="encours">À l’écran : <b>CRAMÉ</b>, RR</p>','<p class="encours">On screen: <b>CRAMÉ</b>, RR</p>')}<p class="acts">{f'<a class="l" href="{lien(pg,a,hh)}">{t(tx)}</a>' if id=='campagnes-ia' else f'<button type="button" class="l" data-film="crame">{t(tx)}</button>'}</p><img class="plat" src="{base(pg)}{im}" alt="" loading="lazy" width="960" height="540"></section>''')
    TR=[(L('Avant','Before'),L('Direction artistique','Art direction'),L('Moodboard, storyboard et tests de look','Moodboard, storyboard and look tests')),(L('Pendant','During'),L('Production','Production'),L('Images générées, 3D, ou tournage avec une équipe partenaire quand le film le demande','Generated images, 3D, or a shoot with a partner crew when the film needs it')),(L('Après','After'),L('Postproduction','Post-production'),L('Montage, compositing et sound design','Editing, compositing and sound design'))]
    s.append(f'''<section class="a" id="autour" data-a="autour"><span id="direction-artistique"></span><span id="tournage"></span><span id="postproduction"></span><h2>{x("Tout le reste du film","The rest of the film")}</h2><dl class="trois">{"".join(f'<div><dt>{t(k)}</dt><dd><b>{t(h)}</b>{t(p)}</dd></div>' for k,h,p in TR)}</dl><p class="acts"><a class="l" href="{lien(pg,"contact")}">{x("En parler avec le studio","Talk to the studio")}</a></p><img class="plat" src="{base(pg)}media/entiers/planche.jpg" alt="" loading="lazy" width="1600" height="900"></section>''')
    A('deroule',f'''<h2 id="deroule">{x("Du brief à la livraison","From brief to delivery")}</h2><p class="texte">{x("Six étapes, et la production ne démarre qu’une fois le storyboard validé par vous","Six steps, and production only starts once you have approved the storyboard")}</p>''')
    ET=[(L('Brief','Brief'),L('Vous','You'),L('Vous nous écrivez l’idée et la date visée, une phrase suffit pour commencer','You write to us with the idea and the target date, one sentence is enough to begin')),(L('Devis','Quote'),'NOVA',L('Vous le recevez sous 48 h, avec le détail de ce qui est prévu','You get it within 48 hours, with the detail of what is planned')),(L('Storyboard','Storyboard'),L('Ensemble','Together'),L('On se met d’accord sur chaque plan avant de produire','We agree on every shot before producing')),(L('Production','Production'),'NOVA',L('IA, 3D, montage et son, avec un tournage si le film en a besoin','AI, 3D, editing and sound, with a shoot if the film needs one')),(L('Retours','Feedback'),L('Ensemble','Together'),L('Vous commentez la première version et on ajuste','You comment on the first cut and we adjust')),(L('Livraison','Delivery'),'NOVA',L('Vous recevez les fichiers finaux, prêts à diffuser','You receive the final files, ready to publish'))]
    s.append(f'<ol class="suivi" aria-label="{x("Les six étapes","The six steps")}">'+''.join(f'<li><a href="#etape{i+1}"><b>{t(h)}</b><span>{t(q)}</span></a></li>' for i,(h,q,p) in enumerate(ET))+'</ol>')
    for i,(h,q,p) in enumerate(ET): A(f'etape{i+1}',f'<p class="genre">{t(q)}</p><h3><span class="plat-n">{i+1} </span>{t(h)}</h3><p class="texte">{t(p)}</p>','etape')
    A('fin',f'''<h2 class="grand">{x("Un projet en tête ?","A project in mind?")}</h2><p>{x("Écrivez-nous une phrase, vous recevez un devis sous 48 h","Write us one sentence and you get a quote within 48 hours")}</p><p class="acts"><a class="b" href="{lien(pg,"contact")}">{t(T["ecrire"])}</a></p>{pied(la,base(pg),x)}''',n='Contact')
    out[pg]='\n'.join(s)
    # ---------------- studio
    pg='studio'; s=[]
    A('intro',f'''<h1>Studio</h1><p class="texte">{x("NOVA est un studio indépendant de Liège, on y fait des campagnes IA, des effets visuels et du montage pour des marques, des agences et des artistes en Belgique et en France","NOVA is an independent studio in Liège, Belgium, where we make AI campaigns, visual effects and edits for brands, agencies and artists in Belgium, France and beyond")}</p>''')
    A('oeil',f'''<h2 class="plat-t">{x("L’IA propose, l’œil décide","AI proposes, the eye decides")}</h2><p class="texte">{x("On explore avec l’IA et la 3D, puis on choisit et on finit chaque plan en compositing","We explore with AI and 3D, then choose and finish every shot in compositing")}</p>''',n=x('L’IA propose, l’œil décide','AI proposes, the eye decides'))
    A('mikail',f'''<h2>Mikail Yildirim</h2><p class="genre">{x("Co-founder, VFX, montage et sound design","Co-founder, VFX, editing and sound design")}</p><p class="texte bio">{x("<span>Je viens du clip musical</span><span>C’est là que j’ai appris le montage, les effets visuels et le son, au contact des artistes</span><span>Je suis autodidacte et j’aime garder la main sur toute la vidéo, du rythme jusqu’à l’ambiance</span><span>L’IA fait maintenant partie de ma pratique, je m’en sers pour imaginer et produire des projets plus ambitieux</span>","<span>I come from music videos</span><span>That is where I learned editing, visual effects and sound, working alongside artists</span><span>I am self-taught and I like to keep a hand on the whole video, from the rhythm to the mood</span><span>AI is now part of how I work, and I use it to imagine and produce more ambitious projects</span>")}</p>''','droite')
    A('adem',f'''<h2>Adem Yildirim</h2><p class="genre">{x("Co-founder, graphisme et photographie","Co-founder, graphic design and photography")}</p><p class="texte bio">{x("<span>Je suis architecte de formation</span><span>En parallèle, j’ai appris seul le graphisme et la photo, et j’ai travaillé pour YouTube, Twitch et des créateurs de contenu</span><span>De l’architecture, j’ai gardé la composition et le goût du détail</span><span>Aujourd’hui, je m’en sers dans des campagnes et des projets vidéo où la direction artistique compte beaucoup</span>","<span>I trained as an architect</span><span>Alongside that, I taught myself graphic design and photography, and I have worked for YouTube, Twitch and content creators</span><span>From architecture I kept composition and an eye for detail</span><span>I now use them in campaigns and video projects where art direction matters a lot</span>")}</p>''')
    A('fin',f'''<h2 class="grand">{x("Parlons de votre idée","Let’s talk about your idea")}</h2><p class="acts"><a class="b" href="{lien(pg,"contact")}">{t(T["ecrire"])}</a></p>{pied(la,base(pg),x)}''',n='Contact')
    out[pg]='\n'.join(s)
    # ---------------- contact
    pg='contact'; o=lambda l,k=0:''.join(f'<option{" selected" if i==k else ""}>{v}</option>' for i,v in enumerate(l))
    out[pg]=f'''<section class="a contact" data-a="contact"><h1>Contact</h1>
<form id="ecrire" novalidate aria-label="{x("Écrire au studio","Write to the studio")}"><p class="phrase">{x("Je m’appelle","My name is")} <input id="q-nom" type="text" autocomplete="name" placeholder="{x("votre nom","your name")}" size="9" aria-label="{x("Votre nom","Your name")}">{x("et je prépare","and I’m preparing")} <select id="q-type" aria-label="{x("Type de projet","Project type")}">{o(["une campagne IA","un clip","des VFX","de la postproduction","autre chose"] if f else ["an AI campaign","a music video","VFX","post-production","something else"])}</select>{x(", à livrer",", to deliver")} <select id="q-quand" aria-label="{x("Délai","Timing")}">{o(["ce mois-ci","dans 1 à 3 mois","sans date fixée"] if f else ["this month","in 1 to 3 months","with no fixed date"],1)}</select><br>{x("L’idée&nbsp;:","The idea:")} <input id="q-idee" type="text" placeholder="{x("en une phrase","in one sentence")}" size="14" aria-label="{x("Votre idée en une phrase","Your idea in one sentence")}"></p>
<p class="acts"><button class="b" type="submit">{x("Envoyer","Send")}</button><a class="l" href="https://ig.me/m/novaforvision" target="_blank" rel="noopener noreferrer">{x("Ou en DM Instagram","Or DM us on Instagram")}</a></p><p class="etat" id="q-etat" role="status"></p></form>
<dl class="coord"><div><dt>{x("E-mail","Email")}</dt><dd><a href="mailto:contact@novaforvision.com">contact@novaforvision.com</a> <button type="button" class="l" id="copier" data-ok="{x("Copié","Copied")}">{x("Copier","Copy")}</button></dd></div><div><dt>Instagram</dt><dd><a href="https://www.instagram.com/novaforvision/" target="_blank" rel="noopener noreferrer">@novaforvision</a></dd></div><div><dt>Studio</dt><dd>{x("Liège, Belgique","Liège, Belgium")}</dd></div><div><dt>{x("Devis","Quote")}</dt><dd>{x("Sous 48 h","Within 48 hours")}</dd></div></dl>{pied(la,base(pg),x)}</section>'''
    return out
def petit(u): return u.replace('-1920.jpg','-960.jpg')
def pied(la,b,x): return f'<p class="pied"><span>© 2026 NOVA FOR VISION</span><a href="{b}mentions-legales/">{x("Mentions légales","Legal notice")}</a><a href="https://www.instagram.com/novaforvision/" target="_blank" rel="noopener noreferrer">Instagram</a></p>'
def tete(fichier,la,base,page):
    h=open(V4+fichier).read(); h=h[h.index('<head>')+6:h.index('</head>')]; garde=[]
    for m in re.finditer(r'<title>.*?</title>|<meta [^>]*>|<link [^>]*>|<script defer src="https://cloud\.umami[^>]*></script>|<script type="application/ld\+json"[^>]*>[\s\S]*?</script>',h):
        q=m[0]
        if 'rel="stylesheet"' in q or 'rel="preload"' in q or 'viewport' in q or 'theme-color' in q: continue
        if q.startswith('<link') and re.search(r'href="/',q): q=q.replace('href="/',f'href="{base}')
        garde.append(q)
    t='\n'.join(garde)
    if page=='projets':
        t=t.replace('Beymen Home &amp; Decor, Oakley × Meta, LOEWE','Oakley × Meta, Beymen, LOEWE').replace('Beymen Home &amp; Decor, Oakley × Meta and LOEWE','Oakley × Meta, Beymen and LOEWE')
        m=re.search(r'(<script type="application/ld\+json" id="ld-films">)([\s\S]*?)(</script>)',t)
        if m:
            j=json.loads(m[2]); s=json.dumps(j,ensure_ascii=False)
            def cherche(o):
                if isinstance(o,list):
                    for i,q in enumerate(o):
                        c=json.dumps(q,ensure_ascii=False)
                        if 'media/beymen/film.mp4' in c and 'beymen-ski' not in s and c.count('contentUrl')==1:
                            n=json.loads(c.replace('media/beymen/film','media/beymen-ski/film').replace('Beymen Home & Decor','Beymen Ski').replace('#beymen','#beymen-ski'))
                            def fixe(d):
                                for k,v in list(d.items()):
                                    if k=='duration': d[k]='PT48S'
                                    if k=='uploadDate': d[k]='2026-12-22'
                                    if isinstance(v,dict): fixe(v)
                            fixe(n); o.insert(i,n); return True
                        if cherche(q): return True
                elif isinstance(o,dict):
                    for v in o.values():
                        if cherche(v): return True
                return False
            if cherche(j):
                def pos(o):
                    if isinstance(o,dict):
                        for v in o.values(): pos(v)
                    if isinstance(o,list):
                        for i,q in enumerate(o):
                            if isinstance(q,dict) and 'position' in q: q['position']=i+1
                            pos(q)
                pos(j); t=t.replace(m[2],json.dumps(j,ensure_ascii=False,separators=(',',':')))
    return t
SRC=dict(fr=dict(accueil='index.html',projets='projets/index.html',services='services/index.html',studio='studio/index.html',contact='contact/index.html'),en=dict(accueil='en/index.html',projets='en/projects/index.html',services='en/services/index.html',studio='en/studio/index.html',contact='en/contact/index.html'))
def ecrit():
    for la in('fr','en'):
        f=la=='fr'; x=lambda a,b:a if f else b; M=main(la); au='en' if f else 'fr'
        for page,corps in M.items():
            u=U[la][page]; b='../'*u.count('/') or './'; nav=''.join(f'<a href="{b}{U[la][k]}" data-p="{k}"{" aria-current=page" if k==page else ""}>{n}</a>' for k,n in [('projets',x('Projets','Projects')),('services','Services'),('studio','Studio'),('contact','Contact')])
            porte=f'<div id="porte"><button id="go" type="button" class="nu">{x("Entrer","Enter")}</button><button id="sans" type="button" class="nu">{x("Entrer sans le son","Enter without sound")}</button></div>' if page=='accueil' else ''
            doc=f'''<!doctype html>
<html lang="{la}" data-base="{b}" data-page="{page}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000000">
<script>{langue(la,b+U[au][page])}</script>
{tete(SRC[la][page],la,b,page).replace('<meta charset="utf-8">','')}
<link rel="preload" href="{b}polices/nova-titre.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{b}lieu/lieu.css?v={VER}">
<script>(function(){{var d=document.documentElement,n=false;try{{n=localStorage.getItem('nova-3d')==='non'}}catch(e){{}}if(!n&&window.WebGL2RenderingContext)d.classList.add('monde');{(ACC if f else ACC.replace("projets/'","projects/'").replace('projets/#','projects/#')) if page=="accueil" else ""}}})()</script>
<script defer src="{b}lieu/lieu.js?v={VER}"></script>
</head>
<body>
<a class="saut" href="#page">{x("Aller au contenu","Skip to content")}</a>
<canvas id="c" aria-hidden="true"></canvas>
<header id="haut"><a id="logo" href="{b}{U[la]["accueil"]}" data-p="accueil"><img src="{b}assets/nova-white.svg" alt="NOVA FOR VISION" width="112" height="28"></a><nav id="nav" aria-label="{x("Menu principal","Main menu")}">{nav}</nav><button id="son" type="button" class="nu" data-on="{x("Couper le son","Sound off")}" data-off="{x("Mettre le son","Sound on")}">{x("Mettre le son","Sound on")}</button><button id="menu" type="button" class="nu" aria-expanded="false" aria-controls="nav" data-on="{x("Fermer","Close")}" data-off="Menu">Menu</button></header>
<main id="page" tabindex="-1" data-page="{page}">
{corps}
</main>
<nav id="stops" aria-label="{x("Où vous êtes dans la page","Where you are on the page")}"></nav>
<div id="fil" aria-hidden="true"></div>
{porte}
<div id="lecteur" role="dialog" aria-modal="true" aria-label="{x("Lecteur","Player")}" hidden><video playsinline preload="none"></video><div class="cde"><button type="button" class="nu" data-c="lire" data-on="{x("Pause","Pause")}" data-off="{x("Lire","Play")}">{x("Pause","Pause")}</button><input type="range" min="0" max="1000" value="0" aria-label="{x("Avancement","Progress")}"><span class="tps">0:00</span><button type="button" class="nu" data-c="son" data-on="{x("Couper le son","Mute")}" data-off="{x("Mettre le son","Unmute")}">{x("Couper le son","Mute")}</button><button type="button" class="nu" data-c="plein">{x("Plein écran","Full screen")}</button></div><p class="titre"></p><button type="button" class="nu fermer" data-c="fermer">{x("Fermer","Close")}</button></div>
</body>
</html>
'''
            os.makedirs(S+''+u,exist_ok=True); open(S+''+u+'index.html','w').write(doc)
ACC="var m={contact:'contact/',studio:'studio/',campagnes:'projets/#oakley',projets:'projets/','clips-open':'projets/#wz','avant-apres':'projets/#images-crame',generique:'projets/'},h=location.hash.slice(1);if(m[h]&&!window.autre)location.replace(m[h]);"
# la langue suit le navigateur : le premier choix entre français et anglais, l'anglais pour tous les autres. ?lang=fr ou ?lang=en force une version. Les robots (Google) lisent chaque page telle quelle
def langue(la,vers): return "(function(){var n=navigator,l=n.languages&&n.languages.length?n.languages:[n.language||''],v=(/[?&]lang=(fr|en)\\b/.exec(location.search)||[])[1],i;if(/bot|crawl|spider|slurp|google|bing|lighthouse|inspection|facebookexternalhit/i.test(n.userAgent))return;for(i=0;!v&&i<l.length;i++)if(/^(fr|en)\\b/i.test(l[i]))v=l[i].slice(0,2).toLowerCase();if((v||'en')!=='"+la+"'){window.autre=1;location.replace('"+vers+"'+location.search+location.hash)}})()"
def simples():
    h=open(V4+'mentions-legales/index.html').read(); m=re.search(r'<main[^>]*>([\s\S]*?)</main>',h)[1]
    m=m.replace('<article class="legal wrap">','<article class="legal">'); m=re.sub(r'\s*<p class="label">.*?</p>','',m,1).replace('<h1 class="h2">','<h1>')
    m=re.sub(r'Pour ne pas rejouer l’intro à chaque page et garder le curseur en place, le site note deux informations dans la mémoire de session de votre navigateur\. Elles ne quittent jamais votre appareil et s’effacent','Pour ne pas rejouer l’entrée quand vous revenez de cette page, le site note une information dans la mémoire de session de votre navigateur. Elle ne quitte jamais votre appareil et s’efface',m)
    nav=lambda b:f'<header id="haut"><a id="logo" href="{b}"><img src="{b}assets/nova-white.svg" alt="NOVA FOR VISION" width="112" height="28"></a><nav id="nav" class="court" aria-label="Menu principal"><a href="{b}projets/">Projets</a><a href="{b}contact/">Contact</a></nav></header>'
    t=tete('mentions-legales/index.html','fr','../','mentions')
    os.makedirs(S+'mentions-legales',exist_ok=True); open(S+'mentions-legales/index.html','w').write(f'<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="theme-color" content="#050505">\n{t.replace(chr(60)+"meta charset="+chr(34)+"utf-8"+chr(34)+">","")}\n<link rel="stylesheet" href="../lieu/lieu.css?v={VER}">\n</head>\n<body>\n{nav("../")}\n<main id="page">{m}</main>\n</body>\n</html>\n')
    open(S+'404.html','w').write(f'<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="theme-color" content="#050505">\n<meta name="robots" content="noindex">\n<title>Page introuvable · NOVA FOR VISION</title>\n<link rel="icon" href="/favicon.ico">\n<link rel="stylesheet" href="/lieu/lieu.css?v={VER}">\n</head>\n<body>\n{nav("/")}\n<main id="page"><section class="a"><h1>Page introuvable</h1><p class="texte">La page demandée n’existe pas ou a changé d’adresse <span lang="en">(this page does not exist or has moved)</span></p><p class="acts"><a class="b" href="/">Revenir au site</a><a class="l" href="/en/" lang="en">English version</a></p></section></main>\n</body>\n</html>\n')
if __name__=='__main__':
    boucle=lambda i:f'media/entiers/{i}.mp4'; fic=lambda p:p.get('fic',p['id'])
    json.dump({p['id']:dict(t=p['t'],mot=p['mot'],cat=p['cat'],meta=p['court'],artiste=p.get('artiste'),film=p.get('film'),aff=p['aff'],dur=p.get('dur'),boucle=p['film'] if p['cat'] and p.get('film') else boucle(fic(p)),pause=f'media/entiers/{fic(p)}.jpg',im=p.get('im',[]),paires=p.get('paires',[])) for p in P},open('src/projets.json','w'),ensure_ascii=False,indent=0)
    ecrit(); simples(); print('pages écrites')
