# builds a test copy of the game with a hook exposing internals
import sys,os,shutil
src=sys.argv[1]; out='/tmp/harness/site'; root=sys.argv[2] if len(sys.argv)>2 else os.path.dirname(src)
os.makedirs(out,exist_ok=True)
for d in ['vendor','assets','icons']:
    p=os.path.join(out,d)
    if os.path.islink(p): os.unlink(p)
    os.symlink(os.path.join(root,d),p)
h=open(src).read()
hook="window.__G={get st(){return st},racers,RACE,inp,drive,step,at,P,NL,TG,N,LEN,SEC,W,WL,KB,latOf,idw,DR,LV,reset,restart,render:typeof render!=='undefined'?render:null,yawAt,EL,cam,R,comp,CAM,progOf,PADK,padSet,$,BOOT:typeof BOOT!=='undefined'?BOOT:null,PERF:typeof PERF!=='undefined'?PERF:null,QA:typeof QA!=='undefined'?QA:null,S:typeof S!=='undefined'?S:null,perfReport:typeof perfReport!=='undefined'?perfReport:null,setTier:typeof setTier!=='undefined'?setTier:null};\nif(!window.__noloop)requestAnimationFrame(loop);\n}\n</script>"
assert h.count("requestAnimationFrame(loop);\n}\n</script>")==1
h=h.replace("requestAnimationFrame(loop);\n}\n</script>",hook)
# autopilot for benchmarks: window.__auto=true lets the AI drive the player's vehicle too
ap='racers.map(r=>r.me?pc:aiCtl(r,dt))'
if ap in h: h=h.replace(ap,'racers.map(r=>r.me&&!window.__auto?pc:aiCtl(r,dt))')
open(out+'/index.html','w').write(h)
m=h.replace('[-x*S,z*S,y]','[x*S,z*S,y]');assert m!=h;open(out+'/mirror.html','w').write(m)
print('ok')
