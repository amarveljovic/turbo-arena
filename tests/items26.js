// v16 item check: rotation (12 per lap: 4 core + 8 drawn, seeded), box draws per place band and lap, then all 25 items one by one
// (player uses it in a running race, effect read back from the game state), hit event (pose, minimap wobble) and blocking.
//   node tests/items26.js [page]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:956,height:440},hasTouch:true,isMobile:true})).newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__seed=777});
await p.goto('http://localhost:8765/'+(process.argv[2]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
let fails=0;const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)fails++};
// 1 rotation over many seeds
const rot=await p.evaluate(()=>{const G=window.__G,bad=[];let n=0,srMax=0,minDiff=99;const seen={};
  for(let s=1;s<=3000;s++){const R=G.rollRotation(s);n++;R.forEach((set,l)=>{if(new Set(set).size!==12)bad.push('dup '+s);if(!G.CORE.every(k=>set.includes(k)))bad.push('core '+s);const sr=set.filter(k=>G.IG[k]==='S').length;srMax=Math.max(srMax,sr);set.forEach(k=>seen[k]=(seen[k]||0)+1);
    if(l){const d=set.filter(k=>!R[l-1].includes(k)).length;minDiff=Math.min(minDiff,d)}})}
  const a=JSON.stringify(G.rollRotation(42)),b2=JSON.stringify(G.rollRotation(42));return {n,bad:bad.slice(0,5),srMax,minDiff,seen,same:a===b2,keys:G.IKEYS.length}});
ok(rot.bad.length===0,'3000 Rennen: jede Runde 12 verschiedene Items, fester Kern immer dabei '+JSON.stringify(rot.bad));
ok(rot.srMax<=1,'höchstens 1 superseltenes Item pro Runde (max '+rot.srMax+')');ok(rot.minDiff>=3,'Runden unterscheiden sich in mindestens 3 Items (min '+rot.minDiff+')');
ok(rot.same,'gleicher Seed = gleiche Ziehung');ok(rot.keys===25&&Object.keys(rot.seen).length===25,'25 Items im Spiel, alle kommen in Rotationen vor ('+Object.keys(rot.seen).length+')');
// 2 box draws: only active items of the rider's own lap, every place has a legal item, frequencies follow the weights
const dr=await p.evaluate(()=>{const G=window.__G;G.reset();const R=G.RACE.rot,out={bad:[],dev:0,place1rball:0};
  for(let lap=1;lap<=3;lap++)for(let pl=1;pl<=12;pl++){const c={};const M=4000;for(let i=0;i<M;i++){const k=G.drawItemT(pl,lap);c[k]=(c[k]||0)+1;if(!R[lap-1].includes(k))out.bad.push(lap+'/'+pl+':'+k);if(pl===1&&k==='rball')out.place1rball++}
    const b=pl<=2?0:pl<=5?1:pl<=7?2:3;let tot=0;for(const k of R[lap-1]){let w=G.WT[k][b];if(k==='rball'&&pl===1)w=0;tot+=w}for(const k of R[lap-1]){let w=G.WT[k][b];if(k==='rball'&&pl===1)w=0;out.dev=Math.max(out.dev,Math.abs((c[k]||0)/M-w/tot))}}
  out.rot=R;return out});
ok(dr.bad.length===0,'Box-Ziehung nur aus den 12 aktiven Items der eigenen Runde');ok(dr.place1rball===0,'Platz 1 zieht nie die Spürkugel');ok(dr.dev<.03,'Häufigkeiten = Gewichte auf aktive Items umgerechnet (max. Abweichung '+(dr.dev*100).toFixed(1)+' %)');
console.log('Ziehung Testrennen (Seed 777): '+dr.rot.map((s,l)=>'R'+(l+1)+': '+s.join(', ')).join(' | '));
// 3 every item in a running race
const prep=()=>p.evaluate(()=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);window.__auto=true;window.__hitLog=[];
  for(let i=0;i<7*60;i++){for(const r of G.racers){r.item=null;r.roll=0}G.step(1/60)}return G.st.place});
