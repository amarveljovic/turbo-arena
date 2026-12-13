// ---------- input: item button + key ----------
const TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);document.body.classList.toggle('touch',TOUCH);
$('tip').innerHTML=TOUCH?'Links: Daumen-Stick (nur seitlich) · Rechts: Gas und Drift · darüber: Item · AUTO über GAS: Gas von allein<br>Drift loslassen = Drift-Turbo · in der Luft Drift tippen = Landeboost':'Pfeiltasten oder A/D: Lenken · W: Gas · S: Bremse · Leertaste: Drift (in der Luft: Trick) · E: Item · G: Auto-Gas · P: Pause';
$('pHelp').innerHTML=$('tip').innerHTML;
const ib=$('ib');
addEventListener('keydown',e=>{if((e.code==='KeyE'||e.code==='Enter')&&!e.repeat)useItem(st)});

// ---------- game: shared rules for all twelve riders ----------
const LAPS=3;   // Fahrwerte (MAX, DR, LV, BOOST, CAM, CONT ...) stehen in 00_fahrwerte.js
const big=$('big');let camInit=false,resT=0,PAUSED=false;
const fmt=t=>{const m=t/60|0,s=t%60;return m+':'+(s<10?'0':'')+s.toFixed(2)};
function shout(t){big.textContent=t;big.classList.remove('on');void big.offsetWidth;big.classList.add('on')}
// v19.5: no feedback texts during the race ("Getroffen!", "Blauer Drift-Turbo!" ...): like MK8 the game speaks through sparks,
// sounds and animations. Only note() still shows text (lap number, 30-FPS hint). Calls to flash() stay as markers, show nothing.
function flash(){}
// v21.7: lap banner (lap 2 and 3 only), slides in, holds, fades; CSS .lapB at the end of style.css
const lapB=document.createElement('div');lapB.id='lapB';document.body.appendChild(lapB);
function lapBanner(n){lapB.className='';lapB.innerHTML='<small>RUNDE</small><b class="gold">'+n+' / '+LAPS+'</b>'+(n>=LAPS?'<em>Letzte Runde!</em>':'');void lapB.offsetWidth;lapB.className=n>=LAPS?'on last':'on'}
function note(t,c){const m=$('msg');m.textContent=t;m.style.color=c||'#fff';m.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>m.classList.remove('on'),1500)}
function nearestXZ(x,z,h){let bi=h,bd=1e9;for(let d=-40;d<=40;d++){const i=(h+d+N)%N,dx=P[i].x-x,dz=P[i].z-z,q=dx*dx+dz*dz;if(q<bd){bd=q;bi=i}}return bi}
const nearest=r=>nearestXZ(r.x,r.z,r.idx);
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const latOf=r=>{const p=P[r.idx],n=NL[r.idx];return (r.x-p.x)*n.x+(r.z-p.z)*n.z};
const progOf=r=>(r.lap-1)*LEN+L[r.idx]-(r.idx>N/2&&!r.cp?LEN:0);
const prot=r=>r.cap>0;
let bestTot=null;try{bestTot=+localStorage.getItem('turboArenaBest2')||null}catch(e){}
// ---------- local save (Phase 0): progress, permanent gems (separate from the 0-10 race counter), unlocks, graphics choice ----------
// One JSON entry 'ta_save_v1'. Gems of a race are credited exactly once, at the regular finish, keyed by the race id:
// a restart, a second look at the result card or a reload can never credit the same race again.
const SAVE=(()=>{const K='ta_save_v1',D={v:1,gems:0,races:0,wins:0,podiums:0,best:{},unlocked:[],credited:[],gfx:null,first:Date.now()};let d=D;
  try{const o=JSON.parse(localStorage.getItem(K)||'null');if(o&&typeof o==='object')d=Object.assign({},D,o)}catch(e){}
  if(!d.best.kronenring&&bestTot)d.best.kronenring=bestTot;
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(d));return true}catch(e){return false}};
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  return {get d(){return d},save,
    credit(raceId,gems,place,tot){if(d.credited.includes(raceId))return false;d.credited.push(raceId);if(d.credited.length>20)d.credited.splice(0,d.credited.length-20);
      d.gems+=Math.max(0,gems|0);d.races++;if(place===1)d.wins++;if(place<=3)d.podiums++;if(!d.best.kronenring||tot<d.best.kronenring)d.best.kronenring=tot;save();return true},
    has:id=>d.unlocked.includes(id),
    unlock(id,cost=0){if(d.unlocked.includes(id))return true;if(cost>d.gems)return false;d.gems-=cost;d.unlocked.push(id);save();return true},   // for later unlocks (no shop in Phase 0)
    setGfx(v){d.gfx=v;save()},reset(){d=Object.assign({},D,{first:Date.now()});save()}}})();
function saveHud(){const e=$('bank');if(e)e.textContent=SAVE.d.gems}

