// node tests/bench.js [page] [frames]  -> JS cost per frame (step / render), draw calls, triangles, hot functions.
// Deterministic: the AI drives the player too, fixed 1/60 s steps, same workload for every build.
const {chromium}=require('playwright');const page=process.argv[2]||'',frames=+(process.argv[3]||900);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:956,height:440},deviceScaleFactor:1});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__auto=true});
await p.goto('http://localhost:8765/'+page,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
await p.waitForTimeout(9000);
const cdp=await ctx.newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
await p.evaluate(()=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05;const o=G.racers.find(r=>!r.me);G.st.ai=Object.assign({},o.ai);
  window.__norender=false;for(let k=0;k<30;k++){G.step(1/60);G.render(1/60,k/60)}});
await cdp.send('Profiler.start');
const res=await p.evaluate(async frames=>{const G=window.__G,R=G.R;R.info.autoReset=false;let ts=0,tr=0,calls=0,tris=0,mxS=0,mxR=0,worst=[];
  for(let k=0;k<frames;k++){const t0=performance.now();G.step(1/60);const t1=performance.now();R.info.reset();G.render(1/60,.5+k/60);const t2=performance.now();
    ts+=t1-t0;tr+=t2-t1;mxS=Math.max(mxS,t1-t0);mxR=Math.max(mxR,t2-t1);calls+=R.info.render.calls;tris+=R.info.render.triangles;if(t2-t1>60)worst.push([k,G.st.idx,Math.round(t2-t1)]);
    if(k%60===59)await new Promise(r=>setTimeout(r,0))}
  return {step_ms:+(ts/frames).toFixed(3),render_ms:+(tr/frames).toFixed(2),maxStep:+mxS.toFixed(1),maxRender:+mxR.toFixed(0),calls:Math.round(calls/frames),tris:Math.round(tris/frames),progs:R.info.programs.length,tex:R.info.memory.textures,idx:G.st.idx,lap:G.st.lap,worst:worst.slice(0,25)}},frames);
const {profile}=await cdp.send('Profiler.stop');
const self={};const dt=profile.timeDeltas,ids=profile.samples,byId={};for(const n of profile.nodes)byId[n.id]=n;
for(let i=0;i<ids.length;i++){const n=byId[ids[i]],f=n.callFrame;const k=(f.functionName||'(anon)')+' '+(f.url.split('/').pop()||'')+':'+f.lineNumber;self[k]=(self[k]||0)+dt[i]/1000}
console.log(JSON.stringify(res));
console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,28).map(e=>(e[1]/frames).toFixed(3)+' ms/frame  '+e[0]).join('\n'));
await b.close()})();