const items=['turbo','turbo3','comet','magnet','shield','hammer','bubble','airbag','double','oil','mine','fakebox','beetle','gball','rball','drone','boomer','barrel','hook','horn','duck','wheel','curse','hourglass','weather'];
for(const k of items){await prep();
  const r=await p.evaluate(k=>{const G=window.__G,st=G.st,R=G.racers,o={k};const run=(s,f)=>{for(let i=0;i<s*60;i++){for(const q of R)if(!q.me){q.item=null;q.roll=0}G.step(1/60);if(f&&f())return (i+1)/60}return null};
    const ahead=()=>G.standings()[st.place-2];
    // put the rider directly ahead 14 m in front (for targeted items) and keep everyone unprotected
    for(const q of R){q.shield=0;q.hitProt=0;q.bubble=0;q.recover=0}
    if(['gball','boomer','barrel'].includes(k)){const q=ahead()||R.find(x=>!x.me),d=k==='boomer'?20:12;q.x=st.x+Math.sin(st.h)*d;q.z=st.z+Math.cos(st.h)*d;q.vh=q.h=st.h;q.spd=st.spd*.3;q.y=st.y;let bi=0,bd=1e18;for(let i=0;i<G.N;i++){const dd=(G.P[i].x-q.x)**2+(G.P[i].z-q.z)**2;if(dd<bd){bd=dd;bi=i}}q.idx=bi;q.ey=G.EL[bi];G.standings()}
    else if(['beetle','hook','rball','gball','boomer','barrel','horn'].includes(k)){const q=ahead()||R.find(x=>!x.me);const i=(st.idx+(k==='horn'?2:14))%G.N,pp=G.at(i,G.latOf(st));q.x=pp.x;q.z=pp.z;q.idx=i;q.vh=q.h=st.h;q.spd=st.spd*(k==='horn'?1:.6);q.y=st.y;q.ey=G.EL[i];G.standings();if(k==='hook'){q.item='hammer';q.roll=0}}
    st.roll=0;st.item=k;st.icount=k==='turbo3'?3:0;G.hudItem(k);const gems0=st.gems,v0=st.spd;G.useItem(st);o.used=st.item!==k||k==='turbo3';
    switch(k){
    case 'turbo':o.ok=st.boost>.9;break;
    case 'turbo3':o.ok=st.icount===2&&st.item==='turbo3';G.useItem(st);G.useItem(st);o.ok=o.ok&&st.item===null;break;
    case 'comet':o.ok=st.cap>3;run(3.5);o.ok=o.ok&&st.model.B.visible;break;
    case 'magnet':{o.ok=st.magnet>3;st.gems=0;const g=G.gems.find(g=>g.m.visible);const gp=g.m.position;const i0=st.idx;let bi=0,bd=1e18;for(let i=0;i<G.N;i++){const d=(G.P[i].x-gp.x)**2+(G.P[i].z-gp.z)**2;if(d<bd){bd=d;bi=i}}const gl=G.latOf({x:gp.x,z:gp.z,idx:bi}),pp=G.at(bi,gl+(gl>0?-5:5));st.x=pp.x;st.z=pp.z;st.idx=bi;st.ey=G.EL[bi];G.step(1/60);o.gems=st.gems;o.ok=o.ok&&st.gems>=1;break}
    case 'shield':o.ok=st.shield>4&&G.hitRacer(R[3],'mine')!==undefined&&G.hitRacer(st,'mine')===false;break;
    case 'hammer':o.ok=st.ham>=0;run(.6);o.ok=o.ok&&st.ham<0;break;
    case 'bubble':{o.ok=st.bubble>9;const h=G.hitRacer(st,'mine');o.ok=o.ok&&h===false&&st.bubble===0&&st.stun<=0;break}
    case 'airbag':{o.ok=st.airbag>9;const f0=st.falls||0;G.startFall(st);o.ok=o.ok&&!st.fall&&(st.falls||0)===f0&&st.airbag===0;break}
    case 'double':{o.ok=st.decoy>5;let blocked=0;for(let i=0;i<40;i++){st.decoy=5;if(G.decoyHit?G.decoyHit(st):false)blocked++}o.decoyRate=blocked/40;break}
    case 'oil':case 'mine':case 'fakebox':case 'duck':{const t=G.traps[G.traps.length-1];o.ok=!!t&&t.type===k;run(.6);const tp=t.mesh.position;const q=R.find(x=>!x.me&&!x.fall&&x.y<.3&&x.stun<=0);q.item=null;let bi=0,bd=1e18;for(let i=0;i<G.N;i++){const d=(G.P[i].x-tp.x)**2+(G.P[i].z-tp.z)**2;if(d<bd){bd=d;bi=i}}
      q.x=tp.x;q.z=tp.z;q.idx=bi;q.ey=G.EL[bi];q.y=0;q.hitProt=0;q.shield=0;q.recover=0;q.stun=0;if(k==='duck'){q.item='turbo';q.roll=0}window.__hitLog=[];G.step(1/60);G.step(1/60);
      o.effect=k==='duck'?(q.item===null&&q.vy>0):q.stun>0;o.ok=o.ok&&o.effect;break}
    case 'beetle':{const q=ahead();const tt=run(6,()=>q.invert>0);o.ok=tt!==null;o.t=tt;break}
    case 'gball':case 'barrel':{run(3.4,()=>window.__hitLog.some(e=>e[2]===st.id));o.ok=window.__hitLog.some(e=>e[2]===st.id);break}
    case 'rball':{const q=ahead();const tt=run(8,()=>q.stun>0);o.ok=tt!==null;o.t=tt;break}
    case 'drone':{const d=G.drones[G.drones.length-1];o.ok=!!d;const q=d&&d.target;const tt=run(16,()=>q.stun>0||!G.drones.includes(d));o.ok=o.ok&&q.stun>0;o.target=q&&q.place;break}
    case 'boomer':{run(2,()=>window.__hitLog.some(e=>e[2]===st.id));o.ok=window.__hitLog.some(e=>e[2]===st.id);run(2);o.back=G.X16.filter(x=>x.k==='boomer').length===0;break}
    case 'hook':{const hk=G.X16.find(x=>x.k==='hook'),q=hk.target;q.item='hammer';q.roll=0;let tt=null;for(let i=0;i<90&&tt===null;i++){G.step(1/60);if(st.item==='hammer')tt=i}o.ok=tt!==null&&q.item===null;break}
    case 'horn':{const q=ahead();o.ok=q.push>0;break}
    case 'wheel':{o.ok=st.roll>0&&!!st.rollItem;o.got=st.rollItem;window.__auto=false;run(1.3);window.__auto=true;o.ok=o.ok&&st.item===o.got;break}
    case 'curse':{const q=G.standings()[0];const tt=run(3,()=>q.curse>0);o.ok=tt!==null;o.leader=q.me?'me':'rival';break}
    case 'hourglass':o.ok=R.filter(q=>!q.me&&q.slow>2.5).length>=10&&!(st.slow>0);break;
    case 'weather':o.ok=G.RACE.rain>4&&G.RACE.rainBy===st;run(5.2);o.ok=o.ok&&!(G.RACE.rain>0);break}
    o.hits=(window.__hitLog||[]).length;return o},k);
  ok(r.ok&&r.used,'Item '+k.padEnd(9)+' '+JSON.stringify(r))}
