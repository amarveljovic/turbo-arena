// node tests/gems.js [page] -> gem rules (v15.1): counter 0..10, +7 % normal top speed at exactly 10, -3 per effective item hit
// (never below 0), 3.5 s protection against further item hits (no stun, no speed loss, no gem loss; items arriving together = one hit),
// outline glow while protected, blocked attacks cost nothing, same rules for AI riders, boosts not multiplied, no Blitz.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:280}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+(process.argv[2]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:150000});
const res=await p.evaluate(()=>{const G=window.__G,dt=1/60,out=[];const ok=(name,c,info)=>out.push([c?'OK  ':'FAIL',name,info===undefined?'':JSON.stringify(info)]);
  function setup(r,i0,lat0,v){const q=G.at(i0,lat0);Object.assign(r,{x:q.x,z:q.z,idx:i0,spd:v,y:0,vy:0,air:false,hit:0,bump:0,ground:true,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0,shield:0,cap:0});r.vh=r.h=G.yawAt(i0)}
  G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);
  G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(1500+k*30,0);r.x=q.x;r.z=q.z;r.idx=1500+k*30;r.item=null}});
  const st=G.st,hud=()=>+G.$('gemN').textContent;
  // v17: item boxes return after 1 s, so rivals carry items far more often. These checks measure the gem rules, not item luck:
  // rivals hold nothing while a value is measured, and the test rival has no shield or bubble when it is hit on purpose.
  const calm=()=>{for(const q of G.racers)if(!q.me){q.item=null;q.roll=0}};
  const topAt=(r,g)=>{r.gems=g;setup(r,10,0,10);for(let k=0;k<200;k++){calm();if(r.me){G.inp.steer=0;G.inp.gas=true;G.inp.drift=false}r.gems=g;G.step(dt);if(r.idx>200)setup(r,10,0,r.spd)}return r.spd};
  // keep the player clear of gems while measuring top speed (gems would raise the counter): lane far right
  const v9=topAt(st,9),v10=topAt(st,10);ok('Tempo bei 10 = +7 % ggü. Grundtempo',Math.abs(v10/G.MAX-1.07)<.003&&Math.abs(v9/G.MAX-1)<.003,{v9:+v9.toFixed(2),v10:+v10.toFixed(2),MAX:G.MAX});
  // real-time sequence through the simulation: 10 -> hit -> 7 (bonus ends) -> 2nd hit inside the protection: nothing -> after it: 4 -> 1 -> 0
  let T=0;const run=(sec,f)=>{for(let k=0;k<Math.round(sec*60);k++){G.inp.steer=0;G.inp.gas=true;G.inp.drift=false;calm();if(f)f();G.step(dt);T+=dt;if(G.render)G.render(dt,T);if(st.idx>2000||st.idx<5)setup(st,10,-8,st.spd)}};
  const glow=()=>st.model.paint?+st.model.paint.u.uProt.value.w.toFixed(2):null;
  setup(st,10,-8,G.MAX);st.gems=10;G.step(dt);const seq=[st.gems,hud()];
  const h1=G.hitRacer(st,'mine'),h1b=G.hitRacer(st,'ball');seq.push(st.gems,hud());   // two items arriving in the same moment
  ok('Treffer bei 10 -> 7 (zwei gleichzeitige Items zählen einmal), HUD zeigt 7',h1&&!h1b&&seq.join(',')==='10,10,7,7',seq);
  run(.2);ok('Schutz-Kontur sichtbar',glow()>.4,{glow:glow(),prot:+st.hitProt.toFixed(2)});
  const stunEnd=st.stun;run(1.3);ok('Nach kurzer Trefferreaktion wieder fahrbereit (Stun vorbei, Gas wirkt)',st.stun<=0&&st.spd>8,{stunWas:+stunEnd.toFixed(2),spd:+st.spd.toFixed(1)});
  {const vh0=st.vh;run(.3,()=>{G.inp.steer=1});ok('Lenken wirkt sofort danach',Math.abs(st.vh-vh0)>.05,{dYaw:+(st.vh-vh0).toFixed(3)})}
  st.recover=0;const v0=st.spd,g0=st.gems;const h2=G.hitRacer(st,'drone');run(.05);
  ok('Zweiter Treffer im Schutz (nach '+(3.5-st.hitProt).toFixed(1)+' s): kein Abzug, kein Tempoverlust, kein Stun',!h2&&st.gems===g0&&st.stun<=0&&st.spd>=v0-.5,{gems:st.gems,spd:[+v0.toFixed(1),+st.spd.toFixed(1)],stun:st.stun});
  {const g1=st.gems;const gm=G.gems.find(g=>g.m.visible&&g.t<=0);if(gm){const q=G.at(gm.i,gm.o);st.x=gm.m.position.x;st.z=gm.m.position.z;st.idx=gm.i;G.step(dt)}ok('Während des Schutzes Edelsteine sammeln',st.gems===g1+1,{vorher:g1,nachher:st.gems});st.gems=g1;G.step(dt)}
  const bonusAfterHit=topAt(st,7);ok('Bonus endet bei 7 sofort',Math.abs(bonusAfterHit/G.MAX-1)<.003,{v:+bonusAfterHit.toFixed(2)});
  setup(st,10,-8,G.MAX);st.gems=7;st.hitProt=1.0;st.stun=0;st.recover=0;run(1.1,()=>{st.gems=7});ok('Schutz endet nach 3,5 s, Kontur aus',st.hitProt<=0&&glow()===0,{prot:+st.hitProt.toFixed(2),glow:glow()});
  const chain=[st.gems];for(let n=0;n<3;n++){st.recover=0;G.hitRacer(st,'ball');chain.push(st.gems);run(3.6)}
  ok('Danach wirkt jeder Treffer wieder voll: 7 -> 4 -> 1 -> 0',chain.join(',')==='7,4,1,0',chain);
  st.gems=9;G.step(dt);st.gems=10;G.step(dt);ok('Wieder 10 -> Bonus wieder aktiv',Math.abs(topAt(st,10)/G.MAX-1.07)<.003);
  // obstacle: the bell keeps its own rule (it is no item): it still hits while the item protection runs
  setup(st,10,-8,G.MAX);st.gems=10;st.hitProt=2;const hb2=G.hitRacer(st,'tumble','bell');ok('Glocke (Hindernis) folgt eigener Regel',hb2&&st.gems===7,{gems:st.gems});st.stun=0;st.recover=0;st.hitProt=0;
  // shield blocks: no loss
  st.stun=0;st.recover=0;st.gems=10;st.shield=2;const hb=G.hitRacer(st,'drone');ok('Abgewehrter Angriff (Schild) kostet nichts',!hb&&st.gems===10,{gems:st.gems});st.shield=0;
  // minimum 0
  st.stun=0;st.recover=0;st.hitProt=0;st.gems=2;G.hitRacer(st,'ball');ok('Verlust höchstens bis 0',st.gems===0,{gems:st.gems});st.stun=0;st.recover=0;st.hitProt=0;
  // boost not multiplied by the gem bonus: pad boost top = MAX*1.2 with 9 or 10 gems
  const padTop=g=>{st.gems=g;setup(st,10,0,G.MAX);let m=0;for(let k=0;k<150;k++){st.gems=g;st.boost=1;st.bMul=1.2;st.bSoft=false;st.stun=0;G.inp.gas=true;G.inp.steer=0;G.step(dt);if(st.idx>200)setup(st,10,0,st.spd);if(k>=120)m=Math.max(m,st.spd)}return m};
  const p9=padTop(9),p10=padTop(10);ok('Boost wird nicht zusätzlich mit dem Bonus multipliziert',Math.abs(p9-p10)<.05,{p9:+p9.toFixed(2),p10:+p10.toFixed(2)});
  // AI: same rules
  const ai=G.racers.find(r=>!r.me);ai.gems=10;ai.stun=0;ai.recover=0;ai.hitProt=0;ai.shield=0;ai.cap=0;ai.bubble=0;G.hitRacer(ai,'slip');ok('KI verliert ebenfalls 3',ai.gems===7,{gems:ai.gems});ai.stun=0;ai.recover=0;const ah=G.hitRacer(ai,'mine');ok('KI hat ebenfalls 3,5 s Schutz',!ah&&ai.gems===7&&ai.hitProt>3,{gems:ai.gems,prot:ai.hitProt});ai.hitProt=0;
  // obstacle: critter contact once per approach
  // (critters: one contact per approach is already enforced by c.hit; here: gemLoss is called from that branch)
  // items: no Blitz anywhere
  const draws={};for(let k=0;k<6000;k++){const pl=1+(k%12);const it=G.drawItem?G.drawItem(pl):null;if(it)draws[it]=(draws[it]||0)+1}
  ok('Blitz nicht in der Roulette-Liste',!G.IKEYS||!G.IKEYS.includes('zap'),G.IKEYS);
  ok('Blitz wird nie gezogen',!draws.zap,draws);
  // real pickup in the simulation: place a rider on a gem
  st.gems=3;const gm=G.gems[0];gm.m.visible=true;gm.t=0;setup(st,gm.i,gm.o,5);st.x=gm.m.position.x;st.z=gm.m.position.z;G.step(dt);ok('Echtes Einsammeln zählt',st.gems===4&&hud()===4,{gems:st.gems,hud:hud()});
  const ai2=G.racers.find(r=>!r.me&&r!==ai);ai2.gems=0;const g2=G.gems[5];g2.m.visible=true;g2.t=0;setup(ai2,g2.i,g2.o,5);ai2.x=g2.m.position.x;ai2.z=g2.m.position.z;G.step(dt);ok('KI sammelt ebenfalls',ai2.gems===1,{gems:ai2.gems});
  return out});
for(const r of res)console.log(r.join(' '));const f=res.filter(r=>r[0].startsWith('FAIL')).length;console.log(f?f+' FEHLER':'ALLE BESTANDEN');await b.close();process.exit(f?1:0)})();
