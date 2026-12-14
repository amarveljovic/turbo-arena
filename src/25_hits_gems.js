// ---------- hits, recovery, items ----------
// v15.1: an effective item hit costs 3 gems (never below 0) and gives 3.5 s of protection against further ITEM hits (no new
// stun, speed loss or gem loss; items landing in the same moment count once). Obstacles (the bell) keep their own rule.
// hanging item: ball, mine and ram hits that come from behind (the source point lies behind the nose) only break the hanging item
function hangBlock(r,type,from){if(!from||!HANG.includes(r.item)||!['ball','mine','tumble'].includes(type))return false;
  if((from.x-r.x)*Math.sin(r.vh)+(from.z-r.z)*Math.cos(r.vh)>-.3)return false;
  if(r.item==='mine'){bombBlow(v3(r.x-Math.sin(r.vh)*1.9,r.ey+r.y+.7,r.z-Math.cos(r.vh)*1.9),r,r);r.item=null;r.icount=0;r.hitProt=Math.max(r.hitProt,.6);if(r.me){promote(r);hudItem()}return true}
  r.item=null;r.icount=0;r.hitProt=Math.max(r.hitProt,.6);if(r.me||dist2(r,st)<900){burst(v3(r.x-Math.sin(r.vh)*2,r.ey+r.y+.8,r.z-Math.cos(r.vh)*2),'#ffd23a');sfx('clang')}
  if(r.me){promote(r);hudItem();flash('Anhänger hat den Treffer abgefangen','#ffe9a8')}return true}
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
function throwTrap(r,type,fw){const fx=Math.sin(r.vh),fz=Math.cos(r.vh),s=fw?1:-1,d=fw?(type==='mine'?17:12):type==='oil'?6.5:type==='mine'?3.2:8,from=v3(r.x+s*fx*1.6,r.ey+1.4,r.z+s*fz*1.6),to=v3(r.x+s*fx*d,0,r.z+s*fz*d);to.y=EL[nearestXZ(to.x,to.z,r.idx)];
  const mesh=type==='oil'?mkOil():type==='fakebox'?mkFake():mkMine();if(type==='fakebox')S.add(mesh);mesh.position.copy(from);const t={type,mesh,from,to,f:0,state:'fly',age:0,owner:r,safe:1.0,arc:!fw&&type==='mine'?.5:3};traps.push(t);if(traps.length>18){const o=traps.shift();S.remove(o.mesh)}
  if(r.me||dist2(r,st)<900)sfx('use_'+type)}
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
// the rider directly ahead by race progress (Spürkugel target); null when leading
// ---------- gems: counter per rider for the running race (0..10) ----------
function gemHud(force){const n=st.gems;if(!force&&gemHud.n===n)return;const up=gemHud.n!==undefined&&n>gemHud.n;gemHud.n=n;$('gemN').textContent=String(n).padStart(2,'0');const b=$('gemBox');b.classList.toggle('max',n>=GEM.max);if(force){b.classList.remove('pop');return}if(up&&n>=GEM.max)flash('10 Edelsteine: Tempo-Bonus!','#7ff6ff')}
function gemLoss(r,n=GEM.loss){if(r.fin||r.gems<=0)return;const had=r.gems;r.gems=Math.max(0,r.gems-n);r.gemLost=had-r.gems;if(r.me){gemHud();const b=$('gemBox');b.classList.remove('lose');void b.offsetWidth;b.classList.add('lose');if(window.__gemLog)window.__gemLog.push(['loss',RACE.t,had,r.gems])}
  if(r.me||dist2(r,st)<900)for(let k=0;k<Math.min(4,had-r.gems);k++)emit(v3(r.x,r.ey+r.y+1.2,r.z),'#7ff6ff',v3((Math.random()-.5)*6,3+Math.random()*3,(Math.random()-.5)*6),.6,.35,9,true)}
function gemTick(dt){for(let gk=0;gk<gems.length;gk++){const g=gems[gk];if(g.t>0){g.t-=dt;if(g.t<=0)g.m.visible=true;continue}if(!g.m.visible||!RACE.go)continue;const gp=g.m.position;
  for(const r of racers){if(r.fin||r.fall)continue;const dx=gp.x-r.x,dz=gp.z-r.z;if(dx*dx+dz*dz<3.2&&r.y<2){g.m.visible=false;g.t=7;if(r.gems<GEM.max)r.gems++;
    if(r.me){gemHud();beep(1660,.08,.04);if(window.__gemLog)window.__gemLog.push(['pick',RACE.t,r.gems])}if(r.me||dist2(r,st)<900)for(let k=0;k<5;k++)emit(gp.clone(),'#7ff6ff',v3((Math.random()-.5)*4,2+Math.random()*2,(Math.random()-.5)*4),.4,.35,6,true);break}}}}
