#!/usr/bin/env python3
# Baut game.js aus den Bausteinen in src/<paket>/<datei>.js und zieht die Versionsnummer (const BUILD in
# src/game/loading.js) in index.html und sw.js nach. Nach jeder Änderung in src/ einmal ausführen:
#   python3 tools/build.py
# Die Dateien werden OHNE Umschreiben hintereinandergehängt (kein Bundler, kein Modulsystem): alle teilen sich
# einen Namensraum, die Reihenfolge unten ist die Reihenfolge im Spiel und darf nur bewusst geändert werden
# (Konstanten müssen vor ihrer ersten Ausführung im Datei-Strom stehen). Eine neue Datei muss hier eingetragen werden.
import re,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
# --- Reihenfolge: Paket/Datei (siehe CODEMAP.md und src/<paket>/README.md) ---
ORDER='''
core/imports core/base config/fahrwerte
world/sky_light track/track world/textures world/map_models world/kit world/rampart
world/crowd_fans world/stands world/tunnel world/bell_tower world/outer_wall
world/ramp_pads_ring world/trees_bande world/garden world/scenery gems/gem_meshes
render/static_batching vehicles/kaito vehicles/rivals fx/particles_fireworks
input/input audio/sound_engine audio/sfx_synth
items/catalog items/boxes items/meshes
characters/ayve_rig characters/face racers/racers vehicles/rider_rig characters/driver_split
racers/skin_apply racers/rider_choice game/loading game/state
input/item_button game/rules game/save world/critters hud/setup_map world/critters_model
hud/minimap game/raceflow items/hits gems/gems items/use items/effects items/slots ai/ai
guard/guard physics/walls_respawn physics/drive physics/step fx/hit_effects audio/engine_drive
hud/items_hud render/racer_frame render/render ui/screen_pause render/quality_perf
ui/rider_select ui/podium game/loop
'''.split()
HEAD='core/imports'   # die import-Zeilen; danach öffnet build.py den gemeinsamen Block "{" und schließt ihn am Ende
files=sorted(os.path.relpath(os.path.join(d,f),'src')[:-3] for d,_,fs in os.walk('src') for f in fs if f.endswith('.js'))
miss=[f for f in files if f not in ORDER]; gone=[f for f in ORDER if f not in files]
if miss or gone: sys.exit('build.py: ORDER und src/ passen nicht zusammen. Nicht eingetragen: %s, fehlt: %s'%(miss,gone))
if len(set(ORDER))!=len(ORDER): sys.exit('build.py: Datei doppelt in ORDER')
rd=lambda n:open('src/'+n+'.js').read()
js=rd(HEAD)+'{\n'+''.join(rd(n) for n in ORDER if n!=HEAD)+'}\n'
b=re.search(r"const BUILD='([\d.]+)'",js).group(1)
open('game.js','w').write(js)
h=open('index.html').read(); h=re.sub(r'(style\.css|game\.js)\?v=[\d.]+',r'\1?v='+b,h); open('index.html','w').write(h)
s=open('sw.js').read(); s=re.sub(r"VERSION='turbo-arena-v[\d-]+'","VERSION='turbo-arena-v"+b.replace('.','-')+"'",s); s=re.sub(r"((?:style\.css|game\.js))\?v=[\d.]+",r'\1?v='+b,s); open('sw.js','w').write(s)
print('game.js',len(js),'Bytes aus',len(ORDER),'Dateien in',len({n.split('/')[0] for n in ORDER}),'Paketen, BUILD',b)
