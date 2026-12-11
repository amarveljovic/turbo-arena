// stadium bend: right drift, opened towards the outer item box of the first row
const st=G.st,I=G.inp,idx=st.idx;
const LS=window.__LS||(window.__LS=tgt=>{const st=G.st,lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));let ff=0;
  if(st.dDir){const ia=G.idw(st.idx+4),a=G.TG[G.idw(ia-6)],b=G.TG[G.idw(ia+6)];const k=Math.abs((a.x*b.z-a.z*b.x)/7.2),D=G.DR;const same=k>=1/D.mid?(k-1/D.mid)/(1/D.tight-1/D.mid):(k-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
  return Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20});
const D=window.__d||(window.__d={ph:'',t0:0,tk:0});
window.__auto=false;I.gas=true;I.drift=false;I.steer=0;
const drift=(name,turn,tgt)=>{if(D.ph!==name){D.ph=name;D.t0=t}I.drift=true;I.steer=t-D.t0<.12?turn:LS(tgt)};
if(idx<262)I.steer=LS(2);
else if(idx<640)drift('d1',-.6,idx<425?11.2:-7);
else I.steer=LS(-2);
