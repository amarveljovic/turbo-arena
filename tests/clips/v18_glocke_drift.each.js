// The bell manoeuvre of tests/bell.js as a clip: come in on the inside in a drift, see the bell, counter-steer at once to open
// the radius, pass on the outside, then pull the line tight again. Set up by "pre" in v18_glocke_drift.json (window.__ins = inside of the bend).
const B=G.BELL,st=G.st,ins=window.__ins,inLat=ins*6.5,outLat=-ins*9.2;
const d=G.idw(st.idx-B.i),dd=d>G.N/2?d-G.N:d,tgt=dd<-125?inLat:dd<8?outLat:inLat;
const lat=G.latOf(st);let he=st.vh-G.yawAt(st.idx);he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));
let ff=0;if(st.dDir){const ia=G.idw(st.idx+4),A=G.TG[G.idw(ia-6)],C=G.TG[G.idw(ia+6)],kt=Math.abs((A.x*C.z-A.z*C.x)/7.2),D=G.DR;
  ff=Math.max(-1,Math.min(1,kt>=1/D.mid?(kt-1/D.mid)/(1/D.tight-1/D.mid):(kt-1/D.mid)/(1/D.mid-1/D.wide)))*st.dDir}
G.inp.steer=t<.35?0:t<.5?ins*.7:Math.round(Math.max(-1,Math.min(1,ff+(pd-he)*5))*20)/20;G.inp.drift=t>=.35;G.inp.gas=true;
