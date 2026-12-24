// node tests/aim.js : v24.7 stick aiming (bomb forward/laid behind, Spürkugel back), beetle/ball never start behind the kart, crown teleports, boxes (harness on :8765)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
const out=await p.evaluate(()=>{const G=window.__G,st=G.st,R=[];document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;for(let i=0;i<240;i++){G.inp.gas=true;G.step(1/60)}
 const ok=(n,c)=>R.push((c?'OK   ':'FAIL ')+n),fwd=o=>(o.x-st.x)*Math.sin(st.vh)+(o.z-st.z)*Math.cos(st.vh);
 const tr=(aim)=>{G.traps.length=0;st.item=null;st.item2=null;G.grant(st,'mine');G.inp.aimY=aim;G.useItem(st);G.inp.aimY=0;const t=G.traps[G.traps.length-1];return t&&fwd(t.to)};
 const f=tr(-1),k=tr(0),oil=(G.traps.length=0,st.item=null,G.grant(st,'oil'),G.inp.aimY=0,G.useItem(st),fwd(G.traps[G.traps.length-1].to));
 ok('Bombe, Stick hoch: vorne ('+f.toFixed(1)+' m)',f>10);ok('Bombe neutral: nur abgelegt hinten ('+k.toFixed(1)+' m)',k<-4&&k>-7);ok('Öl neutral wie bisher hinten ('+oil.toFixed(1)+')',oil<-5);
 for(const it of ['beetle','rball']){st.item=null;st.item2=null;G.racers.filter(r=>!r.me).forEach((r,k)=>{const i=st.idx+45+k*6,p=G.at(i,0);Object.assign(r,{x:p.x,z:p.z,idx:G.idw(i),lap:st.lap,prog:st.prog+27+k*3.6})});G.standings();G.grant(st,it);const n=G.X16.length+G.balls.length;G.useItem(st);const o=it==='beetle'?G.X16[G.X16.length-1]:G.balls[G.balls.length-1];if(!o){ok(it+' gestartet',false);continue}
  let minF=9;const tl=[];for(let i=0;i<30;i++){G.inp.gas=true;G.step(1/60);const q=fwd(o.m.position);if(i<12)tl.push(q.toFixed(1)+(o.phase||'')+'|'+(o.t??o.age).toFixed(2));if(i<6)minF=Math.min(minF,q)}ok(it+' fliegt nie hinter das Fahrzeug (min '+minF.toFixed(1)+' m)',minF>-.6)}
 st.item=null;G.grant(st,'rball');G.inp.aimY=1;G.balls.length=0;G.useItem(st);G.inp.aimY=0;const bb=G.balls[0];ok('Spürkugel, Stick runter: geradeaus nach hinten, ohne Zielsuche',!!bb&&bb.str&&bb.dx*Math.sin(st.h)+bb.dz*Math.cos(st.h)<-.9);
 st.item=null;G.grant(st,'curse');G.useItem(st);const c=G.X16[G.X16.length-1];if(c&&c.k==='curse'){for(let i=0;i<30;i++)G.step(1/60);ok('Krone schwebt über dem Ziel (Höhe '+(c.m.position.y-(c.target.ey+c.target.y)).toFixed(1)+')',c.m.position.y-(c.target.ey+c.target.y)>2.8)}
 const bx=G.boxes.find(q=>!q.tw);st.item=null;st.item2=null;st.roll=0;Object.assign(st,{x:bx.p.x+1.9,z:bx.p.z,idx:G.idw(G.SEC.boxRows[0].i),ey:bx.p.y-1.3,y:0,spd:0});G.step(1/60);ok('Box mit 1.9 m Abstand wird getroffen (t='+bx.t.toFixed(2)+')',bx.t>0&&bx.t<=.3);for(let i=0;i<30;i++)G.step(1/60);ok('Box nach .5 s wieder da',bx.t<=0);
 return R.join('\n')});console.log(out);await b.close()})();
