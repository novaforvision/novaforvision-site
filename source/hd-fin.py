# Après hd.sh : garde les versions HEVC qui valent le coup (au moins un cinquième de gagné), leur remet le son d'origine, et écrit la liste pour le site. python3 hd-fin.py
import os,subprocess,json,glob
M='site/media/'; S={}
for c in 'nounou lvev2 deuss ndrangetha crame jamaiquaine killcam back bellodallas demandeashh'.split(): S[c]=f'full/{c}.mp4'
for c in 'effets campagnes planche tea-storm'.split(): S[c]=f'entiers/{c}.mp4'
for c in 'beymen-ski beymen oakley loewe'.split(): S[c]=f'{c}/film.mp4'
L=[]; a0=b0=0
for c,f in S.items():
    h=f'{M}hd/{c}.mp4'
    if not os.path.exists(h): continue
    a,b=os.path.getsize(M+f),os.path.getsize(h)
    if b>a*.80: print(c,'gain trop faible',round(b/a,2)); os.remove(h); continue
    v=subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_type','-of','csv=p=0',h],capture_output=True,text=True).stdout.split(); s=subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_type','-of','csv=p=0',M+f],capture_output=True,text=True).stdout.split()
    if 'audio' in s and 'audio' not in v: subprocess.run(['ffmpeg','-v','error','-y','-i',h,'-i',M+f,'-map','0:v','-map','1:a','-c','copy','-tag:v','hvc1','-movflags','+faststart','/tmp/hd-son.mp4'],check=True); os.replace('/tmp/hd-son.mp4',h)
    L.append(c); a0+=a; b0+=os.path.getsize(h); print(c,round(a/1048576,1),'->',round(os.path.getsize(h)/1048576,1),'Mo')
json.dump(L,open('src/hd.json','w')); print(len(L),'films',round(a0/1048576),'->',round(b0/1048576),'Mo')
