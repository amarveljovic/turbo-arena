// ---------- hits, recovery, items ----------
// v15.1: an effective item hit costs 3 gems (never below 0) and gives 3.5 s of protection against further ITEM hits (no new
// stun, speed loss or gem loss; items landing in the same moment count once). Obstacles (the bell) keep their own rule.
// hanging item: ball, mine and ram hits that come from behind (the source point lies behind the nose) only break the hanging item
function hangBlock(r,type,from){if(!from||!HANG.includes(r.item)||!['ball','mine','tumble'].includes(type))return false;
  if((from.x-r.x)*Math.sin(r.vh)+(from.z-r.z)*Math.cos(r.vh)>-.3)return false;
  if(r.item==='mine'){bombBlow(v3(r.x-Math.sin(r.vh)*1.9,r.ey+r.y+.7,r.z-Math.cos(r.vh)*1.9),r,r);r.item=null;r.icount=0;r.hitProt=Math.max(r.hitProt,.6);if(r.me){promote(r);hudItem()}return true}
  r.item=null;r.icount=0;r.hitProt=Math.max(r.hitProt,.6);if(r.me||dist2(r,st)<900){burst(v3(r.x-Math.sin(r.vh)*2,r.ey+r.y+.8,r.z-Math.cos(r.vh)*2),'#ffd23a');sfx('clang')}
  if(r.me){promote(r);hudItem();flash('Anhänger hat den Treffer abgefangen','#ffe9a8')}return true}
// hanging item position behind the kart (oil, bomb, fake box, Greifarm)
function hangPos(r,t=0){const car=!!(r.model.skin&&r.model.skin.car),hk=r.item==='hook',d=(car?1.9:1.65)-(hk?.3:0);return v3(r.x-Math.sin(r.vh)*d,r.ey+r.y+(hk?.42:.7)+Math.sin(t*9+r.id)*.03*!hk,r.z-Math.cos(r.vh)*d)}   // the Greifarm sits low and tight on the rear (no hover)
function hitRacer(r,type,src='item',by=null,from=null,coins=null){if(prot(r)||r.stun>0||r.recover>0||r.fin||r.fall)return false;if(src==='item'){if(r.hitProt>0)return false;if(hangBlock(r,type,from))return false;r.hitProt=GEM.prot}gemLoss(r,coins??(type==='drone'?PRJ.drone.coins:GEM.loss));hitEv(r,by);r.stun=DUR[type]*statsOf(r).erholung;r.stunType=type;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;
  if(type==='mine'||type==='drone'){r.vy=5.5;r.ground=false;r.air=false}if(type==='ball'){r.vy=3.2;r.ground=false;r.air=false}if(type==='slip')r.slideDir=Math.random()<.5?-1:1;
  hitFx(r,type);if(r.me){flash({slip:'Ausgerutscht!',mine:'Bumm!',drone:'Getroffen!',tumble:'Gerammt!',ball:'Getroffen!'}[type],'#ffd23a')}return true}
// v21.2 hit feel by level (0 light, 1 medium, 2 heavy): camera shake, spark shower, short freeze (player only), own sound, annoyed face longer
let HSTOP=0;const HCOL={slip:'#b98cff',mine:'#ffb020',drone:'#3a8bff',tumble:'#ff5fa2',ball:'#5cf07a'};
function hitFx(r,type){const lv=DUR[type]<1?0:DUR[type]<1.6?1:2,near=r.me||dist2(r,st)<900;
  r.react={k:'flinch',t:.5+.35*lv};
  if(near){sfx('hit_'+type);const n=[8,14,24][lv],c=HCOL[type]||'#ffd23a';for(let k=0;k<n;k++)emit(v3(r.x,r.ey+r.y+1,r.z),k%3?c:'#ffffff',v3((Math.random()-.5)*(7+4*lv),2+Math.random()*(4+2*lv),(Math.random()-.5)*(7+4*lv)),.5+.12*lv,.3,9,true)}
  if(r.me){shake=Math.max(shake,[.1,.2,.34][lv]);if(lv>0)HSTOP=.04+.03*lv}}
// v24.7: stick pushed up = thrown ahead (bomb 17 m, oil 12 m); otherwise behind: the bomb is only laid down (3.2 m, flat), oil as before
function throwTrap(r,type,fw){const fx=Math.sin(r.vh),fz=Math.cos(r.vh),s=fw?1:-1,d=fw?(type==='mine'?17:12):type==='oil'?6.5:type==='mine'?5.5:8,from=v3(r.x+s*fx*1.6,r.ey+1.4,r.z+s*fz*1.6),to=v3(r.x+s*fx*d,0,r.z+s*fz*d);to.y=EL[nearestXZ(to.x,to.z,r.idx)];
  const mesh=type==='oil'?mkOil():type==='fakebox'?mkFake():mkMine();if(type==='fakebox')S.add(mesh);mesh.position.copy(from);const t={type,mesh,from,to,f:0,state:'fly',age:0,owner:r,safe:1.0,arc:!fw&&type==='mine'?.5:3};traps.push(t);if(traps.length>18){const o=traps.shift();S.remove(o.mesh)}
  if(r.me||dist2(r,st)<900)sfx('use_'+type)}
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
