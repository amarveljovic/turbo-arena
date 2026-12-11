// v16 AUTO gas with real touches (CDP): steer -> AUTO on -> gas finger off (still full gas) -> drift -> item -> AUTO off
// (gas stops at once) -> manual gas; AUTO gives no gas in the countdown; AUTO + rescue after a fall
//   node tests/auto.js [page]
const {chromium}=require('playwright');const page=process.argv[2]||'';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:956,height:440},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+page,{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
await p.evaluate(()=>{const G=window.__G;document.getElementById('start').classList.remove('on');document.body.classList.add('touch');G.reset();G.RACE.wait=false});
const c=async id=>p.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]},id);
const gas=await c('gas'),dr=await c('drift'),ib=await c('ib'),pad=await c('pad'),au=await c('auto');console.log('layout',JSON.stringify({gas,au,ib,dr}));
const cdp=await ctx.newCDPSession(p);const pts=new Map();
const send=async type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...pts.entries()].map(([id,[x,y]])=>({x,y,id,radiusX:8,radiusY:8,force:1}))});
const down=async(id,x,y)=>{pts.set(id,[x,y]);await send('touchStart')},up=async id=>{const [x,y]=pts.get(id);pts.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{x,y,id}]})};
const tap=async(x,y)=>{await down(9,x,y);await up(9)};
const sim=(s)=>p.evaluate(s=>{const G=window.__G;let gas=0,n=0,spd0=G.st.spd;for(let i=0;i<s*60;i++){const g0=G.RACE.go;G.step(1/60);if(!g0&&G.RACE.go)continue;if(g0===G.RACE.go&&(g0||i<0)){n++;if(G.st.gas)gas++}else if(!g0&&!G.RACE.go&&s<2){n++;if(G.st.gas)gas++}}return {gasFrac:+(gas/n).toFixed(2),spd:+G.st.spd.toFixed(1),dDir:G.st.dDir,auto:G.AUTOGAS,item:G.st.item,go:G.RACE.go}},s);
let fails=0;const ok=(cnd,m,o)=>{console.log((cnd?'OK   ':'FEHL ')+m+' '+JSON.stringify(o||''));if(!cnd)fails++};
// layout: AUTO above GAS, no overlap with item or drift
const ov=(a,b)=>Math.abs(a[0]-b[0])<(a[2]+b[2])/2&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2;
ok(au[1]<gas[1]-gas[3]/2&&Math.abs(au[0]-gas[0])<gas[2]/2&&!ov(au,ib)&&!ov(au,dr),'AUTO sitzt knapp über GAS, ohne Überlappung mit ITEM/DRIFT',{gap:+((gas[1]-gas[3]/2)-(au[1]+au[3]/2)).toFixed(1)});
let s=await sim(.5);ok(!s.auto&&s.gasFrac===0,'Standard: manuell, ohne Finger kein Gas',s);
await tap(au[0],au[1]);s=await p.evaluate(()=>({auto:window.__G.AUTOGAS,cls:document.getElementById('auto').className}));ok(s.auto&&s.cls==='on','Tipp auf AUTO: an und sichtbar',s);
s=await sim(1.5);ok(!s.go&&s.gasFrac===0,'Countdown: AUTO gibt noch kein Gas (Starttrick bleibt manuell)',s);
s=await sim(3);ok(s.go&&s.gasFrac>.95&&s.spd>30,'nach dem Start: volles Gas ohne Finger',s);
await down(2,pad[0]-30,pad[1]);s=await sim(1);ok(s.gasFrac>.95,'lenken mit AUTO',s);await up(2);
await down(3,dr[0],dr[1]);await down(2,pad[0]-40,pad[1]);s=await sim(1.6);ok(s.gasFrac>.95&&s.dDir!==0,'driften mit AUTO (Drift läuft)',s);await up(2);await up(3);await sim(.3);
await p.evaluate(()=>{const G=window.__G;G.st.item='turbo';G.st.roll=0;G.hudItem('turbo')});await tap(ib[0],ib[1]);s=await sim(.3);ok(s.item===null&&s.gasFrac>.95,'Item mit AUTO',s);
await tap(au[0],au[1]);s=await sim(1);ok(!s.auto&&s.gasFrac===0,'AUTO aus: sofort echter Tastenzustand (kein Finger = kein Gas)',s);
await down(4,gas[0],gas[1]);s=await sim(1);ok(s.gasFrac>.95,'manuell Gas',s);await up(4);
await tap(au[0],au[1]);const f=await p.evaluate(()=>{const G=window.__G,st=G.st;G.startFall(st);let r=0,fall=0;for(let i=0;i<60*3;i++){G.step(1/60);if(st.fall)fall++;}return {fall:fall/60,ground:st.ground,gas:st.gas,spd:+st.spd.toFixed(1),resp:st.respawns}});
ok(f.resp>=1&&f.gas&&f.spd>15,'Sturz mit AUTO: Bergung, danach fährt AUTO weiter',f);
ok(errs.length===0,'keine Skriptfehler');console.log(fails?fails+' fehlgeschlagen':'ALLE BESTANDEN');await b.close();process.exit(fails?1:0)})();
