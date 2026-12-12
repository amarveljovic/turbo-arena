// node tests/fw.js [page] [outDir]   castle fireworks of the last lap (v18, reference 08)
// Part 1 (fixed 1/60 s steps): the passage of the fireworks section in lap 1, in lap 2 (while every rival is already in lap 3),
// in an invalid lap 3 (half-way mark not passed) and in the valid lap 3; then a vehicle reset in the same race and a second
// passage, a restart, and the new race with its own lap 1 and lap 3. The show may start once per race, only from the valid
// lap 3 of the human player. With outDir, race-camera pictures of the show are written.
// Part 2 (the real game loop): the pause holds the show and "Weiter" lets it go on; the same for a trip to the background. FW_PART=2 runs only this part.
const {chromium}=require('playwright');const fs=require('fs');const PAGE=process.argv[2]||'',OUT=process.argv[3]||'';
const ARGS=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];let bad=0;const say=(ok,txt)=>{if(!ok)bad++;console.log((ok?'OK   ':'FAIL ')+txt)};
(async()=>{if(OUT)fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:ARGS});
const errs=[];if(process.env.FW_PART!=='2'){
const p=await (await b.newContext({viewport:{width:956,height:440},deviceScaleFactor:1,hasTouch:true,isMobile:true})).newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+PAGE,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});await p.waitForTimeout(600);
if(OUT)await p.waitForFunction(()=>!window.__map||!window.__map.busy,null,{timeout:180000}).catch(()=>console.log('map models not complete'));
await p.evaluate(()=>{const G=window.__G,dt=1/60,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));window.__T={t:30,
  // a race that is already running; the rivals wait far away (or run in lap 3 right through the section)
  begin(keep){if(!keep)G.reset();document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.RACE.t=30;G.racers.forEach(r=>r.go=true);window.__norender=!this.draw},
  put(i,lap,cp,rivLap){const st=G.st,q=G.at(i,0);Object.assign(st,{x:q.x,z:q.z,idx:i,spd:G.MAX,y:0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0,fall:false,lap,cp,prevPr:i/G.N});st.vh=st.h=G.yawAt(i);
    G.racers.forEach((r,k)=>{if(r.me)return;const j=G.idw(rivLap?i+10+k*6:i+700+k*20),qq=G.at(j,((k*5.3)%14)-7);Object.assign(r,{x:qq.x,z:qq.z,idx:j,pLat:undefined,spd:G.MAX*.9,lap:rivLap||1,cp:!!rivLap,prevPr:j/G.N});r.vh=r.h=G.yawAt(j)})},
  // drive in the middle of the road until the index is reached or the given show time has come
  run(toIdx,toShow,max=900){const st=G.st,F=window.__fw,c0=F.count||0,on0=F.t>=0;for(let n=0;n<max;n++){const he=wrap(st.vh-G.yawAt(st.idx+6));G.inp.steer=Math.max(-1,Math.min(1,(Math.max(-.3,Math.min(.3,-G.latOf(st)*.06))-he)*5));G.inp.gas=true;G.inp.drift=false;
      for(const r of G.racers)if(!r.me){r.item=null;r.roll=0}
      G.step(dt);this.t+=dt;G.render(dt,this.t);if(toShow!==undefined?F.t>=toShow||(F.t<0&&(on0||(F.count||0)>c0)):G.idw(st.idx-toIdx)<6)break}   // (a show that has ended also ends the wait)
    return {idx:st.idx,lap:st.lap,count:F.count||0,t:+F.t.toFixed(2),vis:F.mesh.visible,calls:G.R.info.render.calls}}}});
