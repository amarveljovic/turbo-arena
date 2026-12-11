// Abnahmefahrt (acceptance drive): fresh page load, rocket start, boost pad on the straight, right drift with counter-steer to the
// outer item box, drift turbo, tunnel - rampart - bell bridge, boost pad - final ramp with a trick, three laps, and a second race at once.
// The player is driven by scripted inputs where the brief names a manoeuvre, by the game's own AI line elsewhere.
//   node accept.js <out.json> [renderEvery=0] [page]
const {chromium}=require('playwright');const fs=require('fs');const out=process.argv[2]||'/tmp/out/accept.json',every=+(process.argv[3]||0);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:956,height:440},hasTouch:true,isMobile:true})).newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text().slice(0,200))});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
const t0=Date.now();await p.goto('http://localhost:8765/'+(process.argv[4]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
const boot=await p.evaluate(()=>({build:document.body.innerText.match(/v\d+\.\d+[^\s]*/)?.[0]||null,btn:document.getElementById('startBtn').textContent,ready:window.__G.BOOT.ready}));
console.log('loaded in',Date.now()-t0,'ms',JSON.stringify(boot));
// the real start button (fresh open): starts audio, hides the start card
{const q=await p.evaluate(()=>{const r=document.getElementById('startBtn').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});await p.touchscreen.tap(q[0],q[1]);await p.waitForTimeout(150)}   // a real finger tap: the page switches to touch mode, the touch areas are active
const runRace=race=>p.evaluate(async({every,race})=>{const G=window.__G,dt=1/60,$=id=>document.getElementById(id);const races=[];
 const lineSteer=tgt=>{const st=G.st,lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));let ff=0;
   if(st.dDir){const ia=G.idw(st.idx+4),a=G.TG[G.idw(ia-6)],b=G.TG[G.idw(ia+6)];const k=Math.abs((a.x*b.z-a.z*b.x)/7.2),D=G.DR;const same=k>=1/D.mid?(k-1/D.mid)/(1/D.tight-1/D.mid):(k-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
   return Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20};
 {
  const st=G.st,R=G.racers,I=G.inp;st.ai=Object.assign({},R.find(r=>!r.me).ai);window.__auto=false;I.steer=0;I.gas=false;I.drift=false;
  const ev=[],tr=[];let rocket=false,t=0,f=0,phase='count',driftT0=0,prev={air:false,boost:0,item:null,roll:0,hit:0,lap:1,dDir:0,stun:0},airT=0,trickAsk=0,wall=0,lapT=[],bend={},jumps=[],pads=[],itemsGot=[],itemsUsed=[],maxSpd=0,stuns=0;
  const log=(k,o)=>ev.push(Object.assign({t:+t.toFixed(2),lap:st.lap,idx:st.idx,k},o||{}));
  while(t<260){
   // ---- inputs
   const idx=st.idx,lap=st.lap;let auto=false;I.gas=true;I.drift=false;I.steer=0;
   if(!G.RACE.go){I.gas=G.RACE.cd<=1.95;phase='count';rocket=G.RACE.charge}
   else if(lap===1&&idx>G.N-80){I.steer=lineSteer(G.latOf(st)>0?2.8:-3.2)}                    // off the grid, straight ahead
   else if(lap===1&&idx<96){I.steer=lineSteer(6)}                                                   // onto the boost pad of the start straight (lateral 6)
   else if(lap===1&&idx<118){I.steer=lineSteer(6)}
   else if(lap===1&&idx<200){I.steer=lineSteer(4)}
   else if(lap===1&&idx<640&&phase!=='bendDone'){                                                   // right drift, counter-steer to the outer box (lateral 11.2), then inside
     if(phase!=='bend'){phase='bend';driftT0=t;log('driftStart',{lat:+G.latOf(st).toFixed(1),spd:+st.spd.toFixed(1)})}
     const e=t-driftT0;I.drift=true;I.steer=e<.12?-.6:lineSteer(idx<428?11.2:-8);if(st.lvl&&!bend['lvl'+st.lvl])bend['lvl'+st.lvl]=+(e).toFixed(2);if(e>.5&&!st.dDir&&st.stun<=0&&!bend.lost){bend.lost=+e.toFixed(2)}}
   else if(lap===1&&phase==='bend'){phase='bendDone';log('driftRelease',Object.assign({lat:+G.latOf(st).toFixed(1)},bend))}
   else if(idx>=2046&&idx<2190){I.steer=lineSteer(-7.4);                                              // boost pad (2104) -> final ramp (2128): tap drift in the air = trick
     if(st.air&&trickAsk<3){I.drift=true;trickAsk++}}
   else auto=true;
   if(!(idx>=2046&&idx<2190))trickAsk=0;
   window.__auto=auto;
   // items: in scripted sections use them on the next straight; the AI uses its own
   if(!auto&&st.item&&st.roll<=0&&G.RACE.go&&!st.dDir&&st.stun<=0&&st.ground&&(idx<200||idx>2046)){G.useItem(st)}
   G.step(dt);t+=dt;f++;if(every&&f%every===0){window.__norender=false;G.render(every*dt,t);window.__norender=true}
   // ---- observations
   if(G.RACE.go){
    if(prev.boost<=0&&st.boost>0)log('boost',{b:+st.boost.toFixed(2),soft:!!st.bSoft,col:st.bCol,spd:+st.spd.toFixed(1)});
    if(st.air&&!prev.air){airT=0}if(st.air)airT+=dt;if(!st.air&&prev.air&&airT>.2){jumps.push({lap:st.lap,idx:st.idx,air:+airT.toFixed(2),trick:!!st.trickDone||st.boost>0,boost:+st.boost.toFixed(2)});log('land',{air:+airT.toFixed(2),boost:+st.boost.toFixed(2)})}
    if(st.roll>0&&prev.roll<=0){itemsGot.push(st.idx);log('box',{lat:+G.latOf(st).toFixed(1)})}
    if(prev.item&&!st.item&&st.roll<=0){itemsUsed.push(prev.item);log('use',{item:prev.item})}
    if(st.hit>.28&&prev.hit<=.28){const pushed=st.stun>0||st.recover>0||st.invert>0||st.push>0||(G.RACE&&G.RACE.rain>0);if(!pushed)wall++;log(pushed?'wallHit':'wall',{lat:+G.latOf(st).toFixed(1),spd:+st.spd.toFixed(1)})}   // a slide into the wall after an item hit is not a driving error
    if(st.stun>0&&prev.stun<=0){stuns++;log('stun',{type:st.stunType})}
    if(st.lap!==prev.lap){lapT.push(+st.laps[st.laps.length-1].toFixed(2));log('lap',{time:lapT[lapT.length-1],place:st.place})}
    maxSpd=Math.max(maxSpd,st.spd);
    if(f%6===0&&race===1&&st.lap===1)tr.push([+t.toFixed(2),st.idx,+G.latOf(st).toFixed(2),+st.spd.toFixed(1),+st.boost.toFixed(2),st.air?1:0,st.dDir,st.lvl||0,+(st.y||0).toFixed(2)]);
    prev={air:st.air,boost:st.boost,item:st.roll<=0?st.item:null,roll:st.roll,hit:st.hit||0,lap:st.lap,dDir:st.dDir,stun:st.stun}}
   if(st.fin&&R.every(r=>r.fin||r.me))break;if(st.fin&&t>st.tot+12)break;
   if(f%300===0)await new Promise(r=>setTimeout(r,0))}
  // let the result card come up
  for(let k=0;k<90;k++){G.step(dt)}await new Promise(r=>setTimeout(r,1900));
  races.push({race,rocket,t:+t.toFixed(1),fin:!!st.fin,place:st.place,total:+(st.tot||0).toFixed(2),laps:st.laps.map(x=>+x.toFixed(2)),best:st.laps.length?+Math.min(...st.laps).toFixed(2):null,wall,stuns,maxSpd:+maxSpd.toFixed(1),bend,jumps,itemsGot,itemsUsed,
    card:$('res').classList.contains('on'),order:G.standings().map(r=>r.name),ev,tr})}
 // state after "Nochmal" would be checked by race 2 itself; final sanity of the scene
 return{races,traps:G.traps.length,drones:G.drones.length,balls:G.balls.length,started:!document.getElementById('start').classList.contains('on'),touch:document.body.classList.contains('touch')}},{every,race});
// race 1, then a real finger tap on "Nochmal fahren" on the result card (phone size, touch areas active), then race 2 at once
const r1=await runRace(1);
const tap=await p.evaluate(()=>{const r=document.getElementById('again').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=document.elementFromPoint(x,y);return{x,y,top:top&&top.id,inView:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,touch:document.body.classList.contains('touch')}});
await p.touchscreen.tap(tap.x,tap.y);await p.waitForTimeout(200);
tap.restarted=await p.evaluate(()=>{const G=window.__G;return !G.RACE.fin&&!document.getElementById('res').classList.contains('on')&&G.st.lap===1&&G.RACE.t===0});
console.log('"Nochmal fahren": touch mode',tap.touch,'button on screen',tap.inView,'finger reaches',tap.top,'second race started by the tap',tap.restarted);
const r2=await runRace(2);const res={races:[r1.races[0],r2.races[0]],traps:r2.traps,drones:r2.drones,balls:r2.balls,again:tap};
fs.writeFileSync(out,JSON.stringify(res));
for(const r of res.races){console.log('race',r.race,'rocket',r.rocket,'fin',r.fin,'place',r.place,'total',r.total,'laps',JSON.stringify(r.laps),'wall',r.wall,'stuns',r.stuns,'maxSpd',r.maxSpd,'card',r.card);console.log('  bend',JSON.stringify(r.bend),'jumps',JSON.stringify(r.jumps));console.log('  boxes at',JSON.stringify(r.itemsGot),'used',JSON.stringify(r.itemsUsed));
  console.log('  events:',r.ev.filter(e=>['boost','driftStart','driftRelease','wall','stun','lap'].includes(e.k)).map(e=>e.t+'s L'+e.lap+' i'+e.idx+' '+e.k+(e.k==='boost'?'('+e.b+(e.soft?',start':'')+')':e.k==='lap'?'('+e.time+' P'+e.place+')':e.k==='stun'?'('+e.type+')':'')).join(' | '))}
const ok=!errs.length&&tap.touch&&tap.inView&&tap.restarted&&res.races.every(r=>r.fin&&r.card&&r.wall===0);console.log('errors',errs.length,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:2)})();
