// ---------- hits, recovery, items ----------
// v15.1: an effective item hit costs 3 gems (never below 0) and gives 3.5 s of protection against further ITEM hits (no new
// stun, speed loss or gem loss; items landing in the same moment count once). Obstacles (the bell) keep their own rule.
function hitRacer(r,type,src='item',by=null){if(prot(r)||r.stun>0||r.recover>0||r.fin||r.fall)return false;if(src==='item'){if(r.hitProt>0)return false;if(r.bubble>0){popBubble(r);return false}r.hitProt=GEM.prot}gemLoss(r);hitEv(r,by);r.stun=DUR[type];r.stunType=type;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;
  if(type==='mine'||type==='drone'){r.vy=5.5;r.ground=false;r.air=false}if(type==='ball'){r.vy=3.2;r.ground=false;r.air=false}if(type==='slip')r.slideDir=Math.random()<.5?-1:1;
  if(r.me){sfx('hit');flash({slip:'Ausgerutscht!',mine:'Bumm!',drone:'Getroffen!',zap:'Geblitzt!',tumble:'Gerammt!',ball:'Getroffen!'}[type],'#ffd23a')}return true}
function throwTrap(r,type){const fx=Math.sin(r.vh),fz=Math.cos(r.vh),d=type==='oil'?6.5:8,from=v3(r.x-fx*1.6,r.ey+1.4,r.z-fz*1.6),to=v3(r.x-fx*d,0,r.z-fz*d);to.y=EL[nearestXZ(to.x,to.z,r.idx)];
  const mesh=type==='oil'?mkOil():type==='duck'?mkDuck():type==='fakebox'?mkFake():mkMine();if(type==='duck'||type==='fakebox')S.add(mesh);mesh.position.copy(from);const t={type,mesh,from,to,f:0,state:'fly',age:0,owner:r,safe:1.0};traps.push(t);if(traps.length>18){const o=traps.shift();S.remove(o.mesh)}
  if(r.me||dist2(r,st)<900)sfx('throwIt')}
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
// the rider directly ahead by race progress (Spürkugel target); null when leading
// ---------- gems: counter per rider for the running race (0..10) ----------
function gemHud(force){const n=st.gems;if(!force&&gemHud.n===n)return;const up=gemHud.n!==undefined&&n>gemHud.n;gemHud.n=n;$('gemN').textContent=String(n).padStart(2,'0');const b=$('gemBox');b.classList.toggle('max',n>=GEM.max);if(force){b.classList.remove('pop');return}if(up&&n>=GEM.max)flash('10 Edelsteine: Tempo-Bonus!','#7ff6ff')}
function gemLoss(r){if(r.fin||r.gems<=0)return;const had=r.gems;r.gems=Math.max(0,r.gems-GEM.loss);r.gemLost=had-r.gems;if(r.me){gemHud();const b=$('gemBox');b.classList.remove('lose');void b.offsetWidth;b.classList.add('lose');if(window.__gemLog)window.__gemLog.push(['loss',RACE.t,had,r.gems])}
  if(r.me||dist2(r,st)<900)for(let k=0;k<Math.min(4,had-r.gems);k++)emit(v3(r.x,r.ey+r.y+1.2,r.z),'#7ff6ff',v3((Math.random()-.5)*6,3+Math.random()*3,(Math.random()-.5)*6),.6,.35,9,true)}
function gemTick(dt){for(let gk=0;gk<gems.length;gk++){const g=gems[gk];if(g.t>0){g.t-=dt;if(g.t<=0)g.m.visible=true;continue}if(!g.m.visible||!RACE.go)continue;const gp=g.m.position;
  for(const r of racers){if(r.fin||r.fall)continue;const dx=gp.x-r.x,dz=gp.z-r.z;if(dx*dx+dz*dz<(r.magnet>0?196:3.2)&&r.y<2){g.m.visible=false;g.t=7;if(r.gems<GEM.max)r.gems++;
    if(r.me){gemHud();beep(1660,.08,.04);if(window.__gemLog)window.__gemLog.push(['pick',RACE.t,r.gems])}if(r.me||dist2(r,st)<900)for(let k=0;k<5;k++)emit(gp.clone(),'#7ff6ff',v3((Math.random()-.5)*4,2+Math.random()*2,(Math.random()-.5)*4),.4,.35,6,true);break}}}}