const ev=(f,a)=>p.evaluate(f,a);
// lap 1 and lap 2 (rivals already in lap 3): nothing may start
let r=await ev(()=>{const T=window.__T;T.begin();T.put(1880,1,true);return T.run(2090)});say(r.count===0&&!r.vis,'Runde 1: Durchfahrt bis idx '+r.idx+' ohne Feuerwerk');
r=await ev(()=>{const T=window.__T;T.put(1880,2,true,3);const a=T.run(2090);a.riv=window.__G.racers.filter(q=>!q.me&&q.lap===3).length;return a});say(r.count===0&&!r.vis,'Runde 2, alle '+r.riv+' Gegner schon in Runde 3 und durch den Abschnitt: kein Feuerwerk');
r=await ev(()=>{const T=window.__T;T.put(1880,3,false);return T.run(2090)});say(r.count===0&&!r.vis,'Runde 3 ohne gueltige Runde (Streckenmitte nicht passiert): kein Feuerwerk');
// the valid lap 3
r=await ev(()=>{const T=window.__T;T.draw=true;window.__norender=false;T.put(1880,3,true);const a=T.run(1924);a.before=window.__fw.count||0;const b=T.run(0,.02);b.before=a.before;return b});
say(r.before===0&&r.count===1&&r.vis,'Runde 3: Start genau einmal beim Ueberfahren von idx '+r.idx+' (vorher '+r.before+', danach '+r.count+')');
const info=await ev(()=>({n:window.__fw.n,end:+window.__fw.end.toFixed(2),cues:window.__fw.cues.map(c=>c[0])}));console.log('     Funken '+info.n+' in einem Objekt, Dauer '+info.end+' s, Klang bei '+info.cues.join(' / ')+' s');
for(const ts of (process.argv[4]?JSON.parse(process.argv[4]):[.75,1.15,1.62,1.95,2.4,3.0,3.6])){r=await ev(ts=>window.__T.run(0,ts),ts);if(OUT)await p.screenshot({path:OUT+'/fw_'+ts.toFixed(2)+'.png',animations:'disabled'});console.log('     Schau t='+r.t+' s bei idx '+r.idx+' · Zeichenaufrufe '+r.calls)}
// vehicle reset during the show (the Kronenwächter puts the vehicle back on the road), then a second passage of the section
r=await ev(()=>{const G=window.__G,T=window.__T,st=G.st;st.fall=true;st.fallT=0;let n=0;while(st.fall&&n++<400){G.step(1/60);T.t+=1/60;G.render(1/60,T.t)}const a=T.run(0,99,400);a.resp=st.respawns||0;return a});
say(r.count===1&&!r.vis&&r.resp>=1,'Fahrzeug-Reset waehrend der Schau (Ruecksetzer '+r.resp+'): kein zweiter Start, Schau endet (sichtbar '+r.vis+')');
r=await ev(()=>{const T=window.__T;T.put(1880,3,true);return T.run(2090)});say(r.count===1&&!r.vis,'zweite Durchfahrt im selben Rennen: bleibt bei einem Start');
// a new race: its own lap 1 without, its own lap 3 with the show; then a restart in the middle of the show and the race after it
r=await ev(()=>{const T=window.__T,c0=window.__fw.count;T.begin();T.put(1880,1,true);const a=T.run(2090);T.put(1880,3,true);const b=T.run(0,.6);return {l1:a.count-c0,l3:b.count-c0,vis:b.vis,t:b.t}});
say(r.l1===0&&r.l3===1&&r.vis,'neues Rennen: Runde 1 ohne, eigene Runde 3 mit Feuerwerk (Starts '+r.l1+' / '+r.l3+')');
r=await ev(()=>{const G=window.__G,F=window.__fw,mid=F.mesh.visible;G.restart();return {mid,t:F.t,vis:F.mesh.visible,flag:!!G.RACE.fw,lap:G.st.lap}});
say(r.mid&&r.t<0&&!r.vis&&!r.flag&&r.lap===1,'Neustart mitten in der Schau: Funken sofort aus, Rennen wieder in Runde '+r.lap);
r=await ev(()=>{const T=window.__T,c0=window.__fw.count;T.begin(true);T.put(1880,3,true);const b=T.run(2090);return {l3:b.count-c0,vis:b.vis}});
say(r.l3===1,'Rennen nach dem Neustart: wieder genau ein Start in Runde 3');
await p.close()}
// part 2: the real loop with the pause menu
const p2=await (await b.newContext({viewport:{width:478,height:220},deviceScaleFactor:1,hasTouch:true,isMobile:true})).newPage();p2.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p2.addInitScript(()=>{window.__noqa=true;window.__auto=true});
await p2.goto('http://localhost:8765/'+PAGE,{waitUntil:'load',timeout:120000});await p2.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:120000});
await p2.evaluate(()=>{const G=window.__G;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);document.getElementById('startBtn').click();G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);G.RACE.cd=.05});await p2.waitForFunction(()=>window.__G.RACE.go,null,{timeout:20000});
await p2.evaluate(()=>{const G=window.__G,st=G.st,q=G.at(1900,0);Object.assign(st,{ai:Object.assign({},G.racers.find(r=>!r.me).ai),x:q.x,z:q.z,idx:1900,spd:G.MAX,lap:3,cp:true,prevPr:1900/G.N,pLat:undefined});st.vh=st.h=G.yawAt(1900)});
await p2.waitForFunction(()=>window.__fw.t>.5,null,{timeout:20000});await p2.evaluate(()=>document.getElementById('pauseBtn').click());
const a=await p2.evaluate(()=>window.__fw.t);await p2.waitForTimeout(700);const c=await p2.evaluate(()=>({t:window.__fw.t,vis:window.__fw.mesh.visible,on:document.getElementById('pause').classList.contains('on')}));
say(c.on&&c.t===a&&c.vis,'Pause: Schau steht bei '+a.toFixed(2)+' s (nach 0,7 s Pause '+c.t.toFixed(2)+' s)');
await p2.evaluate(()=>document.getElementById('pResume').click());await p2.waitForTimeout(500);const d=await p2.evaluate(()=>({t:window.__fw.t,count:window.__fw.count}));
say((d.t>a||d.t<0)&&d.count===1,'Weiter: Schau laeuft weiter ('+d.t.toFixed(2)+' s), Starts '+d.count);
// to the background and back (the game pauses itself when the page is hidden): the show waits, nothing starts twice
await p2.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
const h1=await p2.evaluate(()=>window.__fw.t);await p2.waitForTimeout(600);
await p2.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))});await p2.waitForTimeout(300);
const h2=await p2.evaluate(()=>({t:window.__fw.t,on:document.getElementById('pause').classList.contains('on'),count:window.__fw.count}));
say(h1>=0&&h2.on&&h2.t===h1&&h2.count===1,'Hintergrund und zurueck: Spiel steht in der Pause, Schau wartet bei '+h1.toFixed(2)+' s');
await p2.evaluate(()=>document.getElementById('pResume').click());
await p2.waitForFunction(()=>window.__fw.t<0,null,{timeout:60000});const e=await p2.evaluate(()=>({vis:window.__fw.mesh.visible,count:window.__fw.count}));say(!e.vis&&e.count===1,'Ende: Funkenobjekt wieder unsichtbar, Starts '+e.count);
console.log(bad||errs.length?'FEUERWERK: '+bad+' Fehler, '+errs.length+' Seitenfehler':'FEUERWERK BESTANDEN');await b.close();process.exit(bad||errs.length?2:0)})();
