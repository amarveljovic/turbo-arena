# builds a test copy of the game with a hook exposing internals
#   python3 tests/mk.py <index.html> [assetRoot] [outFile]
# without outFile: /tmp/harness/site/index.html (+ mirror.html, track mirrored) with vendor/assets/icons linked from assetRoot
# with outFile:    only the hooked page is written there (e.g. bench_v137.html next to the real index.html)
import sys,os
src=sys.argv[1]; out='/tmp/harness/site'; root=sys.argv[2] if len(sys.argv)>2 and sys.argv[2] else os.path.dirname(os.path.abspath(src))
outfile=sys.argv[3] if len(sys.argv)>3 else None
h=open(src).read()
# seit v18.4 liegt der Code in game.js und die Gestaltung in style.css: fuer die Testkopie wieder in die Seite einsetzen
import re
_d=os.path.dirname(os.path.abspath(src))
# seit v26 wählt ein kleines Startskript die Spieldatei der Strecke: index.html = Kronenring, <strecke>.html = jede weitere Strecke
page=re.sub(r'(?s)<script id="boot">.*?</script>|<script type="module" src="game\.js[^"]*"></script>',lambda m:'@@GAME@@',h)
page=re.sub(r'<link rel="stylesheet" href="style\.css[^"]*">',lambda m:'<style>\n'+open(os.path.join(_d,'style.css')).read()+'</style>',page)
HOOK=("{const o=window.__G;window.__G={get st(){return st},GUARD:typeof GUARD!=='undefined'?GUARD:null,aheadOf,X16,passCurse:typeof passCurse!=='undefined'?passCurse:null,drawItem,CER,PICK,ceStart,chooseRider,choosePart,PARTS,RIDERS,VEHICLES,WHEELS,statsOf,RFR,garageOpen,garagePick,garageClose,TRACK,racers,RACE,inp,drive,step,at,P,NL,TG,N,LEN,SEC,W,WL,KB,WF:typeof WF!=='undefined'?WF:null,GRASS:typeof GRASS!=='undefined'?GRASS:null,latOf,idw,DR,LV,reset,restart,render:typeof render!=='undefined'?render:null,yawAt,EL,cam,R,comp,CAM,progOf,PADK,padSet,stickShow:typeof stickShow!=='undefined'?stickShow:null,$,"
 "makeEngine:typeof makeEngine!=='undefined'?makeEngine:null,makeSfx:typeof makeSfx!=='undefined'?makeSfx:null,audio:typeof audio!=='undefined'?audio:null,sound:typeof sound!=='undefined'?sound:null,sfx:typeof sfx!=='undefined'?sfx:null,"
 "get AC(){return typeof AC!=='undefined'?AC:null},get SFX(){return typeof SFX!=='undefined'?SFX:null},get ENG(){return typeof ENG!=='undefined'?ENG:null},ELS:typeof ELS!=='undefined'?ELS:null,MAX:typeof MAX!=='undefined'?MAX:null,"
 "useItem:typeof useItem!=='undefined'?useItem:null,critters:typeof critters!=='undefined'?critters:null,boxes:typeof boxes!=='undefined'?boxes:null,giveItem:typeof giveItem!=='undefined'?giveItem:null,hitRacer:typeof hitRacer!=='undefined'?hitRacer:null,standings:typeof standings!=='undefined'?standings:null,ITEMS:typeof ITEMS!=='undefined'?ITEMS:null,hudItem:typeof hudItem!=='undefined'?hudItem:null,"
 "X16:typeof X16!=='undefined'?X16:null,grant:typeof grant!=='undefined'?grant:null,hudItem:typeof hudItem!=='undefined'?hudItem:null,promote:typeof promote!=='undefined'?promote:null,HANG:typeof HANG!=='undefined'?HANG:null,behindOf:typeof behindOf!=='undefined'?behindOf:null,ICON3:typeof ICON3!=='undefined'?ICON3:null,WT:typeof WT!=='undefined'?WT:null,IG:typeof IG!=='undefined'?IG:null,setAuto:typeof setAuto!=='undefined'?setAuto:null,get AUTOGAS(){return typeof AUTOGAS!=='undefined'?AUTOGAS:null},GUARD:typeof GUARD!=='undefined'?GUARD:null,startFall:typeof startFall!=='undefined'?startFall:null,decoyHit:typeof decoyHit!==\'undefined\'?decoyHit:null,MM:typeof MM!=='undefined'?MM:null,"
 "traps:typeof traps!=='undefined'?traps:null,drones:typeof drones!=='undefined'?drones:null,makeSfx,DUR,fairPlace,hudIncoming,incArr,balls:typeof balls!=='undefined'?balls:null,bombBlow,"
 "finish:typeof finish!=='undefined'?finish:null,fillResults:typeof fillResults!=='undefined'?fillResults:null,gfxApply:typeof gfxApply!=='undefined'?gfxApply:null,"
 "MSH:typeof MSH!=='undefined'?MSH:null,gems:typeof gems!=='undefined'?gems:null,IKEYS:typeof IKEYS!=='undefined'?IKEYS:null,drawItemT:typeof drawItem!=='undefined'?drawItem:null,SAVE:typeof SAVE!=='undefined'?SAVE:null,respawn:typeof respawn!=='undefined'?respawn:null,GFX:typeof GFX!=='undefined'?GFX:null,TIERS:typeof TIERS!=='undefined'?TIERS:null,"
 "bakeStatic:typeof bakeStatic!=='undefined'?bakeStatic:null,CROWD:typeof CROWD!=='undefined'?CROWD:null,GARD:typeof GARD!=='undefined'?GARD:null,BOOT:typeof BOOT!=='undefined'?BOOT:null,PERF:typeof PERF!=='undefined'?PERF:null,QA:typeof QA!=='undefined'?QA:null,S:typeof S!=='undefined'?S:null,BELL:typeof BELL!=='undefined'?BELL:null,MECH:typeof MECH!=='undefined'?MECH:null,KIT:typeof KIT!=='undefined'?KIT:null,perfReport:typeof perfReport!=='undefined'?perfReport:null,setTier:typeof setTier!=='undefined'?setTier:null,THREE,rampH,edgePush:typeof edgePush!=='undefined'?edgePush:null,EDGE:typeof EDGE!=='undefined'?EDGE:null,FAHR:typeof FAHR!=='undefined'?FAHR:null,UNTERGRUND:typeof UNTERGRUND!=='undefined'?UNTERGRUND:null,LADUNG:typeof LADUNG!=='undefined'?LADUNG:null,BOOST:typeof BOOST!=='undefined'?BOOST:null,STATS:typeof STATS!=='undefined'?STATS:null,GEWICHT:typeof GEWICHT!=='undefined'?GEWICHT:null,PHYS:typeof PHYS!=='undefined'?PHYS:null};"
 "if(o)for(const k of Object.getOwnPropertyNames(o))if(!(k in window.__G))Object.defineProperty(window.__G,k,Object.getOwnPropertyDescriptor(o,k))}\n")
