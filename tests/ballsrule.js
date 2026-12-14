// node tests/ballsrule.js : Ringkugel/Spürkugel rules (ram into hanging ball, back red flies straight, bounce 4x, bomb + hammer destroy red)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
const out=await p.evaluate(()=>{const G=window.__G,st=G.st,R=G.racers,res={};document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;for(let i=0;i<120;i++)G.step(1/60);
 const place=()=>{R.forEach(r=>{r.item=r.item2=null;r.hitProt=0;r.stun=0});G.balls.splice(0);G.traps.splice(0)};
 // 1 ram: rival behind the player drives into the hanging green ball
 place();const o=R.find(r=>r.me),q=R.find(r=>!r.me);o.item='gball';q.x=o.x-Math.sin(o.vh)*3.2;q.z=o.z-Math.cos(o.vh)*3.2;q.h=q.vh=o.vh;q.y=o.y;q.ey=o.ey;q.idx=o.idx;
 for(let i=0;i<30&&o.item;i++){q.x+=Math.sin(o.vh)*.12;q.z+=Math.cos(o.vh)*.12;G.hangRam()}res.ramHit=!o.item&&q.stun>0;
 // 2 red thrown back flies straight, not homing, dies at the 4th wall contact
 place();R.forEach(r=>{if(!r.me)r.fin=true});o.item='rball';G.inp.aimY=1;G.useItem(o);G.inp.aimY=0;const b=G.balls[0];res.redBackStraight=!!(b&&b.str&&b.type==='rball');
 let bounce=0,n=0;if(b){while(G.balls.includes(b)&&n++<4000){G.step(1/60);}res.redDiedAfterSec=+b.age.toFixed(1);res.bn=b.bn}
 R.forEach(r=>{if(!r.me)r.fin=false});
 // 3 homing red destroyed by bomb laid in its path
 place();R.forEach(r=>{r.stun=0});const t0=R.find(r=>r.place===1);const s=G.standings();const hunter=s[1];hunter.item='rball';G.useItem(hunter);const h=G.balls.find(x=>x.type==='rball'&&!x.str);res.homing=!!h;
 if(h){G.bombBlow(h.m.position.clone(),t0,null)}res.bombKills=!G.balls.some(x=>x.type==='rball'&&!x.str);
 console.log(JSON.stringify(res));return res});
console.log(JSON.stringify(out));await b.close()})();
