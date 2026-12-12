#!/usr/bin/env python3
# Baut game.js aus src/*.js (in Dateinamen-Reihenfolge, einfach hintereinander) und zieht die Versionsnummer
# (const BUILD in src/22_loading.js) in index.html und sw.js nach. Nach jeder Änderung in src/ einmal ausführen:
#   python3 tools/build.py
import glob,re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
parts=sorted(glob.glob('src/*.js'))
js=''.join(open(p).read() for p in parts)
b=re.search(r"const BUILD='([\d.]+)'",js).group(1)
open('game.js','w').write(js)
h=open('index.html').read(); h=re.sub(r'(style\.css|game\.js)\?v=[\d.]+',r'\1?v='+b,h); open('index.html','w').write(h)
s=open('sw.js').read(); s=re.sub(r"VERSION='turbo-arena-v[\d-]+'","VERSION='turbo-arena-v"+b.replace('.','-')+"'",s); s=re.sub(r"((?:style\.css|game\.js))\?v=[\d.]+",r'\1?v='+b,s); open('sw.js','w').write(s)
print('game.js',len(js),'Bytes aus',len(parts),'Dateien, BUILD',b)
