# Prépare la copie privée à regarder : mêmes fichiers, liens complets, sans mesure d'audience.
import os,re,shutil,glob
D='/home/claude/work/apercu'; shutil.rmtree(D,ignore_errors=True); shutil.copytree('site',D,ignore=shutil.ignore_patterns('robots.txt','sitemap.xml','404.html','avant-apres.mp4','avant-apres.jpg','transition.mp4','transition.jpg','motion.mp4','motion.jpg'))
for f in glob.glob(D+'/**/*.html',recursive=True):
    h=open(f).read(); h=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>','',h); h=re.sub(r'<script defer src="https://cloud\.umami[^>]*></script>','',h); h=re.sub(r'<script type="application/ld\+json"[\s\S]*?</script>','',h); h=re.sub(r'<meta name="robots"[^>]*>','',h)
    h=re.sub(r'href="((?:\.\.?/)+(?:[a-z/-]+/)?)(#[^"]*)?"',lambda m:f'href="{m[1]}index.html{m[2] or ""}"',h); h=h.replace("location.replace(m[h])","location.replace(m[h].replace('/#','/index.html#').replace(/\\/$/,'/index.html'))"); open(f,'w').write(h)
print(sum(len(q) for _,_,q in os.walk(D)))
