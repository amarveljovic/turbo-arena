// pause menu: layout at phone size, graphics choice cycles and applies, restart from pause
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:956,height:440},hasTouch:true,isMobile:true})).newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
await p.evaluate(()=>{document.getElementById('startBtn').click();const G=window.__G;G.RACE.cd=.05;for(let i=0;i<120;i++)G.step(1/60);window.__norender=false;G.render(1/60,2);G.render(1/60,2.02);window.__norender=true;document.getElementById('pauseBtn').click()});
await p.screenshot({path:'/tmp/out/pause_a.png'});
const r=await p.evaluate(()=>{const G=window.__G,o=[];const q=()=>document.getElementById('pGfx').textContent+' | Stufe '+G.QA.lvl+' done '+G.QA.done+' PR '+G.R.getPixelRatio().toFixed(2)+' ls '+localStorage.getItem('ta_gfx');o.push(q());for(let k=0;k<4;k++){document.getElementById('pGfx').click();o.push(q())}
 document.getElementById('pFps').click();const c=document.querySelector('#pause .card').getBoundingClientRect();o.push('card '+Math.round(c.width)+'x'+Math.round(c.height)+' scroll '+document.querySelector('#pause .card').scrollHeight);return o});
console.log(r.join('\n'));await p.screenshot({path:'/tmp/out/pause_b.png'});
const r2=await p.evaluate(()=>{const G=window.__G;document.getElementById('pFps').click();document.getElementById('pRestart').click();return{paused:document.getElementById('pause').classList.contains('on'),cd:+G.RACE.cd.toFixed(2),go:G.RACE.go,lap:G.st.lap}});
console.log(JSON.stringify(r2),'errors',errs.length);await b.close();process.exit(errs.length?2:0)})();
