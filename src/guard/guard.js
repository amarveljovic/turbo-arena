// ---------- one rider's physics (identical values for everyone); called in fixed small steps ----------
// ---------- v16 Kronenwächter: own propeller robot (not one of the twelve). Countdown 3-2-1 above the grid from the race clock,
// then flies off upwards to the side; on a real fall it catches the rider, lifts him and sets him down on the right level,
// facing the way to drive (about 2 s), with a spring-in on landing. A small pool, so several falls at once work. ----------
const GUARD={list:[],cdG:null,catchT:.5};
function mkGuard(){const g=new T.Group(),b=new T.Group();g.add(b);
  const body=add(new T.SphereGeometry(.8,24,16),phys('#f4efe4',{roughness:.35}),b,0,0,0);body.scale.set(1,.86,.95);
  add(new T.TorusGeometry(.8,.09,8,28),fxM.gold,b,0,-.05,0).rotation.x=Math.PI/2;
  add(new T.SphereGeometry(.62,20,12,-1.1,2.2,.7,1.2),mat('#1b2a4a',{roughness:.15,metalness:.3}),b,0,.05,.22,false);
  [-.2,.2].forEach(x=>add(new T.SphereGeometry(.09,10,8),glow('#7ff6ff',2),b,x,.12,.8,false));
  const cr=mkCrownM(1.15);cr.position.set(0,.8,0);b.add(cr);if(MSH.guard){b.children.forEach(o=>o.visible=false);b.add(mshFit('guard',2.1,false))}
  const rot=[];[-1,1].forEach(s=>{add(new T.CylinderGeometry(.06,.06,1,8),fxM.iron,b,s*1.15,.25,0).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.14,.18,.3,12),fxM.iron,b,s*1.7,.35,0);
    const rr=new T.Group();rr.position.set(s*1.7,.55,0);b.add(rr);for(let k=0;k<3;k++){const bl=add(new T.BoxGeometry(1.3,.04,.22),fxM.rotor,rr,0,0,0,false);bl.rotation.y=k*2.094;bl.position.set(Math.cos(k*2.094)*.55,0,-Math.sin(k*2.094)*.55)}rot.push(rr)});
  const claws=[-1,1].map(s=>{const c=add(new T.TorusGeometry(.35,.06,6,14,Math.PI),fxM.gold,b,s*.32,-.85,0);c.rotation.set(0,Math.PI/2,Math.PI);return c});
  const lamps=[];const pan=add(new T.BoxGeometry(1.9,.62,.14),mat('#1b2a4a',{roughness:.5}),b,0,-1.35,0);[-.6,0,.6].forEach(x=>lamps.push(add(new T.SphereGeometry(.2,12,8),new T.MeshStandardMaterial({color:'#3a2020',emissive:'#ff2020',emissiveIntensity:0}),b,x,-1.35,.12,false)));
  [pan,...lamps].forEach(o=>o.visible=false);g.visible=false;S.add(g);return {g,b,rot,claws,lamps,pan,r:null,rel:-1,from:new T.Vector3(),to:new T.Vector3()}}
function guardInit(){if(!GUARD.list.length)for(let k=0;k<3;k++)GUARD.list.push(mkGuard());GUARD.cdG=GUARD.list[0]}
// where the rider is set down: the last safe track point (right level: bridge or road below), a little back, towards the middle
function rsTarget(r){let i=r.safeI??r.idx;if(i>=8)i-=6;
  if(r.fside){const b=SEC.bellI,f=r.idx;if((f-b)*(i-b)<=0||Math.abs(i-b)<7)i=f>b?b+7:b-7}   // v24.9: the carry never crosses a bell tower
  const lat=Math.max(-7,Math.min(7,(r.safeLat??0)*.6));return {i,lat,p:at(i,lat),y:rampH(i,lat)}}
function guardTick(dt,t){if(!GUARD.list.length)return;
  // countdown: hovers over the grid in front of the last rows, numbers on its lamps come from RACE.cd
  const G=GUARD.cdG,gi=GRID[PLAYER_SLOT][0]+14;if(!RACE.wait&&(!RACE.go||RACE.t<2.2)){const g=G.g,base=at(gi,0,4.4),yw=yawAt(gi)+Math.PI;G.r=G.r||'cd';g.scale.setScalar(1.35);
    if(!RACE.go){g.position.set(base.x,base.y+Math.sin(t*2.2)*.15,base.z);g.rotation.y=yw;const c=Math.ceil(RACE.cd),n=c>3?0:4-c;G.lamps.forEach((l,k)=>{l.material.emissiveIntensity=k<n?2.4:0;l.material.emissive.set('#ff2020')})}
    else{const k=Math.min(1,RACE.t/2),e=k*k;g.position.set(base.x+Math.sin(yw-1.2)*e*40,base.y+e*26,base.z+Math.cos(yw-1.2)*e*40);g.rotation.y=yw+e*1.2;G.lamps.forEach(l=>{l.material.emissive.set('#20ff50');l.material.emissiveIntensity=2.4})}
    g.visible=true;G.pan.visible=true;G.lamps.forEach(l=>l.visible=true);G.b.rotation.z=Math.sin(t*1.7)*.06}
  else if(G.r==='cd'){G.r=null;G.g.visible=false;G.g.scale.setScalar(1);G.pan.visible=false;G.lamps.forEach(l=>l.visible=false)}
  for(const q of GUARD.list){q.rot.forEach((rr,k)=>rr.rotation.y+=dt*(k?-38:38));if(!q.r||q.r==='cd')continue;const r=q.r;
    if(r.fall){const ft=r.fallT,hp=v3(r.x+(r.vox||0),r.ey+r.y+2.25,r.z+(r.voz||0));
      if(ft<GUARD.catchT){const k=ft/GUARD.catchT,e=1-(1-k)*(1-k);q.g.position.copy(q.from).lerp(hp,e)}else q.g.position.copy(hp);
      q.g.rotation.y=r.h;q.b.rotation.x=ft<GUARD.catchT?.35:Math.sin(t*6)*.05;q.claws.forEach((c,k)=>c.rotation.z=Math.PI+(ft<GUARD.catchT?.5:0)*(k?1:-1));q.g.visible=true}
    else{if(q.rel<0){q.rel=0;q.to.copy(q.g.position)}q.rel+=dt;const e=q.rel*q.rel;q.g.position.set(q.to.x,q.to.y+e*14,q.to.z);q.b.rotation.x=-.3;if(q.rel>1.3){q.g.visible=false;q.r=null}}}}
function guardCall(r){const q=GUARD.list.find(x=>!x.r)||GUARD.list.find(x=>x.r&&x.r!=='cd'&&!x.r.fall);if(!q)return;q.r=r;q.rel=-1;q.from.set(r.x+Math.sin(r.vh)*12,r.ey+r.y+10,r.z+Math.cos(r.vh)*12);q.g.position.copy(q.from);q.g.visible=true}
