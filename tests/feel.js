// node tests/feel.js [page]  -> v15.1 Fahrgefühl: Tempo, Slalom, freie Linienwahl (Rand, Gras, Bande), Itembox außen
// Same scripted inputs on every build, so the numbers compare before/after. Rivals are parked far away.
const {chromium}=require('playwright');const page=process.argv[2]||'';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:280}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+page,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
const res=await p.evaluate(()=>{const G=window.__G,dt=1/60,MAX=G.MAX||35.5;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function setup(i0,lat0,v,dh=0){G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);
    G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(1500+k*30,0);r.x=q.x;r.z=q.z;r.idx=1500+k*30;r.item=null;r.spd=0}});
    const st=G.st,q=G.at(i0,lat0);Object.assign(st,{x:q.x,z:q.z,idx:i0,spd:v,y:0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,gems:0,hit:0,stun:0,recover:0,shield:0});
    st.vh=st.h=G.yawAt(i0)+dh;return st}
  const park=()=>{for(const r of G.racers)if(!r.me){r.item=null;r.roll=0;r.spd=0}};
  const run=(T,ctl,each)=>{const st=G.st;let t=0;for(let k=0;k<T*60;k++){const c=ctl(t,st);G.inp.steer=c[0];G.inp.drift=!!c[1];G.inp.gas=c[2]!==false;park();G.step(dt);t+=dt;if(each&&each(t,st)===false)break}};
  const out={};
  // 1) Tempo: from standstill on the start straight, gas only, keep the line with a gentle hand; no boost, 0 gems
  {const st=setup(2380,0,0);let vmax=0;const hold=(t,s)=>[Math.max(-1,Math.min(1,(0-G.latOf(s))*.05-wrap(s.vh-G.yawAt(s.idx))*2)),0];
   run(7,hold,(t,s)=>{if(s.boost>0)s.boost=0;vmax=Math.max(vmax,s.spd)});
   const st2=setup(2380,0,MAX);st2.gems=10;let v10=0;run(4,hold,(t,s)=>{if(s.boost>0)s.boost=0;v10=Math.max(v10,s.spd)});
   out.tempo={MAX:+MAX.toFixed(3),spitze_ohne_bonus:+vmax.toFixed(3),spitze_10_steine:+v10.toFixed(3)}}
  // 2) Slalom: thumb flicks full / 60 % / 30 % left-right at 1.25 Hz on the start straight at top speed
  out.slalom={};
  for(const A of [1,.6,.3]){const st=setup(2385,0,MAX);const rec=[];const f=1.25;
    let pv=st.vh;run(2.4,(t)=>[(Math.sin(2*Math.PI*f*t)>=0?1:-1)*A,0],(t,s)=>{const lv=wrap(s.vh-pv)/dt;pv=s.vh;rec.push({t,lat:G.latOf(s),lv,hit:s.hit>.28})});
    // delay: input flips every 0.4 s; time until the car turns the other way (yaw rate changes sign)
    const flips=[];for(let k=1;k<6;k++){const t0=k/(2*f),sg=(Math.sin(2*Math.PI*f*(t0+.01))>=0?1:-1);const r=rec.find(r=>r.t>t0&&r.lv*sg>0);if(r)flips.push(Math.round((r.t-t0)*1000))}
    const lats=rec.filter(r=>r.t>.8).map(r=>r.lat);
    out.slalom['A'+A]={querversatz_m:+(Math.max(...lats)-Math.min(...lats)).toFixed(2),umkehr_ms:flips,wand:rec.filter((r,i)=>r.hit&&!(rec[i-1]||{}).hit).length}}
  // 3) free line: towards the left edge; selbstlenkung = how far the travel direction turned while the stick was neutral (before any wall contact)
  const edge=(name,i0,lat0,dh,ctl,T)=>{const st=setup(i0,lat0,MAX,dh);const vh0=st.vh;let vhS=st.vh;const r={maxLat:-99,grasAb:null,wandBei:null,wandLat:null,spdWand:null,selbstlenkung_grad:0,spdEnde:0};let prevHit=false,turn=0;
    run(T,ctl,(t,s)=>{const lat=G.latOf(s);r.maxLat=Math.max(r.maxLat,lat);if(r.grasAb===null&&s.grass)r.grasAb=+t.toFixed(2);
      const hit=s.hit>.28;if(hit&&!prevHit&&r.wandBei===null){r.wandBei=+t.toFixed(2);r.wandLat=+lat.toFixed(2);r.spdWand=+s.spd.toFixed(1);r.WL=G.WL[s.idx]}prevHit=hit;
      if(r.wandBei===null&&Math.abs(G.inp.steer)<.01&&Math.abs(s.steer)<.01){turn=Math.max(turn,Math.abs(wrap(s.vh-vhS)))}else vhS=s.vh;r.spdEnde=+s.spd.toFixed(1)});
    r.maxLat=+r.maxLat.toFixed(2);r.selbstlenkung_grad=+(turn*57.3).toFixed(2);out[name]=r};
  edge('gerade_ins_gras',2385,6,.18,()=>[0,0],2.4);
  edge('lenkend_ins_gras',2385,6,0,(t)=>[t<.5?.5:0,0],2.4);
  edge('bande_streifen_0.25rad',2385,11,.25,()=>[0,0],1.6);
  edge('bande_tunnel_0.2rad',880,8,.2,()=>[0,0],1.4);
  // 4) back from the grass on your own: parallel on the grass, steer right
  {const st=setup(2385,16.5,30);let back=null,push=0;const vh0=st.vh;run(2,(t)=>[t<1?-.6:0,0],(t,s)=>{const lat=G.latOf(s);if(back===null&&lat<14.2)back=+t.toFixed(2)});out.zurueck_vom_gras={wieder_auf_asphalt_s:back}}
  // 5) drift in the stadium bend: right drift, thumb fully against (wide) -> how far out does the arc go, outer box?
  {const st=setup(200,4,34);let maxLat=-99,box=false,grass=false,hits=0,ph=false;
   run(5,(t,s)=>t<.5?[0,0]:t<.62?[-.6,1]:[1,1],(t,s)=>{const lat=G.latOf(s);maxLat=Math.max(maxLat,lat);if(s.roll>0)box=true;if(s.grass)grass=true;const h=s.hit>.28;if(h&&!ph)hits++;ph=h;if(s.idx>640)return false});
   out.drift_weit_offen={maxLat:+maxLat.toFixed(2),gras_erreicht:grass,itembox:box,wand:hits}}
  {const st=setup(200,4,34);let box=false,boxLat=null;
   run(6,(t,s)=>{if(t<.5)return[0,0];if(t<.62)return[-.6,1];const lat=G.latOf(s),tgt=s.idx<428?11.2:-8;return[Math.max(-1,Math.min(1,(tgt-lat)*.25)),1]},(t,s)=>{if(s.roll>0&&!box){box=true;boxLat=+G.latOf(s).toFixed(2)}if(s.idx>640)return false});
   out.drift_aussenbox={itembox:box,bei_lat:boxLat}}
  return out});
console.log(JSON.stringify(res,null,1));await b.close()})();
