# Prépare la copie privée à regarder : mêmes fichiers, liens complets, sans mesure d'audience.
import os,re,shutil,glob
D='/home/claude/work/apercu'; shutil.rmtree(D,ignore_errors=True); shutil.copytree('site',D,ignore=shutil.ignore_patterns('robots.txt','sitemap.xml','404.html','avant-apres.mp4','avant-apres.jpg','transition.mp4','transition.jpg','motion.mp4','motion.jpg'))
for f in glob.glob(D+'/**/*.html',recursive=True):
    h=open(f).read(); h=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>','',h); h=re.sub(r'<script defer src="https://cloud\.umami[^>]*></script>','',h); h=re.sub(r'<script type="application/ld\+json"[\s\S]*?</script>','',h); h=re.sub(r'<meta name="robots"[^>]*>','',h)
    h=re.sub(r'href="((?:\.\.?/)+(?:[a-z/-]+/)?)(#[^"]*)?"',lambda m:f'href="{m[1]}index.html{m[2] or ""}"',h); h=h.replace("location.replace(m[h])","location.replace(m[h].replace('/#','/index.html#').replace(/\\/$/,'/index.html'))"); open(f,'w').write(h)
print(sum(len(q) for _,_,q in os.walk(D)))
# l'aperçu est limité à 256 Mio : les clips y sont en HEVC, et la version légère (avec le son) sert de secours. Le vrai site garde aussi les clips H.264 en pleine définition
import subprocess
for f in glob.glob(D+'/media/full/*.mp4'):
    l=f.replace('/full/','/entiers/'); subprocess.run(['ffmpeg','-v','error','-y','-i',l,'-i',f,'-map','0:v','-map','1:a','-c','copy','-movflags','+faststart','/tmp/l.mp4'],check=True); shutil.move('/tmp/l.mp4',l)
shutil.rmtree(D+'/media/full'); f=D+'/lieu/lieu.js'; j=open(f).read(); n=j.count('media/full/'); j=j.replace('media/full/','media/entiers/'); open(f,'w').write(j); print('secours',n)
