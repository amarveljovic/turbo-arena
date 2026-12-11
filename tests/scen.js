// node tests/scen.js [label] [tier] [viewW] [viewH] [page]
// Phase-0 measuring drive: the AI drives the player (seeded) from the start lights to the end of the bell bridge, fixed 1/60 s steps.
// Per frame: simulation time (step), render time incl. gl.finish (SwiftShader draws on the CPU, so this is a stand-in for
// GPU load: it shows RELATIVE costs between builds and quality steps, never iPhone values), draw calls, triangles.
// Reported per situation: Start (first 4 s with all twelve riders), Stadionkurve, Tunnel bis Glockenbrücke,
// plus the frames around the first item use, the first entry into the tunnel and frames with many particles.
const {chromium}=require('playwright');const fs=require('fs');
const label=process.argv[2]||'run',tier=+(process.argv[3]||0),VW=+(process.argv[4]||478),VH=+(process.argv[5]||220),PAGE=process.argv[6]||'';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__auto=true});
await p.goto('http://localhost:8765/'+PAGE,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready||window.__G.BOOT.left<=0,null,{timeout:110000});await p.waitForTimeout(1500);
const res=await p.evaluate(async({tier})=>{const G=window.__G,R=G.R,gl=R.getContext();
  function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  window.__noqa=true;if(G.QA)G.QA.done=true;if(G.setTier)G.setTier(tier);if(G.setPR&&G.TIERS)0;
  Math.random=rng(20261211);G.reset();const rival=G.racers.find(r=>!r.me);G.st.ai=Object.assign({},rival.ai);
  document.getElementById('start').classList.remove('on');G.RACE.wait=false;window.__norender=false;R.info.autoReset=false;
  const S=G.SEC,fr=[];let firstItem=-1,firstTun=-1,firstDrift=-1,k=0,t=0;const multi=[];const origUse=G.useItem;
  while(k<60*80){const st=G.st;const hadItem=st.item,hadD=st.dDir,stun0=G.racers.map(r=>r.stun>0);
    const t0=performance.now();G.step(1/60);const t1=performance.now();R.info.reset();G.render(1/60,t);gl.finish();const t2=performance.now();t+=1/60;
    if(firstItem<0&&hadItem&&!st.item)firstItem=fr.length;
    if(firstTun<0&&st.idx>=S.tun0&&st.idx<S.tun1)firstTun=fr.length;
    if(firstDrift<0&&!hadD&&st.dDir)firstDrift=fr.length;{const n=G.racers.filter((r,i)=>r.stun>0&&!stun0[i]).length;if(n>=2)multi.push(fr.length)}
    const live=(G.parts||[]).filter?0:0;
    fr.push([G.RACE.go?G.RACE.t:-1,st.idx,st.lap,t1-t0,t2-t1,R.info.render.calls,R.info.render.triangles]);
    if(G.RACE.go&&st.lap===1&&st.idx>=S.bridge1+20&&st.idx<S.bridge1+200)break;
    k++;if(k%30===0)await new Promise(r=>setTimeout(r,0))}
  return {fr,firstItem,firstTun,firstDrift,multi,progs:R.info.programs.length,canvas:R.domElement.width+'x'+R.domElement.height}},{tier});
const fr=res.fr;const S={tun0:790,tun1:995,bridge0:1630,bridge1:1785};
function stats(a,name){if(!a.length)return name+': -';const st=a.map(f=>f[3]),rd=a.map(f=>f[4]),tot=a.map(f=>f[3]+f[4]).sort((x,y)=>x-y),n=tot.length,avg=v=>v.reduce((x,y)=>x+y,0)/v.length,p=q=>tot[Math.min(n-1,Math.floor(n*q))];
  return name.padEnd(26)+' Bilder '+String(n).padStart(4)+' | Rechnen '+avg(st).toFixed(2)+' ms | Zeichnen '+avg(rd).toFixed(1)+' ms | gesamt p50 '+p(.5).toFixed(1)+' p95 '+p(.95).toFixed(1)+' max '+tot[n-1].toFixed(0)+' | Aufrufe '+Math.round(avg(a.map(f=>f[5])))+' | Dreiecke '+Math.round(avg(a.map(f=>f[6]))/1000)+'k'}
const go=fr.filter(f=>f[0]>=0);
const A=go.filter(f=>f[0]<4),B=go.filter(f=>f[0]>=4&&f[1]>=150&&f[1]<700),C=go.filter(f=>f[1]>=S.tun0-90&&f[1]<S.bridge1);
const around=i=>i<0?[]:fr.slice(Math.max(0,i-2),i+6);
const out=['Messfahrt '+label+' · Stufe '+tier+' · Bild '+res.canvas+' · Programme '+res.progs,stats(A,'1 Start (12 Fahrer)'),stats(B,'2 Stadionkurve'),stats(C,'3 Tunnel bis Glockenbrücke'),
  stats(around(res.firstItem),'erstes Item (±Bilder)'),stats(around(res.firstTun),'Tunneleinfahrt (±Bilder)'),stats(around(res.firstDrift),'erster Drift (±Bilder)'),stats(res.multi.flatMap(i=>around(i)),'mehrere Treffer zugleich ('+res.multi.length+'x)'),
  'längste Bilder: '+go.map((f,i)=>[f[3]+f[4],f[1],f[0]]).sort((a,b)=>b[0]-a[0]).slice(0,6).map(w=>w[0].toFixed(0)+'ms@idx'+w[1]+'/t'+w[2].toFixed(1)).join(', ')].join('\n');
console.log(out);fs.mkdirSync('/tmp/res',{recursive:true});fs.writeFileSync('/tmp/res/scen_'+label+'.json',JSON.stringify(res));fs.writeFileSync('/tmp/res/scen_'+label+'.txt',out+'\n');
await b.close()})();
