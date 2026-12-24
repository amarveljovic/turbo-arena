// ---------- game: shared rules for all twelve riders ----------
const LAPS=TRACK.laps;   // Fahrwerte (MAX, DR, LV, BOOST, CAM, CONT ...) stehen in config/fahrwerte.js
const big=$('big');let camInit=false,resT=0,PAUSED=false;
const fmt=t=>{const m=t/60|0,s=t%60;return m+':'+(s<10?'0':'')+s.toFixed(2)};
function shout(t){big.textContent=t;big.classList.remove('on');void big.offsetWidth;big.classList.add('on')}
// v19.5: no feedback texts during the race ("Getroffen!", "Blauer Drift-Turbo!" ...): like MK8 the game speaks through sparks,
// sounds and animations. Only note() still shows text (lap number, 30-FPS hint). Calls to flash() stay as markers, show nothing.
function flash(){}
// v24.7: only the small "Letzte Runde" tag at the top edge (the lap counter is the one at the left); CSS #lapB at the end of style.css
const lapB=document.createElement('div');lapB.id='lapB';document.body.appendChild(lapB);
function lapBanner(n){if(n<LAPS)return;lapB.className='';lapB.textContent='Letzte Runde';void lapB.offsetWidth;lapB.className='on'}
function note(t,c){const m=$('msg');m.textContent=t;m.style.color=c||'#fff';m.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>m.classList.remove('on'),1500)}
function nearestXZ(x,z,h){let bi=h,bd=1e9;for(let d=-40;d<=40;d++){const i=(h+d+N)%N,dx=P[i].x-x,dz=P[i].z-z,q=dx*dx+dz*dz;if(q<bd){bd=q;bi=i}}return bi}
const nearest=r=>nearestXZ(r.x,r.z,r.idx);
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const latOf=r=>{const p=P[r.idx],n=NL[r.idx];return (r.x-p.x)*n.x+(r.z-p.z)*n.z};
// height of the road surface (ramps and banked bends included) at a place in the world; hint = a track point nearby
const roadY=(x,z,hint)=>{const idx=nearestXZ(x,z,hint);return EL[idx]+rampH(idx,latOf({x,z,idx}))};
const progOf=r=>(r.lap-1)*LEN+L[r.idx]-(r.idx>N/2&&!r.cp?LEN:0);
const prot=r=>r.cap>0;
// best total time, one entry per track (the Kronenring keeps its old key)
const BEST_KEY=TRACK.id==='kronenring'?'turboArenaBest2':'ta_best_'+TRACK.id;
let bestTot=null;try{bestTot=+localStorage.getItem(BEST_KEY)||null}catch(e){}