// 4 hit event: confirmed hit = flinch + wobble + cheer of the thrower; blocked by shield = nothing
const ev=await p.evaluate(()=>{const G=window.__G,[a,v]=G.racers.filter(r=>!r.me);for(const r of [a,v]){r.react=null;r.mmWob=0;r.hitProt=0;r.shield=0;r.stun=0;r.recover=0;r.bubble=0}
  const h1=G.hitRacer(v,'ball','item',a),o={hit:h1,vr:v.react&&v.react.k,vw:v.mmWob>0,ar:a.react&&a.react.k};for(const r of [a,v]){r.react=null;r.mmWob=0;r.stun=0;r.recover=0;r.hitProt=0}
  v.shield=3;const h2=G.hitRacer(v,'ball','item',a);o.blocked=h2===false&&!v.react&&!(v.mmWob>0)&&!a.react;v.shield=0;return o});
ok(ev.hit&&ev.vr==='flinch'&&ev.vw&&ev.ar==='cheer','Treffer: Getroffener zuckt, Minimap-Kopf wackelt, Werfer jubelt '+JSON.stringify(ev));ok(ev.blocked,'abgewehrter Treffer: keine Reaktion, kein Wackeln');
ok(errs.length===0,'keine Skriptfehler ('+errs.length+')');console.log(fails?fails+' Prüfungen fehlgeschlagen':'alle Prüfungen bestanden');await b.close();process.exit(fails?1:0)})();
