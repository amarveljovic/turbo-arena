const st=G.st,I=G.inp,idx=st.idx;
const LS=window.__LS||(window.__LS=tgt=>{const st=G.st,lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));let ff=0;
  if(st.dDir){const ia=G.idw(st.idx+4),a=G.TG[G.idw(ia-6)],b=G.TG[G.idw(ia+6)];const k=Math.abs((a.x*b.z-a.z*b.x)/7.2),D=G.DR;const same=k>=1/D.mid?(k-1/D.mid)/(1/D.tight-1/D.mid):(k-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
  return Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20});
const D=window.__d||(window.__d={ph:'',t0:0,tk:0});
window.__auto=false;I.gas=true;I.drift=false;I.steer=0;
const drift=(name,turn,tgt)=>{if(D.ph!==name){D.ph=name;D.t0=t}I.drift=true;I.steer=t-D.t0<.12?turn:LS(tgt)};
if(st.fin){I.steer=LS(0)}
else if(idx>=1900&&idx<2200){I.steer=LS(-7.4);if(st.air&&D.tk<3){I.drift=true;D.tk++}}
else if(idx>=2200&&idx<2236)I.steer=LS(-3);
else if(idx>=2236&&idx<2400)drift('d1',.6,idx<2330?5:2);
else I.steer=LS(0);
