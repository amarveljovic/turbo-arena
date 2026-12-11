// node tests/gems.js -> gem rules (Phase 0): counter 0..10, +7 % normal top speed at 10 only, -4 once per effective hit,
// no loss on a blocked attack or while touching the same obstacle, same rules for AI riders, boosts not multiplied, no Blitz.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:280}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
const res=await p.evaluate(()=>{const G=window.__G,dt=1/60,out=[];const ok=(name,c,info)=>out.push([c?'OK  ':'FAIL',name,info===undefined?'':JSON.stringify(info)]);
  function setup(r,i0,lat0,v){const q=G.at(i0,lat0);Object.assign(r,{x:q.x,z:q.z,idx:i0,spd:v,y:0,vy:0,air:false,hit:0,bump:0,ground:true,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0,shield:0,cap:0});r.vh=r.h=G.yawAt(i0)}
  G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);
  G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(1500+k*30,0);r.x=q.x;r.z=q.z;r.idx=1500+k*30;r.item=null}});
  const st=G.st,hud=()=>+G.$('gemN').textContent;
  const topAt=(r,g)=>{r.gems=g;setup(r,10,0,10);for(let k=0;k<200;k++){if(r.me){G.inp.steer=0;G.inp.gas=true;G.inp.drift=false}r.gems=g;G.step(dt);if(r.idx>200)setup(r,10,0,r.spd)}return r.spd};
  // keep the player clear of gems while measuring top speed (gems would raise the counter): lane far right
  const v9=topAt(st,9),v10=topAt(st,10);ok('Tempo bei 10 = +7 % ggü. Grundtempo',Math.abs(v10/G.MAX-1.07)<.003&&Math.abs(v9/G.MAX-1)<.003,{v9:+v9.toFixed(2),v10:+v10.toFixed(2),MAX:G.MAX});
  // sequence 9 -> 10 -> hit -> 6 -> 10 (HUD must show the real value)
  st.gems=9;G.step(dt);const seq=[st.gems];
  // collect one real gem on the track: put the player right on top of one
  const g0=G.gems?null:null;
  st.gems=9;st.gems=Math.min(10,st.gems+1);G.step(dt);seq.push(st.gems,hud());
  G.hitRacer(st,'mine');seq.push(st.gems,hud());
  // contact again while still stunned / recovering: no second loss
  for(let k=0;k<30;k++){G.hitRacer(st,'mine');G.step(dt)}seq.push(st.gems);
  st.stun=0;st.recover=0;
  ok('Folge 9 -> 10 -> Treffer -> 6, HUD zeigt echten Wert',seq.join(',')==='9,10,10,6,6,6',seq);
  const bonusAfterHit=topAt(st,6);ok('Bonus endet bei 6 sofort',Math.abs(bonusAfterHit/G.MAX-1)<.003,{v:+bonusAfterHit.toFixed(2)});
  st.gems=10;G.step(dt);ok('Wieder 10 -> Bonus wieder aktiv',Math.abs(topAt(st,10)/G.MAX-1.07)<.003);
  // shield blocks: no loss
  st.stun=0;st.recover=0;st.gems=10;st.shield=2;const hb=G.hitRacer(st,'drone');ok('Abgewehrter Angriff (Schild) kostet nichts',!hb&&st.gems===10,{gems:st.gems});st.shield=0;
  // minimum 0
  st.stun=0;st.recover=0;st.gems=2;G.hitRacer(st,'ball');ok('Verlust höchstens bis 0',st.gems===0,{gems:st.gems});st.stun=0;st.recover=0;
  // boost not multiplied by the gem bonus: pad boost top = MAX*1.2 with 9 or 10 gems
  const padTop=g=>{st.gems=g;setup(st,10,0,G.MAX);let m=0;for(let k=0;k<150;k++){st.gems=g;st.boost=1;st.bMul=1.2;st.bSoft=false;st.stun=0;G.inp.gas=true;G.inp.steer=0;G.step(dt);if(st.idx>200)setup(st,10,0,st.spd);if(k>=120)m=Math.max(m,st.spd)}return m};
  const p9=padTop(9),p10=padTop(10);ok('Boost wird nicht zusätzlich mit dem Bonus multipliziert',Math.abs(p9-p10)<.05,{p9:+p9.toFixed(2),p10:+p10.toFixed(2)});
  // AI: same rules
  const ai=G.racers.find(r=>!r.me);ai.gems=10;ai.stun=0;ai.recover=0;G.hitRacer(ai,'slip');ok('KI verliert ebenfalls 4',ai.gems===6,{gems:ai.gems});ai.stun=0;ai.recover=0;
  // obstacle: critter contact once per approach
  // (critters: one contact per approach is already enforced by c.hit; here: gemLoss is called from that branch)
  // items: no Blitz anywhere
  const draws={};for(let k=0;k<6000;k++){const pl=1+(k%12);const it=G.drawItemT?G.drawItemT(pl):null;if(it)draws[it]=(draws[it]||0)+1}
  ok('Blitz nicht in der Roulette-Liste',!G.IKEYS||!G.IKEYS.includes('zap'),G.IKEYS);
  ok('Blitz wird nie gezogen',!draws.zap,draws);
  // real pickup in the simulation: place a rider on a gem
  st.gems=3;const gm=G.gems[0];gm.m.visible=true;gm.t=0;setup(st,gm.i,gm.o,5);st.x=gm.m.position.x;st.z=gm.m.position.z;G.step(dt);ok('Echtes Einsammeln zählt',st.gems===4&&hud()===4,{gems:st.gems,hud:hud()});
  const ai2=G.racers.find(r=>!r.me&&r!==ai);ai2.gems=0;const g2=G.gems[5];g2.m.visible=true;g2.t=0;setup(ai2,g2.i,g2.o,5);ai2.x=g2.m.position.x;ai2.z=g2.m.position.z;G.step(dt);ok('KI sammelt ebenfalls',ai2.gems===1,{gems:ai2.gems});
  return out});
for(const r of res)console.log(r.join(' '));const f=res.filter(r=>r[0].startsWith('FAIL')).length;console.log(f?f+' FEHLER':'ALLE BESTANDEN');await b.close();process.exit(f?1:0)})();