// track residents: mechanical castle guards (own design) who push a tool cart slowly across one half of the road
const critters=[];
{const body=rim(mat('#c9773d',{metalness:.6,roughness:.35}),'#ffe2b8',.3),dark=mat('#2b2f38',{metalness:.5,roughness:.5}),eye=glow('#7ff6ff',2.4),lampM=glow('#ffd27a',3),cartM=mat('#7a5433',{roughness:.8}),wheelM=mat('#22252b',{roughness:.6}),toolM=mat('#cfd5dc',{metalness:.7,roughness:.3});
 for(const spot of SEC.critters)for(let k=0;k<spot.n;k++){const g=new T.Group();S.add(g);
  const b=add(RB(.9,1.1,.7,.18,2),body,g,0,1.15,0);add(new T.CylinderGeometry(.12,.12,.5,8),dark,g,-.22,.35,0);add(new T.CylinderGeometry(.12,.12,.5,8),dark,g,.22,.35,0);
  const head=add(RB(.62,.48,.55,.14,2),body,g,0,1.98,0);add(new T.BoxGeometry(.42,.1,.05),eye,g,0,2.0,.29,false);
  const lamp=add(new T.SphereGeometry(.13,10,8),lampM,g,0,2.36,0,false);add(new T.CylinderGeometry(.03,.03,.2,6),dark,g,0,2.26,0);
  flare('#ffd27a',2.6,g,0,2.4,0,.8);
  [-1,1].forEach(s=>{const a=add(new T.CapsuleGeometry(.09,.5,4,8),dark,g,s*.5,1.25,.38);a.rotation.x=1.25});
  const cart=new T.Group();cart.position.set(0,0,1.25);g.add(cart);add(RB(1.4,.55,1.0,.08,2),cartM,cart,0,.62,0);[[-.55,-.35],[.55,-.35],[-.55,.35],[.55,.35]].forEach(([x,z])=>add(new T.CylinderGeometry(.18,.18,.12,12),wheelM,cart,x,.18,z).rotation.z=Math.PI/2);
  add(new T.BoxGeometry(.9,.12,.18),toolM,cart,-.1,1.0,.1);add(new T.CylinderGeometry(.08,.08,.7,8),toolM,cart,.35,1.1,-.1).rotation.z=1.2;add(RB(.36,.3,.3,.05,1),mat('#c9473d'),cart,-.35,1.05,-.2);
  const lo=spot.lo??-W,hi=spot.hi??W;
  bake(g);critters.push({m:g,feet:[],i:spot.i+k*14,lat:k?lo+1:hi-1,lo,hi,dir:k?1:-1,spd:.85+k*.15,ph:k*2,hit:new Set(),x:0,y:0,z:0,hop:0,r2:3.4})}}

function setupMap(){
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
  const s=96/Math.max(x1-x0,z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;MAPF=(x,z)=>[(-(x-cx)*s).toFixed(1),(-(z-cz)*s).toFixed(1)];
  let d='';for(let i=0;i<=N;i+=4){const [a,b]=MAPF(P[i%N].x,P[i%N].z);d+=(i?'L':'M')+a+' '+b}d+='Z';['mT0','mT1','mT2'].forEach(id=>$(id).setAttribute('d',d));
  {const [a,b]=MAPF(P[0].x,P[0].z);$('mStart').setAttribute('transform','translate('+a+' '+b+') rotate('+(yawAt(0)*180/Math.PI)+')')}
  {const seg=(i0,i1,o=0)=>{let d='';for(let i=i0;i<=i1;i+=4){const p=at(i,o);const [a,b]=MAPF(p.x,p.z);d+=(i===i0?'M':'L')+a+' '+b}return d};const br=seg(SEC.bridge0-60,SEC.bridge1+60);$('mBrO').setAttribute('d',br);$('mBrW').setAttribute('d',br);$('mBr').setAttribute('d',br);$('mDeck').setAttribute('d',seg(DK.i0+6,DK.i0+DK.tot-6,(DK.o0+DK.o1)/2+3))}
  {let td='';for(let i=SEC.tun0;i<=SEC.tun1;i+=4){const [a,b]=MAPF(P[i].x,P[i].z);td+=(i===SEC.tun0?'M':'L')+a+' '+b}$('mTun').setAttribute('d',td)}
  mmBuild()}
let MAPF=null;
// v21.4: the tunnel workers get their Blender model (assets/models/items/worker.glb, front +z like the code shape, cart in front); the code shape is the fallback
function critterSwap(){if(!MSH.worker)return;for(const c of critters){while(c.m.children.length)c.m.remove(c.m.children[0]);c.m.add(MSH.worker.clone());const p=c.m.position.clone(),q=c.m.rotation.y;c.m.position.set(0,0,0);c.m.rotation.set(0,0,0);bake(c.m);c.m.position.copy(p);c.m.rotation.y=q}}   // baked at the origin: before the start the critter position is still unset (NaN) and a NaN matrix made the merged mesh invisible forever
