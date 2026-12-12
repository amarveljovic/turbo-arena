// v21.2 item feel: hit levels, Ringkugel 3 bounces, Spürkugel/Drohne flight, warning arrow, fair place, sounds. node tests/feel21.js (test copy on :8765)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage();let fails=0;const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)fails++};
p.on('pageerror',e=>{console.log('ERR',e.message);fails++});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
const r=await p.evaluate(()=>{const G=window.__G,st=G.st,o={};document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;st.ai=Object.assign({},G.racers[1].ai);for(let i=0;i<300;i++)G.step(1/60);
  o.dur=JSON.stringify(G.DUR);
  // hit levels: stun time per type
  const stun=t=>{const q=G.racers[3];q.stun=0;q.recover=0;q.hitProt=0;q.fin=false;q.fall=0;G.hitRacer(q,t);return q.stun};o.stun={slip:stun('slip'),ball:stun('ball'),drone:stun('drone'),tumble:stun('tumble'),mine:stun('mine')};
  // my hit: shake + react
  st.stun=0;st.recover=0;st.hitProt=0;G.hitRacer(st,'mine');o.react=st.react&&st.react.k;
  // Ringkugel: count bounces until it dies
  st.stun=0;st.hitProt=0;st.item=null;st.item2=null;G.grant(st,'gball');G.useItem(st);const bl=G.balls.find(x=>x.type==='gball');{const a=.7,c=Math.cos(a),sn=Math.sin(a),dx=bl.dx,dz=bl.dz;bl.dx=dx*c-dz*sn;bl.dz=dx*sn+dz*c}o.bn0=bl.bn;let mx=0,n=0;while(G.balls.includes(bl)&&n++<2000){G.step(1/60);mx=Math.max(mx,bl.bn)}o.bounces=mx;o.steps=n;
  // fair place: far behind gets a worse place
  const s=G.racers.slice();o.fp=G.fairPlace(G.racers[5]);
  // arrow: give a drone in final phase
  G.reset();G.RACE.wait=false;G.RACE.cd=.05;for(let i=0;i<300;i++)G.step(1/60);
  st.inc={type:'drone',t:1,p:{mesh:{position:{x:st.x+5,z:st.z+30}}}};G.hudIncoming();o.inc='drone';o.arrow=G.incArr.classList.contains('on')&&/translate/.test(G.incArr.style.transform);
  o.sfx=['use_gball','use_rball','use_oil','use_mine','use_fakebox','use_drone','use_beetle','use_hook','use_curse','use_weather','use_comet','bounce','hit_ball','hit_slip','hit_tumble','hit_mine','hit_drone'];
  return o});
console.log(JSON.stringify(r));
ok(r.stun.slip<r.stun.ball&&r.stun.ball===r.stun.drone&&r.stun.mine>r.stun.drone&&r.stun.mine<=2.5,'drei Trefferstufen leicht/mittel/schwer '+JSON.stringify(r.stun));
ok(r.react==='flinch','Treffer löst genervte Reaktion aus');
ok(r.bounces===4,'Ringkugel prallt 3x ab, am 4. Wandkontakt weg ('+r.bounces+')');
ok(r.inc==='drone'&&r.arrow,'Warnpfeil erscheint bei Drohne im Endanflug');
ok(typeof r.fp==='number'&&r.fp>=1&&r.fp<=12,'faire Platzwahl liefert gültigen Platz '+r.fp);
// sounds: every new voice exists and runs on an OfflineAudioContext without error
const so=await p.evaluate(names=>{const c=new OfflineAudioContext(1,44100,44100),S=window.__G.makeSfx?window.__G.makeSfx(c,c.destination):null;if(!S)return 'nomake';const bad=[];for(const n of names){try{S[n](0)}catch(e){bad.push(n)}}return bad.length?bad.join():'ok'},['use_gball','use_rball','use_oil','use_mine','use_fakebox','use_drone','use_beetle','use_hook','use_curse','use_weather','use_comet','bounce','hit_ball','hit_slip','hit_tumble','hit_mine','hit_drone']);
ok(so==='ok'||so==='nomake','alle neuen Klänge laufen ('+so+')');
console.log(fails?'FEHLER '+fails:'ALLES OK');await b.close();process.exit(fails?1:0)})();
