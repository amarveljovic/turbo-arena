// v21.4: stacked item boxes: one pickup rolls two items; the twin vanishes together. node tests/dbl.js (test copy on :8765)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
const r=await p.evaluate(()=>{const G=window.__G,me=G.racers.find(x=>x.me),d=G.boxes.filter(x=>x.dbl),t=G.boxes.filter(x=>x.tw);
 G.RACE.wait=false;G.RACE.t=5;G.RACE.go=true;me.item=null;me.item2=null;me.roll=0;const b=d[0];{const q=G.at(b.i,b.o);Object.assign(me,{x:q.x,z:q.z,idx:b.i,spd:0,y:0,vy:0,ground:true,air:false,pLat:undefined,dDir:0,dT:0,boost:0,stun:0,recover:0});me.vh=me.h=G.yawAt(b.i)}
 G.step(.016);const o={rows:[...new Set(d.map(x=>x.i))],dbl:d.length,tw:t.length,twUp:t.every(x=>x.p.y-x.tw.p.y>1.5),roll:me.roll>0,two:!!me.rollItem2,t0:b.t>0,t1:G.boxes.find(x=>x.tw===b).t>0};
 me.roll=.01;G.step(.05);o.slots=[me.item,me.item2];return o});
console.log(JSON.stringify(r),errs);const ok=r.dbl>=3&&r.tw===r.dbl&&r.twUp&&r.roll&&r.two&&r.t0&&r.t1&&r.slots[0]&&r.slots[1]&&!errs.length;console.log(ok?'ALLES OK':'FEHL');await b.close();process.exit(ok?0:1)})()