def hooked(game):
    """Die Seite mit eingesetztem Spiel und den Testhaken."""
    h=page.replace('@@GAME@@','<script type="module">\n'+open(os.path.join(_d,game)).read()+'</script>')
    hook=HOOK
    if 'bench.js' not in h: hook+="if(/[?&]bench=/.test(location.search))import('./bench.js').catch(()=>{});\n"
    hook+="if(!window.__noloop)requestAnimationFrame(loop);\n}\n</script>"
    assert h.count("requestAnimationFrame(loop);\n}\n</script>")==1
    h=h.replace("requestAnimationFrame(loop);\n}\n</script>",hook)
    # autopilot for benchmarks: window.__auto=true lets the AI drive the player's vehicle too (newer builds have this built in)
    ap='racers.map(r=>r.me?pc:aiCtl(r,dt))'
    if ap in h: h=h.replace(ap,'racers.map(r=>r.me&&!window.__auto?pc:aiCtl(r,dt))')
    # older builds: let a benchmark switch the automatic quality steps off
    if 'window.__noqa' not in h and 'function quality(raw){' in h: h=h.replace('function quality(raw){','function quality(raw){if(window.__noqa)return;')
    # sound taps for recorded clips: a test can listen to every one-shot the game plays (window.__sfxTap / window.__elTap)
    s1="const sfx=(n,...a)=>{if(AC&&SFX&&!muted)SFX[n](AC.currentTime,...a)};"
    if s1 in h: h=h.replace(s1,"const sfx=(n,...a)=>{if(window.__sfxTap)window.__sfxTap(n,a);if(AC&&SFX&&!muted)SFX[n](AC.currentTime,...a)};")
    s2="function elPlay(n,v=.7){if(!AC||muted||!ELS[n])return false;"
    if s2 in h: h=h.replace(s2,"function elPlay(n,v=.7){if(window.__elTap)return window.__elTap(n,v);if(!AC||muted||!ELS[n])return false;")
    s3="const beep=(f,d,v)=>{if(AC&&!muted)ENG.beep(AC.currentTime,f,d,v)};"
    if s3 in h: h=h.replace(s3,"const beep=(f,d,v)=>{if(window.__beepTap)return window.__beepTap(f,d,v);if(AC&&!muted)ENG.beep(AC.currentTime,f,d,v)};")
    return h
if outfile:
    open(outfile,'w').write(hooked('game.js')); print('ok',outfile); sys.exit()
os.makedirs(out,exist_ok=True)
for d in ['vendor','assets','icons']:
    p=os.path.join(out,d)
    if os.path.islink(p): os.unlink(p)
    os.symlink(os.path.join(root,d),p)
for f in ['bench.js']:
    p=os.path.join(out,f)
    if os.path.islink(p) or os.path.exists(p): os.unlink(p)
    if os.path.exists(os.path.join(root,f)): os.symlink(os.path.join(root,f),p)
h=hooked('game.js')
open(out+'/index.html','w').write(h)
for f in sorted(os.listdir(_d)):
    if re.fullmatch(r'game-[a-z]+\.js',f): open(out+'/'+f[5:-3]+'.html','w').write(hooked(f))
m=h.replace('[-x*S,z*S,y]','[x*S,z*S,y]');assert m!=h;open(out+'/mirror.html','w').write(m)
print('ok')
