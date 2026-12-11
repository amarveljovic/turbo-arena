// Phase 0 clip: quick left-right-left on the start straight with raw stick values (the pad dot shows the thumb)
const st=G.st,I=G.inp;window.__auto=false;I.gas=true;I.drift=false;
const seq=[[0,0],[.6,1],[.95,-1],[1.65,1],[2.35,-1],[2.7,0],[3.2,1],[3.45,-1],[3.95,1],[4.2,0]];let s=0;for(const e of seq)if(t>=e[0])s=e[1];
// keep the car between the kerbs: the line controller only adds a small centring term when no flick is running
if(s===0){const lat=G.latOf(st),he=Math.atan2(Math.sin(st.vh-G.yawAt(st.idx)),Math.cos(st.vh-G.yawAt(st.idx)));s=Math.max(-1,Math.min(1,(Math.max(-.3,Math.min(.3,(0-lat)*.06))-he)*5))}
I.steer=s;const d=document.getElementById('padDot'),pd=document.getElementById('pad');if(d&&pd){const w=pd.getBoundingClientRect().width;d.style.transform='translateX('+(-s*w*.34).toFixed(1)+'px)';pd.classList.toggle('act',true)}
document.getElementById('bl').classList.toggle('on',s>.05);document.getElementById('br').classList.toggle('on',s<-.05);
