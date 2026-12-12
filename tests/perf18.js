// node tests/perf18.js [label] [page] [races] [renderEvery] [viewW] [viewH] [tier]
// v18 measuring race: the AI drives all twelve vehicles (seeded) for full three-lap races, fixed 1/60 s steps.
// Every rendered frame is timed including a one-pixel read-back (forces the picture to be finished) (SwiftShader draws on the CPU: the numbers compare builds and places,
// they are never iPhone values). Reported per reference place of the v18 brief (01 Stadiontor ... 08 Feuerwerk; garden 02 and stand 03 share one bend):
// typical frame (p50), slow frames (p95, max), draw calls and triangles; then the slowest single frames, everything the
// renderer had to build after the start (shader programs, textures, geometries: each a possible hitch on a phone), and
// the object counts at the end of every race (a second race must not grow them).
const {chromium}=require('playwright');const fs=require('fs');
const label=process.argv[2]||'run',PAGE=process.argv[3]||'',RACES=+(process.argv[4]||1),EVERY=+(process.argv[5]||2),VW=+(process.argv[6]||478),VH=+(process.argv[7]||220),TIER=+(process.argv[8]||0);
const SECT=[['01+09 Stadiontor',20,215],['   Anfahrt Stadionkurve',215,280],['02+03 Garten und Tribuene',280,680],['04 Werkstatt-Eingang',680,800],['05 Werkstatttunnel',800,1000],['06 Aussenmauer',1000,1170],['   Wall/Obere Linie',1170,1580],['07 Glockenbogen',1580,1790],['   Abfahrt',1790,1925],['08 Schloesser/Feuerwerk',1925,2200],['   Schlusskurve/Start',2200,2520]];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__auto=true});
await p.goto('http://localhost:8765/'+PAGE,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready||window.__G.BOOT.left<=0,null,{timeout:110000});
// the streamed map models (after the start screen is ready) belong to the picture: wait for them
await p.waitForFunction(()=>!window.__map||!window.__map.busy,null,{timeout:110000}).catch(()=>{});await p.waitForTimeout(1500);
const res=await p.evaluate(async({tier,RACES,EVERY})=>{const G=window.__G,R=G.R,gl=R.getContext();
  function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  window.__noqa=true;if(G.QA)G.QA.done=true;if(G.setTier)G.setTier(tier);R.info.autoReset=false;
  const names=()=>R.info.programs.map(q=>(q.name||String(q.cacheKey).replace(/\s+/g,' ').slice(0,90))+'#'+q.id);
  const count=()=>{let n=0,vis=0;G.S&&G.S.traverse(o=>{n++;if(o.visible)vis++});return {obj:n,geo:R.info.memory.geometries,tex:R.info.memory.textures,prog:R.info.programs.length}};
  const races=[];let t=0;const px=new Uint8Array(4);
  for(let race=0;race<RACES;race++){Math.random=rng(20261212+race);window.__seed=777+race;
    if(race===0){G.reset();document.getElementById('start').classList.remove('on');G.RACE.wait=false}else G.restart();
    const rival=G.racers.find(r=>!r.me);G.st.ai=Object.assign({},rival.ai);window.__norender=false;
    for(let k=0;k<3;k++){R.info.reset();G.render(1/60,t)}
    let seen=new Set(names()),pg=seen.size,tx=R.info.memory.textures,ge=R.info.memory.geometries;const fr=[],ev=[];let f=0,acc=0;const fw0=window.__fw?window.__fw.count||0:0;let fwc=fw0;
    while(!G.st.fin&&f<60*200){const t0=performance.now();G.step(1/60);acc+=performance.now()-t0;t+=1/60;f++;
      if(window.__fw&&(window.__fw.count||0)!==fwc){fwc=window.__fw.count;ev.push('t='+G.RACE.t.toFixed(1)+' Runde '+G.st.lap+' idx '+G.st.idx+': Feuerwerk gestartet (Start '+(fwc-fw0)+' in diesem Rennen)')}
      if(f%EVERY===0){const st=G.st,t1=performance.now();R.info.reset();G.render(EVERY/60,t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const dt=performance.now()-t1;
        fr.push([G.RACE.go?+G.RACE.t.toFixed(2):-1,st.idx,st.lap,+acc.toFixed(2),+dt.toFixed(2),R.info.render.calls,R.info.render.triangles]);acc=0;
        if(R.info.programs.length!==pg){const nw=names().filter(n=>!seen.has(n));nw.forEach(n=>seen.add(n));ev.push('t='+G.RACE.t.toFixed(1)+' Runde '+st.lap+' idx '+st.idx+': +Programm '+nw.join(' | '));pg=R.info.programs.length}
        if(R.info.memory.textures>tx){ev.push('t='+G.RACE.t.toFixed(1)+' Runde '+st.lap+' idx '+st.idx+': +'+(R.info.memory.textures-tx)+' Textur');tx=R.info.memory.textures}
        if(R.info.memory.geometries>ge+3){ev.push('t='+G.RACE.t.toFixed(1)+' Runde '+st.lap+' idx '+st.idx+': +'+(R.info.memory.geometries-ge)+' Geometrien');ge=R.info.memory.geometries}}
      if(f%60===0)await new Promise(r=>setTimeout(r,0))}
    races.push({fr,ev,end:count(),fin:G.st.fin,finT:G.st.finT,place:G.st.place,fw:window.__fw?{starts:(window.__fw.count||0)-fw0,sichtbarAmEnde:!!(window.__fw.mesh&&window.__fw.mesh.visible)}:null})}
  return {races,canvas:R.domElement.width+'x'+R.domElement.height}},{tier:TIER,RACES,EVERY});
const out=['Messrennen '+label+' · 12 Fahrer · 3 Runden · Stufe '+TIER+' · Bild '+res.canvas+' · jedes '+EVERY+'. Bild gezeichnet (SwiftShader, nur Vergleichswerte)'];
res.races.forEach((rc,ri)=>{const go=rc.fr.filter(f=>f[0]>=0);out.push('','Rennen '+(ri+1)+': Ziel '+(rc.fin?'nach '+rc.finT.toFixed(1)+' s, Platz '+rc.place:'NICHT erreicht')+' · Objekte '+rc.end.obj+' · Geometrien '+rc.end.geo+' · Texturen '+rc.end.tex+' · Programme '+rc.end.prog);
  const row=(a,name)=>{if(!a.length)return name.padEnd(26)+' -';const d=a.map(f=>f[4]).sort((x,y)=>x-y),n=d.length,q=v=>d[Math.min(n-1,Math.floor(n*v))],av=k=>a.reduce((s,f)=>s+f[k],0)/n,mx=k=>a.reduce((s,f)=>Math.max(s,f[k]),0);
    return name.padEnd(26)+' Bilder '+String(n).padStart(5)+' | Zeichnen p50 '+q(.5).toFixed(1).padStart(6)+' p95 '+q(.95).toFixed(1).padStart(6)+' max '+d[n-1].toFixed(0).padStart(4)+' ms | Rechnen '+(av(3)/EVERY).toFixed(2)+' ms | Aufrufe '+String(Math.round(av(5))).padStart(4)+' (max '+mx(5)+') | Dreiecke '+String(Math.round(av(6)/1000)).padStart(5)+'k (max '+Math.round(mx(6)/1000)+'k)'};
  out.push(row(go,'ganzes Rennen'),row(go.filter(f=>f[0]<4),'Start (erste 4 s)'));
  for(const [n,a,b2] of SECT)out.push(row(go.filter(f=>f[1]>=a&&f[1]<b2),n));
  out.push(row(go.filter(f=>f[2]===3&&f[1]>=1925&&f[1]<2200),'08 nur Runde 3'));
  out.push('langsamste Bilder: '+go.map(f=>[f[4],f[1],f[2],f[0]]).sort((x,y)=>y[0]-x[0]).slice(0,8).map(w=>w[0].toFixed(0)+' ms (Runde '+w[2]+', idx '+w[1]+', t '+w[3]+')').join(', '));
  out.push('nach dem Start (neu Gebautes, Feuerwerk): '+(rc.ev.length?'\n  '+rc.ev.join('\n  '):'nichts'));
  if(rc.fw)out.push('Feuerwerk: '+JSON.stringify(rc.fw))});
console.log(out.join('\n'));fs.mkdirSync('/tmp/res',{recursive:true});fs.writeFileSync('/tmp/res/perf18_'+label+'.json',JSON.stringify(res));fs.writeFileSync('/tmp/res/perf18_'+label+'.txt',out.join('\n')+'\n');
await b.close()})();
