// v15.1 clip: right drift in the stadium bend with the thumb stick shown: start the drift, open wide at once to the outer item box
// (lateral 11.2, on the asphalt), then pull the arc tight to the inside again, release for the drift turbo
const st=G.st,I=G.inp,idx=st.idx;
const LS=window.__LS||(window.__LS=tgt=>{const st=G.st,lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));let ff=0;
  if(st.dDir){const ia=G.idw(st.idx+4),a=G.TG[G.idw(ia-6)],b=G.TG[G.idw(ia+6)];const k=Math.abs((a.x*b.z-a.z*b.x)/7.2),D=G.DR;const same=k>=1/D.mid?(k-1/D.mid)/(1/D.tight-1/D.mid):(k-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
  return Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20});
const D=window.__d||(window.__d={ph:'',t0:0});window.__auto=false;I.gas=true;I.drift=false;let s=0;
if(idx<262)s=LS(2);
else if(idx<640){if(D.ph!=='d'){D.ph='d';D.t0=t}I.drift=true;s=t-D.t0<.12?-.6:LS(idx<428?11.2:-8)}
else s=LS(-2);
I.steer=s;const P=G.PADK,F=document.getElementById('pad').offsetWidth/2*.84,a=Math.abs(s),raw=a<.001?0:Math.sign(s)*(P.dz+(1-P.dz)*Math.pow(a,1/1.15));document.getElementById('pad').classList.add('act');if(G.stickShow)G.stickShow(-raw*F,2); // v15.1: the thumb stick shows the input
document.getElementById('drift').classList.toggle('on',I.drift);document.getElementById('gas').classList.toggle('on',true);
