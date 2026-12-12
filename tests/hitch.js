// node tests/hitch.js [laps] [renderEvery] [page]
// Runs an AI race (AI also drives the player) and reports every moment after the start at which the renderer had to
// build a new shader program or create a new texture/geometry: each of those is a possible freeze on a phone.
const {chromium}=require('playwright');const laps=+(process.argv[2]||1),every=+(process.argv[3]||3);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:400,height:190},deviceScaleFactor:1});const p=await ctx.newPage();
p.on('pageerror',e=>{console.log('ERR',e.message)});p.on('console',m=>{if(m.type()==='log')console.log(m.text())});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__auto=true});
await p.goto('http://localhost:8765/'+(process.argv[4]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.left<=0,null,{timeout:110000});
const out=await p.evaluate(async({laps,every})=>{const G=window.__G,R=G.R;window.__norender=false;
  for(let k=0;k<4;k++)G.render(1/60,k/60); // a few normal frames, then the game's own warm-up
  if(G.BOOT&&!G.BOOT.ready){document.getElementById('startBtn');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,50))))}
  const boot=G.BOOT?G.BOOT.ready:null;
  document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05;const o=G.racers.find(r=>!r.me);G.st.ai=Object.assign({},o.ai);
  const names=()=>R.info.programs.map(q=>(q.name||String(q.cacheKey).replace(/\s+/g,' ').slice(0,160))+'#'+q.id);let seen=new Set(names()),pg=seen.size,tx=R.info.memory.textures,ge=R.info.memory.geometries;const ev=[];let f=0,rend=0;const t0=performance.now();
  while(G.st.lap<=laps&&f<laps*3600){G.step(1/60);f++;if(f%every===0){G.render(1/60,f/60);rend++;
      if(R.info.programs.length!==pg){const nw=names().filter(n=>!seen.has(n));nw.forEach(n=>seen.add(n));ev.push('t='+G.RACE.t.toFixed(1)+' idx='+G.st.idx+' +programs '+nw.join(','));pg=R.info.programs.length}
      if(R.info.memory.textures>tx){ev.push('t='+G.RACE.t.toFixed(1)+' idx='+G.st.idx+' +textures '+(R.info.memory.textures-tx));tx=R.info.memory.textures}
      if(R.info.memory.geometries>ge+3){ev.push('t='+G.RACE.t.toFixed(1)+' idx='+G.st.idx+' +geometries '+(R.info.memory.geometries-ge));ge=R.info.memory.geometries}}
    if(f%120===0)await new Promise(r=>setTimeout(r,0))}
  return {boot,frames:f,renders:rend,lap:G.st.lap,programs:pg,textures:tx,secs:Math.round((performance.now()-t0)/1000),events:ev}},{laps,every});
console.log(JSON.stringify(out,null,1));await b.close()})();
