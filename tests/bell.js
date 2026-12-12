// Glockentest (v18): 1) Driftlinie innen -> gegenlenken -> außen an der Glocke vorbei -> wieder eng, in 8 Glockenphasen
//                    2) bewusster Kontakt und Weiterfahrt   3) Trefferband quer zur Fahrbahn gegen den sichtbaren Schattenkern
// node tests/bell.js [page]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:932,height:430}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+(process.argv[2]||''),{waitUntil:'load'});
await p.waitForFunction(()=>window.__G,null,{timeout:120000});
const res=await p.evaluate(()=>{const G=window.__G,B=G.BELL,dt=1/60,out={};
 const park=()=>G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(400+k*30,0);r.x=q.x;r.z=q.z;r.idx=400+k*30;r.stun=0;r.item=null;r.roll=0;r.spd=0;r.go=false}});
 const begin=(i0,lat,v,t0)=>{G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);G.RACE.t=t0;park();
  const st=G.st,q=G.at(i0,lat);st.x=q.x;st.z=q.z;st.idx=i0;st.vh=st.h=G.yawAt(i0);st.spd=v;st.y=0;st.ground=true;st.slip=0;st.yr=0;st.steer=0;st.prevDrift=false;st.pLat=undefined;st.hitProt=0;st.bellHit=false;st.stun=0;st.recover=0;return st};
 // which side is the inside of the bend at the bell?
 const a=G.TG[G.idw(B.i-8)],c=G.TG[G.idw(B.i+8)],nl=G.NL[G.idw(B.i)];const ins=Math.sign((c.x-a.x)*nl.x+(c.z-a.z)*nl.z)||-1;out.inside=ins>0?'links (+)':'rechts (-)';
 const lineSteer=(st,tgt)=>{const lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));
  let ff=0;if(st.dDir){const ia=G.idw(st.idx+4),A=G.TG[G.idw(ia-6)],C=G.TG[G.idw(ia+6)];const kt=Math.abs((A.x*C.z-A.z*C.x)/7.2),D=G.DR;const same=kt>=1/D.mid?(kt-1/D.mid)/(1/D.tight-1/D.mid):(kt-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
  return Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20};
 // 1) drift line
 out.drift=[];const inLat=ins*6.5,outLat=-ins*9.2;
 for(let k=0;k<8;k++){const st=begin(B.i-190,inLat,34,k*B.per/8);let t=0,hit=0,wall=0,drop=0,sawDrift=false,latBell=null,hBell=null,latEnd=null,vMin=99,minGap=99,seen=null;
  for(let n=0;n<14*60;n++){const d=G.idw(st.idx-B.i),dd=(d>G.N/2?d-G.N:d);
   // sees the bell 75 m before it and opens the line at once; tightens again right after the arch
   const tgt=dd<-125?inLat:dd<8?outLat:inLat;if(seen===null&&dd>=-125)seen=+t.toFixed(2);
   G.inp.steer=t<.35?0:t<.5?ins*.7:lineSteer(st,tgt);G.inp.drift=t>=.35;G.inp.gas=true;
   G.step(dt);t+=dt;park();
   if(st.dDir)sawDrift=true;else if(sawDrift&&dd<40)drop++;
   if(st.stun>0)hit++;if(st.hit>.28)wall++;vMin=Math.min(vMin,st.spd);
   if(Math.abs(dd)<=8){const g=Math.hypot(dd*.6,G.latOf(st)-B.lat)-(B.r+.55);if(B.h-B.r<st.y+1.7)minGap=Math.min(minGap,g)}
   if(latBell===null&&dd>=0){latBell=+G.latOf(st).toFixed(2);hBell=+B.h.toFixed(2)}
   if(dd>=110){latEnd=+G.latOf(st).toFixed(2);break}}
  out.drift.push({phase:k,hitFrames:hit,wallFrames:wall,driftLostFrames:drop,latAtBell:latBell,bellH:hBell,latAfter:latEnd,vMin:+vMin.toFixed(1),minGapToHitCircle:minGap===99?null:+minGap.toFixed(2),t:+t.toFixed(2)})}
 // 2) deliberate contact, then carry on
 out.contact=[];
 for(let k=0;k<8&&out.contact.length<3;k++){const st=begin(B.i-120,B.c,34,k*B.per/8);st.gems=5;const g0=st.gems;let t=0,tHit=null,type=null,hits=0,was=false,tBack=null,lossAt=null,dHit=null;
  for(let n=0;n<16*60;n++){const d=G.idw(st.idx-B.i),dd=(d>G.N/2?d-G.N:d);
   G.inp.steer=(()=>{const lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));return Math.max(-1,Math.min(1,(Math.max(-.3,Math.min(.3,(B.c-lat)*.06))-he)*5))})();G.inp.drift=false;G.inp.gas=true;
   G.step(dt);t+=dt;park();
   const s=st.stun>0;if(s&&!was){hits++;if(tHit===null){tHit=+t.toFixed(2);type=st.stunType;dHit=+Math.hypot(dd*.6,G.latOf(st)-B.lat).toFixed(2);lossAt=g0-st.gems}}was=s;
   if(tHit!==null&&tBack===null&&!s&&st.spd>30)tBack=+(t-tHit).toFixed(2);
   if(dd>=140)break}
  if(tHit!==null)out.contact.push({phase:k,tHit,type,distToShadowCentre:dHit,hitRadius:+(B.r+.55).toFixed(2),gemsLost:lossAt,hits,backTo30After:tBack,endIdx:st.idx,endSpd:+st.spd.toFixed(1)})}
 // 3) hit band across the road (standing vehicle, one full swing) vs. shadow core
 const band=[];for(let L=-13;L<=13.01;L+=.5){const st=begin(B.i,L,0,0);let h=false;for(let n=0;n<Math.ceil(B.per*60)+5;n++){G.inp.gas=false;G.inp.steer=0;G.inp.drift=false;st.spd=0;const q=G.at(B.i,L);st.x=q.x;st.z=q.z;G.step(dt);park();if(st.stun>0){h=true;break}}band.push([L,h])}
 const hs=band.filter(x=>x[1]).map(x=>x[0]);out.band={hitFrom:Math.min(...hs),hitTo:Math.max(...hs),swingFrom:+(B.c-B.len*Math.sin(B.amp)).toFixed(2),swingTo:+(B.c+B.len*Math.sin(B.amp)).toFixed(2),roadHalf:+(G.WF?G.WF[G.idw(B.i)]:G.WL[G.idw(B.i)]).toFixed(2)};
 out.band.freeLeft=+(out.band.roadHalf-.95-out.band.hitTo).toFixed(2);out.band.freeRight=+(out.band.roadHalf-.95+out.band.hitFrom).toFixed(2);
 return out});
console.log('Innenseite der Kurve an der Glocke:',res.inside);
let ok=true;
for(const d of res.drift){const good=d.hitFrames===0&&d.wallFrames===0&&d.driftLostFrames===0&&d.latAfter!==null;ok=ok&&good;console.log('Driftlinie Phase',d.phase,good?'OK ':'FEHLER',JSON.stringify(d))}
for(const c of res.contact){const good=c.hits===1&&c.backTo30After!==null&&c.distToShadowCentre<=c.hitRadius+.6;ok=ok&&good;console.log('Kontakt',good?'OK ':'FEHLER',JSON.stringify(c))}
if(!res.contact.length){ok=false;console.log('Kontakt FEHLER: keine Phase mit Treffer gefunden')}
const bd=res.band,goodB=Math.max(bd.freeLeft,bd.freeRight)>=4;ok=ok&&goodB;console.log('Trefferband',goodB?'OK ':'FEHLER',JSON.stringify(bd));
console.log(ok?'GLOCKE BESTANDEN':'GLOCKE NICHT BESTANDEN');
await b.close()})();
