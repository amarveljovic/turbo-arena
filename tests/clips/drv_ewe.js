// Phase 0 clip: right drift through the stadium bend, Gas + Drift held: tight -> wide -> tight in ONE drift
const st=G.st,I=G.inp,idx=st.idx;
const LS=window.__LS||(window.__LS=tgt=>{const st=G.st,lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));let ff=0;
  if(st.dDir){const ia=G.idw(st.idx+4),a=G.TG[G.idw(ia-6)],b=G.TG[G.idw(ia+6)];const k=Math.abs((a.x*b.z-a.z*b.x)/7.2),D=G.DR;const same=k>=1/D.mid?(k-1/D.mid)/(1/D.tight-1/D.mid):(k-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
  return Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20});
const D=window.__d||(window.__d={ph:'',t0:0});window.__auto=false;I.gas=true;I.drift=false;let s=0;
if(idx<262)s=LS(2);
else if(idx<660){if(D.ph!=='d'){D.ph='d';D.t0=t}I.drift=true;s=t-D.t0<.12?-.6:LS(idx<330?-8:idx<470?11.2:-8)}
else s=LS(-2);
I.steer=s;const d=document.getElementById('padDot'),pd=document.getElementById('pad');if(d&&pd){const w=pd.getBoundingClientRect().width;d.style.transform='translateX('+(-s*w*.34).toFixed(1)+'px)';pd.classList.toggle('act',true)}
document.getElementById('bl').classList.toggle('on',s>.05);document.getElementById('br').classList.toggle('on',s<-.05);
document.getElementById('drift').classList.toggle('on',I.drift);document.getElementById('gas').classList.toggle('on',true);