function aheadOf(r){const s=standings();const q=s[r.place-2];return q&&!q.fin?q:null}
function useItem(r){if(!r.item||r.roll>0||r.stun>0||!RACE.go||r.fin)return;
  if((r.item==='rball'||r.item==='beetle'||r.item==='hook')&&!aheadOf(r)){if(r.me)flash('Niemand vor dir: Item bleibt in der Hand','#ffd0c8');return}
  if(r.item==='hook'&&aheadOf(r).prog-r.prog>35){if(r.me)flash('Greifhaken: zu weit weg (bis 35 m)','#ffd0c8');return}
  const it=r.item;r.item=null;if(r.me)hudItem(null);
  if(it==='turbo'){r.boost=Math.max(r.boost,1.05);r.bMul=1.38;r.bCol='#2fe0c8';r.kick=.35;if(r.me)sfx('turbo','item')}
  else if(it==='shield'){r.shield=5;r.hitBy.clear();if(r.me)sfx('shield')}
  else if(it==='oil'||it==='mine')throwTrap(r,it);
  else if(it==='drone'){const lead=standings().find(q=>q!==r&&!q.fin);if(lead){const m=mkDrone();m.position.set(r.x,r.ey+2.2,r.z);drones.push({type:'drone',owner:r,target:lead,prog:r.prog+2,mesh:m,phase:'fly',t:0,from:new T.Vector3(),lat:latOf(r)});if(r.me||lead.me)sfx('launch');if(r.me)flash('Jäger-Drohne auf '+lead.name+'!','#7fd0ff')}}
  else if(it==='hammer'){r.ham=0;if(r.me||dist2(r,st)<900)sfx('swing')}
  else if(it==='comet'){r.cap=3.2;r.dDir=0;r.pick=false;r.stun=0;if(!r.comet)r.comet=mkComet();r.comet.visible=true;r.model.B.visible=false;if(r.me)sfx('launch')}
  else if(it==='zap'){for(const q of racers){if(q===r)continue;hitRacer(q,'zap')}sfx('zap');zapFx()}
  else if(it==='gball'){const hx=Math.sin(r.h),hz=Math.cos(r.h),m=mkBall('gball');S.add(m);balls.push({type:'gball',owner:r,m,x:r.x+hx*1.9,z:r.z+hz*1.9,dx:hx,dz:hz,v:Math.max(48,r.spd+18),idx:r.idx,age:0});if(r.me||dist2(r,st)<900)sfx('throwIt')}
  else if(it==='rball'){const tg=aheadOf(r),m=mkBall('rball');S.add(m);m.position.set(r.x,r.ey+.6,r.z);balls.push({type:'rball',owner:r,target:tg,m,prog:r.prog+2,lat:latOf(r),phase:'fly',t:0,from:new T.Vector3(),idx:r.idx,age:0});if(r.me||tg.me)sfx('launch');if(r.me)flash('Spürkugel auf '+tg.name+'!','#ff9a8a')}
  else use16(r,it)}
// v16: the 12 items of a lap fly in at the start and at each new lap of the player; the pause menu lists all laps
function showSet(lap){const set=IMODE.v==='rot'&&RACE.rot&&RACE.rot[lap-1];if(!set)return;$('isetT').textContent='Runde '+lap+' · diese 12 Items sind dabei';
  $('isetI').innerHTML=set.map((k,i)=>'<span'+(i<CORE.length?' class="core"':'')+' style="animation-delay:'+(i*.06).toFixed(2)+'s" title="'+ITEMS[k].n+'">'+icon(k)+'</span>').join('');
  const e=$('iset');e.classList.add('on');clearTimeout(showSet.t);showSet.t=setTimeout(()=>e.classList.remove('on'),3400)}
function fillSetList(){if(!RACE.rot)return;if(IMODE.v!=='rot'){$('pSet').textContent='Items: '+IMODE.names[IMODE.v]+' (alle 25 im Spiel)';return}$('pSet').innerHTML=RACE.rot.map((s,l)=>'<div>R'+(l+1)+': '+s.map(k=>'<span title="'+ITEMS[k].n+'">'+icon(k)+'</span>').join('')+'</div>').join('')}
function zapFx(){const z=$('zapfx');z.classList.remove('on');void z.offsetWidth;z.classList.add('on')}