function aheadOf(r){const s=standings();const q=s[r.place-2];return q&&!q.fin?q:null}
function behindOf(r){const q=standings()[r.place];return q&&!q.fin?q:null}
// the front slot; with the look-back button held (player only) a Ringkugel flies backwards and a Spürkugel hunts the rider behind
function useItem(r){if(!r.item||r.stun>0||!RACE.go||r.fin)return;const back=r.me&&(lookBack()||aimY()>0),fwd=r.me&&aimY()<0;
  if(r.item==='rball'||r.item==='beetle'||r.item==='hook'){const t=r.item==='rball'&&back?behindOf(r):aheadOf(r);if(!t){if(r.me)flash(back&&r.item==='rball'?'Niemand hinter dir: Item bleibt in der Hand':'Niemand vor dir: Item bleibt in der Hand','#ffd0c8');return}}
  if(r.item==='hook'&&aheadOf(r).prog-r.prog>35){if(r.me)flash('Greifarm: zu weit weg (bis 35 m)','#ffd0c8');return}
  const it=r.item;r.item=null;
  if(it==='turbo'){r.boost=Math.max(r.boost,1.05);r.bMul=1.38;r.bCol='#2fe0c8';r.kick=.35;if(r.me)sfx('turbo','item')}
  else if(it==='oil'||it==='mine')throwTrap(r,it,fwd);
  else if(it==='drone'){const lead=standings().find(q=>q!==r&&!q.fin);if(lead){const m=mkDrone();m.position.set(r.x,r.ey+2.2,r.z);drones.push({type:'drone',owner:r,target:lead,prog:r.prog+2,mesh:m,phase:'fly',t:0,from:new T.Vector3(),lat:latOf(r)});if(r.me||lead.me||dist2(r,st)<900)sfx('use_drone');if(r.me)flash('Jäger-Drohne auf '+lead.name+'!','#7fd0ff')}}
  else if(it==='hammer'){r.ham=0;if(r.me||dist2(r,st)<900)sfx('swing')}
  else if(it==='comet'){r.cap=3.2;r.dDir=0;r.pick=false;r.stun=0;if(!r.comet)r.comet=mkComet();r.comet.visible=true;r.model.B.visible=false;if(r.me||dist2(r,st)<900)sfx('use_comet')}
  else if(it==='gball'){const d=back?-1:1,hx=Math.sin(r.h)*d,hz=Math.cos(r.h)*d,m=mkBall('gball');S.add(m);balls.push({type:'gball',owner:r,m,x:r.x+hx*1.9,z:r.z+hz*1.9,dx:hx,dz:hz,v:Math.max(48,r.spd+18),idx:r.idx,age:0,bn:0});if(r.me||dist2(r,st)<900)sfx('use_gball')}
  else if(it==='rball'){const d=back?-1:1,tg=back?behindOf(r):aheadOf(r),m=mkBall('rball');S.add(m);m.position.set(r.x,r.ey+.6,r.z);balls.push({type:'rball',owner:r,target:tg,m,dir:d,prog:r.prog+5*d,lat:latOf(r),phase:'fly',t:0,from:new T.Vector3(),idx:r.idx,age:0,s0:m.position.clone(),v:Math.max(66,r.spd+22)});if(r.me||tg.me||dist2(r,st)<900)sfx('use_rball');if(r.me)flash('Spürkugel auf '+tg.name+'!','#ff9a8a')}
  else use16(r,it);
  promote(r);if(r.me)hudItem()}

// v24 Bombe: explosion with a small smoke cloud and sparks; hits everyone within ~3 m (the carrier is spared when it was carrying it)
function bombBlow(p,owner,skip){for(const q of racers)if(q!==skip&&dist2(q,p)<31&&Math.abs(q.ey+q.y-p.y)<3)hitRacer(q,'mine','item',owner,p);
  if(dist2(p,st)<2500){boom(p,'#ffb020');for(let k=0;k<30;k++)emit(v3(p.x,p.y+.4,p.z),k%2?'#6b6f7a':'#3a3d46',v3((Math.random()-.5)*8,1.5+Math.random()*3.5,(Math.random()-.5)*8),1.8,1.8+Math.random()*1.2,-1.2,false);sfx('boom')}}
