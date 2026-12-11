// item check: every item is given to the player (and one to a rival), used, and its effect is read back from the game state;
// plus the three states of the item window and the incoming warning as pictures
//   node items.js <outDir> [page]
const {chromium}=require('playwright');const fs=require('fs');const out=process.argv[2]||'/tmp/out/items';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:956,height:440},hasTouch:true,isMobile:true})).newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+(process.argv[3]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
// race running, player on autopilot in mid field
const prep=async(secs)=>p.evaluate(secs=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);window.__auto=true;
  for(let i=0;i<secs*60;i++){for(const r of G.racers){r.item=null;r.roll=0}G.step(1/60)}return{place:G.st.place,idx:G.st.idx,spd:+G.st.spd.toFixed(1)}},secs);
const res={};console.log('start',JSON.stringify(await prep(6)));
const shot=async(name,clip)=>{await p.evaluate(()=>{const G=window.__G;window.__norender=false;G.render(1/60,G.RACE.t);G.render(1/60,G.RACE.t+.02);window.__norender=true});await p.screenshot({path:out+'/'+name+'.png',clip})};
const W=[0,0,130,130];
// window states: empty, rolling, has
await shot('fenster_leer',{x:0,y:0,width:130,height:130});
await p.evaluate(()=>{const G=window.__G;G.giveItem(G.st);for(let i=0;i<20;i++)G.step(1/60)});await shot('fenster_rollt',{x:0,y:0,width:130,height:130});
for(const k of ['turbo','shield','oil','mine','drone','hammer','comet','zap','gball','rball']){
  await p.evaluate(k=>{const G=window.__G,st=G.st;st.roll=0;st.item=k;G.hudItem(k);for(let i=0;i<3;i++){for(const r of G.racers)if(!r.me){r.item=null;r.roll=0}G.step(1/60)}},k);
  await shot('hand_'+k,{x:0,y:0,width:956,height:440});
  res[k]=await p.evaluate(async k=>{const G=window.__G,st=G.st,R=G.racers,o={place:st.place};const run=(s,f)=>{for(let i=0;i<s*60;i++){for(const r of R)if(!r.me){r.item=null;r.roll=0}G.step(1/60);if(f&&f())return (i+1)/60}return null};
    const v0=st.spd,stun0=R.filter(r=>r.stun>0).length;
    if(k==='rball'&&!G.standings()[st.place-2]){o.note='leading: kept in hand';return o}
    G.useItem(st);o.gone=st.item===null;
    if(k==='turbo'){o.boost=+st.boost.toFixed(2);run(.5);o.spdAfter=+st.spd.toFixed(1);o.max=G.MAX}
    if(k==='shield'){o.shield=st.shield;o.hitBlocked=G.hitRacer(st,'mine')===false;run(5.2);o.shieldEnd=+st.shield.toFixed(2)}
    if(k==='oil'||k==='mine'){o.traps=G.traps.length;const t=G.traps[G.traps.length-1];o.state0=t.state;const kind=k==='oil'?'slip':'mine',early=run(1,()=>!G.traps.includes(t));o.state1=t.state;
      // a rival on the ground is put on the trap: must be stunned (if a rival drove into it by itself before that, this one counts)
      if(early!==null){const hit=R.find(r=>!r.me&&r.stun>0&&r.stunType===kind);o.note='a rival drove into it by itself';o.rivalStunned=!!hit;o.stunType=hit?hit.stunType:''}
      else{const rv=R.find(r=>!r.me&&r.stun<=0&&!r.fin&&!r.air&&r.y<.3);rv.x=t.mesh.position.x;rv.z=t.mesh.position.z;rv.shield=0;rv.cap=0;rv.recover=0;const tt=run(.5,()=>rv.stun>0);o.rivalStunned=tt!==null;o.stunType=rv.stunType}
      o.trapsAfter=G.traps.length}
    if(k==='drone'){o.drones=G.drones.length;const d=G.drones[G.drones.length-1];o.target=d&&d.target.name;o.targetPlace=d&&d.target.place;const tg=d&&d.target;if(tg){tg.shield=0;const tt=run(14,()=>tg.stun>0||!G.drones.includes(d));o.hitAfter=tt;o.targetStunned=tg.stun>0;o.stunType=tg.stunType}}
    if(k==='hammer'){o.ham=st.ham;run(.6);o.hamEnd=st.ham}
    if(k==='comet'){o.cap=st.cap;run(1);o.spdMid=+st.spd.toFixed(1);o.bodyHidden=!st.model.B.visible;run(2.6);o.capEnd=+st.cap.toFixed(2);o.bodyBack=st.model.B.visible}
    if(k==='zap'){o.stunned=R.filter(r=>!r.me&&r.stun>0).length;o.meStunned=st.stun>0}
    if(k==='gball'){o.balls=G.balls.length;const bl=G.balls[G.balls.length-1];o.v=bl&&+bl.v.toFixed(1);const tt=run(6,()=>!G.balls.includes(bl));o.goneAfter=tt}
    if(k==='rball'){o.balls=G.balls.length;const bl=G.balls[G.balls.length-1],tg=bl&&bl.target;o.target=tg&&tg.name;if(tg){tg.shield=0;const tt=run(10,()=>tg.stun>0||!G.balls.includes(bl));o.hitAfter=tt;o.targetStunned=tg.stun>0}}
    run(3);return o},k);
  console.log(k,JSON.stringify(res[k]))}
// incoming warning on the player: a rival fires a Spürkugel from behind
const warn=await p.evaluate(()=>{const G=window.__G,st=G.st,R=G.racers;const s=G.standings();const beh=s[st.place]||null;if(!beh)return{note:'player is last'};beh.item='rball';beh.roll=0;beh.stun=0;G.useItem(beh);
  let seen=null,tmin=9;for(let i=0;i<600;i++){for(const r of R)if(!r.me){r.item=null;r.roll=0}G.step(1/60);if(st.inc){seen=seen||{type:st.inc.type,t:+st.inc.t.toFixed(2)};tmin=Math.min(tmin,st.inc.t);if(st.inc.t<1.2)break}if(st.stun>0)break}
  return{from:beh.name,seen,tmin:+tmin.toFixed(2),warnOn:document.getElementById('warn').className}});
console.log('warn',JSON.stringify(warn));await shot('warnung',{x:0,y:0,width:956,height:440});
console.log('errors',errs.length);fs.writeFileSync(out+'/items.json',JSON.stringify({res,warn},null,1));await b.close();process.exit(errs.length?2:0)})();
