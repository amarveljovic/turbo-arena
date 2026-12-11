// node tests/rivals.js [page] [seconds]  -> how calm the riders look while racing side by side (v15.1)
// All twelve riders driven by the AI from the normal grid; every frame the shown models are posed (no drawing) and we count
// - position jerks: the shown model's motion changes by more than 6 cm between two frames (second difference; normal driving
//   incl. drifts stays below about 1 cm, a sudden push sideways shows up at once)
// - yaw jerks: the shown body's turn rate changes by more than 1.5 degrees per frame from one frame to the next
// (also counted separately: jerks in the 0.15 s after a rider contact = what a contact itself causes; drift entry and exit
// swing the body quickly by design and show up in the overall count)
// frames while stunned, spinning, falling or respawning are left out (those motions are wanted there).
const {chromium}=require('playwright');const page=process.argv[2]||'',SEC=+(process.argv[3]||75);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:280}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+page,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
const res=await p.evaluate(async(SEC)=>{const G=window.__G,dt=1/60;const R0=G.racers;G.restart?G.restart():G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},R0.find(r=>!r.me).ai);window.__auto=true;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));const R=G.racers;const prev=R.map(()=>[]);const st=R.map(()=>({frames:0,side:0,sideMax:0,yaw:0,yawMax:0,contacts:0,cSide:0,cYaw:0}));let t=0;const pct=R.map(()=>0);
  for(let k=0;k<SEC*60;k++){G.step(dt);t+=dt;if(G.render)G.render(dt,t);
    R.forEach((r,i)=>{const K=r.model.K,cur={x:K.position.x,z:K.position.z,yaw:K.rotation.y,ok:r.stun<=0&&!(r.recover>1)&&!r.fall&&!(r.spinA)&&r.go&&G.RACE.go&&!r.fin};
      const H=prev[i];H.push(cur);if(H.length>3)H.shift();
      if(H.length===3&&H.every(h=>h.ok)){const [a,b2,c]=H,jx=(c.x-b2.x)-(b2.x-a.x),jz=(c.z-b2.z)-(b2.z-a.z),j=Math.hypot(jx,jz),y1=wrap(b2.yaw-a.yaw),y2=wrap(c.yaw-b2.yaw),dy=Math.abs(y2-y1)*57.3;
        if(j<3){const s=st[i],inC=(r.ct||0)>.2;s.frames++;if(j>.06){s.side++;if(inC)s.cSide++}s.sideMax=Math.max(s.sideMax,j);if(dy>1.5){s.yaw++;if(inC)s.cYaw++}s.yawMax=Math.max(s.yawMax,dy)}}
      if(r.ct>pct[i]+.1)st[i].contacts++;pct[i]=r.ct||0});
    if(k%600===0)await new Promise(r=>setTimeout(r,0))}
  return R.map((r,i)=>({name:r.name,me:!!r.me,...st[i],sideMax:+st[i].sideMax.toFixed(3),yawMax:+st[i].yawMax.toFixed(2)}))},SEC);
let tot={frames:0,side:0,yaw:0,contacts:0,sideMax:0,yawMax:0,cSide:0,cYaw:0};
for(const r of res){console.log((r.me?'*':' ')+r.name.padEnd(12),'frames',r.frames,'contacts',r.contacts,'posJerks',r.side,'posJerkMax',r.sideMax,'yawJerks',r.yaw,'yawMax',r.yawMax,'inContact(pos/yaw)',r.cSide+'/'+r.cYaw);
  tot.frames+=r.frames;tot.side+=r.side;tot.yaw+=r.yaw;tot.contacts+=r.contacts;tot.cSide+=r.cSide;tot.cYaw+=r.cYaw;tot.sideMax=Math.max(tot.sideMax,r.sideMax);tot.yawMax=Math.max(tot.yawMax,r.yawMax)}
console.log('TOTAL',JSON.stringify(tot));await b.close()})();
