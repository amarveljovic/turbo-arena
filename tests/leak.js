// node tests/leak.js [page] [races=6]
// Restart check (v18): the AI drives all twelve vehicles through full three-lap races, one after the other through restart()
// ("Nochmal fahren"). After every restart the scene is counted before the race begins: objects, geometries, textures, shader programs.
// A racer keeps a few parts for good once an item needed them: the effect meshes (shield shell, bubble, cushion, decoy figure, boost
// flame, comet, hammer; at most one per racer and kind) and the small model of each item kind he has held in his hand (r.hands, at most
// one per racer and item kind). Those are named and bounded. Anything else that is still in the scene after a restart is a leak.
// The drawing itself is switched off while the races run (the game's own per-frame code still runs every step, so every lazily
// built object appears); one real picture is drawn after each restart so the renderer's own counters are up to date.
// Also checked: the fireworks start exactly once per race, and nothing of them is visible after a restart.
const {chromium}=require('playwright');const PAGE=process.argv[2]||'',RACES=+(process.argv[3]||6);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:478,height:220},deviceScaleFactor:1})).newPage();const errs=[];
p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__auto=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+PAGE,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready||window.__G.BOOT.left<=0,null,{timeout:110000});
await p.waitForFunction(()=>!window.__map||!window.__map.busy,null,{timeout:110000}).catch(()=>{});await p.waitForTimeout(1500);
const res=await p.evaluate(async RACES=>{const G=window.__G,R=G.R,S=G.S,real=R.render;
  function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  if(G.QA)G.QA.done=true;window.__norender=false;
  const size=o=>{let n=0;o.traverse(()=>n++);return n};
  const KINDS=['shellM','bubM','cushM','holo','flm','comet','hamMesh'];
  const label=()=>{const m=new Map();G.racers.forEach(r=>{KINDS.forEach(k=>{if(r[k]&&r[k].uuid)m.set(r[k].uuid,k)});for(const k in r.hands||{})m.set(r.hands[k].uuid,'hand')});return m};
  const count=()=>({obj:size(S),geo:R.info.memory.geometries,tex:R.info.memory.textures,prog:R.info.programs.length});
  const all=()=>{const m=new Set();S.traverse(o=>m.add(o.uuid));return m};
  const where=o=>{const a=[];for(let q=o.parent;q&&q!==S&&a.length<3;q=q.parent)a.push(q.name||q.type);return a.join(' < ')||'Szene'};
  const out=[];let t=0,before=null;
  for(let race=0;race<RACES;race++){Math.random=rng(20261212+race);window.__seed=777+race;
    if(race===0){G.reset();document.getElementById('start').classList.remove('on');G.RACE.wait=false}else G.restart();
    G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);
    R.render=real;for(let k=0;k<2;k++)G.render(1/60,t);
    const c=count(),now=all(),lab=label(),kept={},oth={};
    // every object that was not there after the previous restart: counted at the root of its new subtree
    if(before)S.traverse(o=>{if(before.has(o.uuid)||(o.parent&&o.parent!==S&&!before.has(o.parent.uuid)))return;const n=size(o),k=lab.get(o.uuid);
      if(k){kept[k]=(kept[k]||0)+1;kept.objects=(kept.objects||0)+n}else{const key=(o.name||o.type)+' in '+where(o);oth[key]=oth[key]||[0,0];oth[key][0]++;oth[key][1]+=n}});
    const other=Object.entries(oth).map(([k,v])=>v[0]+'x '+k+' ('+v[1]+' Objekte)');
    const fwVisible=!!(window.__fw&&window.__fw.mesh&&window.__fw.mesh.visible),fw0=window.__fw?window.__fw.count||0:0;
    before=now;R.render=()=>{};let f=0;
    while(!G.st.fin&&f<60*200){G.step(1/60);t+=1/60;f++;G.render(1/60,t)}
    // the result card and the finish sparks follow 1.6 s later: let them come before the next restart
    for(let k=0;k<150;k++){G.step(1/60);t+=1/60;G.render(1/60,t)}
    out.push({race:race+1,afterRestart:c,newKept:kept,newOther:other,fwVisibleAfterRestart:fwVisible,fwStarts:(window.__fw?window.__fw.count||0:0)-fw0,
      atFinish:size(S),secs:+(f/60).toFixed(1),place:G.st.place,fin:G.st.fin,perRacerMax:KINDS.map(k=>k+' '+G.racers.filter(r=>r[k]).length).join(', ')+', hand '+G.racers.reduce((n,r)=>n+Object.keys(r.hands||{}).length,0)+' (höchstens '+G.racers.length+' x Item-Arten)'})}
  R.render=real;return out},RACES);
let ok=!errs.length;
for(const r of res){const a=r.afterRestart;const good=r.fin&&r.fwStarts===1&&!r.fwVisibleAfterRestart&&r.newOther.length===0;ok=ok&&good;
  console.log('Rennen',r.race,good?'OK ':'FEHLER','| nach Neustart: Objekte',a.obj,'Geometrien',a.geo,'Texturen',a.tex,'Programme',a.prog,
    '| neu und bleibend seit dem letzten Neustart:',JSON.stringify(r.newKept),r.newOther.length?'UNBEKANNT '+r.newOther.join(' '):'',
    '| im Ziel nach',r.secs,'s Platz',r.place,'Objekte',r.atFinish,'| Feuerwerk-Starts',r.fwStarts)}
const L=res[res.length-1];console.log('Bleibende Teile der Fahrer am Ende (Effektteile höchstens 12 je Art):',L.perRacerMax);
// growth must come only from the named per-racer parts: the object count after a restart minus those parts stays the same
const base=res.map((r,i)=>r.afterRestart.obj-res.slice(0,i+1).reduce((s,q)=>s+(q.newKept.objects||0),0));
const flat=base.every(v=>v===base[0]);ok=ok&&flat;console.log('Objekte ohne die benannten, begrenzten Teile der Fahrer:',base.join(', '),flat?'(gleich: kein Leck)':'(WÄCHST)');
const gf=res.slice(-2).map(r=>r.afterRestart.geo),tf=res.slice(-2).map(r=>r.afterRestart.tex),pf=res.slice(-2).map(r=>r.afterRestart.prog);
console.log('Geometrien letzte zwei Neustarts:',gf.join(' -> '),'| Texturen',tf.join(' -> '),'| Programme',pf.join(' -> '));
console.log(ok?'NEUSTART BESTANDEN':'NEUSTART NICHT BESTANDEN');await b.close()})();
