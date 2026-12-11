// real multi-touch through Chrome (CDP): gas hold + steer right + drift, slide to left arrow, item tap, finger changes
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:956,height:440},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__tlog=[]});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
await p.evaluate(()=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.st.item='turbo'});
const c=async id=>p.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width]},id);
const gas=await c('gas'),dr=await c('drift'),bl=await c('bl'),br=await c('br'),ib=await c('ib'),pad=await c('pad');
console.log('layout',JSON.stringify({gas,dr,bl,br,ib,pad}));
const cdp=await ctx.newCDPSession(p);const pts=new Map();
const send=async type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...pts.entries()].map(([id,[x,y]])=>({x,y,id,radiusX:8,radiusY:8,force:1}))});
const down=async(id,x,y)=>{pts.set(id,[x,y]);await send('touchStart')},move=async(id,x,y)=>{pts.set(id,[x,y]);await send('touchMove')},up=async id=>{const [x,y]=pts.get(id);pts.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{x,y,id}]})};
const state=async l=>{await p.waitForTimeout(60);const s=await p.evaluate(()=>{const G=window.__G;return {steer:+G.inp.steer.toFixed(2),gas:G.inp.gas,drift:G.inp.drift,item:G.st.item,boost:+G.st.boost.toFixed(2)}});console.log(l.padEnd(38),JSON.stringify(s));return s};
const ok=[];const chk=(n,c)=>{ok.push([n,c]);if(!c)console.log('  FAIL',n)};
await down(1,gas[0],gas[1]);let s=await state('gas down');chk('gas',s.gas&&!s.drift);
await down(2,br[0],br[1]);s=await state('thumb on right arrow');chk('right',s.steer<-.5);
await down(3,dr[0],dr[1]);s=await state('drift down (3 fingers)');chk('drift+gas',s.gas&&s.drift&&s.steer<-.5);
// slide thumb from right arrow to left arrow in 5 steps (~80 ms)
for(let k=1;k<=5;k++){await move(2,br[0]+(bl[0]-br[0])*k/5,br[1]+3);if(k===1)s=await state(' slide 20 %');if(k===1)chk('small counter-move changes value',s.steer>-.6)}
s=await state('thumb reached left arrow');chk('left without lifting',s.steer>.5&&s.drift&&s.gas);
await move(2,bl[0]+8,bl[1]);s=await state('3 mm back to the right');chk('fine step',s.steer<.72&&s.steer>.4);
await down(4,ib[0],ib[1]);s=await state('item tap (4 fingers)');chk('item used, others kept',s.item===null&&s.gas&&s.drift&&s.steer>.4);
await up(4);s=await state('item finger up');chk('still all',s.gas&&s.drift&&s.steer>.4);
await up(1);s=await state('gas finger up, drift held');chk('drift stays',s.drift&&s.steer>.4);
await down(1,gas[0]+10,gas[1]-6);await up(3);s=await state('gas again, drift finger up');chk('gas only',s.gas&&!s.drift&&s.steer>.4);
await move(1,dr[0],dr[1]);s=await state('gas thumb rolls onto drift');chk('roll adds drift',s.gas&&s.drift);
await move(1,gas[0],gas[1]);s=await state('rolls back');chk('roll back',s.gas&&!s.drift);
await up(2);s=await state('steer thumb up');chk('steer zero',s.steer===0&&s.gas);
await down(5,pad[0]-150 <5?20:pad[0]-130,pad[1]-90);s=await state('thumb lands outside the visible pad');chk('big touch area',s.steer>.9);
await up(5);await up(1);s=await state('all up');chk('clean',!s.gas&&!s.drift&&s.steer===0);
console.log(ok.filter(x=>x[1]).length+'/'+ok.length+' checks ok');await b.close()})();
