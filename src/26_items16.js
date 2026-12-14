// ---------- v16: the 16 new items (meshes, use, flight, effect, clean-up) ----------
Object.assign(fxM,{gold:phys('#ffc21a',{roughness:.22,metalness:.7}),goldD:phys('#e09a00',{roughness:.3,metalness:.6}),gemR:glow('#ff3b6b',1.2),gemB:glow('#3aa8ff',1.2),gemG:glow('#3ce6a0',1.2),
  curse:phys('#ffc21a',{roughness:.2,metalness:.75,emissive:'#8a2be2',emissiveIntensity:.55}),iron:mat('#5b6273',{roughness:.4,metalness:.7}),
  beetle:phys('#2a8f86',{roughness:.15,metalness:.4}),wing:new T.MeshBasicMaterial({color:'#e8f6ff',transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false}),
  holo:new T.MeshBasicMaterial({color:'#5ff2ff',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}),
  rope:new T.MeshBasicMaterial({color:'#ff3b30',transparent:true,opacity:.85,depthWrite:false}),glass:mat('#e6f6ff',{roughness:.1,transparent:true,opacity:.6}),cloud:mat('#5b6273',{roughness:.8}),
  confetti:new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})});
Object.assign(fxG,{crown:crownGeo(),rope:new T.CylinderGeometry(.04,.04,1,6,1,true),bug:new T.SphereGeometry(.32,14,10),wing:new T.PlaneGeometry(.55,.3)});
fxG.rope.translate(0,.5,0).rotateX(Math.PI/2);
function mkCrownM(s=1,m=fxM.gold){const g=new T.Group();const c=add(fxG.crown,m,g,0,0,0);c.scale.set(s,s,s*.9);[[fxM.gemR,-.25],[fxM.gemB,0],[fxM.gemG,.25]].forEach(([gm,x])=>add(fxG.drop,gm,g,x*s,-.05*s,.12*s,false).scale.setScalar(.25*s));return g}
function mkBug(s=1){const g=new T.Group();if(MSH.beetle){g.add(mshFit('beetle',1.8*s,false));g.userData.w=[];return g}add(fxG.bug,fxM.beetle,g).scale.set(s,s*.7,s*1.25);const w=[-1,1].map(k=>{const m=add(fxG.wing,fxM.wing,g,k*.3*s,.18*s,0,false);m.scale.setScalar(s);return m});g.userData.w=w;return g}
// v24.2: the fake box is built from the very parts of the real item boxes (cube, gold frame, crown) so it fools at first glance;
// with experience it is easy to tell apart: duller frame, slightly pinkish glass, crown tilted
const fakeShM=boxM.clone(),fakeFrM=mat('#cdbb8a',{metalness:.9,roughness:.35,emissive:'#5a3a08',emissiveIntensity:.3}),fakeCoreM=coreM.clone();fakeShM.color.set('#ffd9e6');fakeCoreM.emissiveIntensity=.8;
function mkFake(s=1){const g=new T.Group(),o=new T.Group();o.position.y=1.3*s;o.scale.setScalar(.94*s);g.add(o);add(boxG,fakeShM,o,0,0,0,false);add(boxFG,fakeFrM,o,0,0,0,false);
  const c=add(coreG,fakeCoreM,o,0,0,0,false),co=add(coreG,coreO,o,0,0,-.03,false);co.scale.setScalar(1.14);c.rotation.z=co.rotation.z=.4;return g}
function mkJar(s=1){const g=new T.Group();add(new T.CylinderGeometry(.2*s,.2*s,.46*s,14),fxM.glass,g);add(fxG.drop,fxM.cloud,g,0,.06*s,0,false).scale.set(.6*s,.4*s,.6*s);add(new T.CylinderGeometry(.21*s,.21*s,.06*s,14),fxM.wood,g,0,.26*s,0);return g}
Object.assign(HANDMK,{turbo:()=>new T.Group(),turbo3:()=>new T.Group(),   // the three capsules circle the car instead (orbTick)
 
 double:()=>{const g=new T.Group();add(new T.OctahedronGeometry(.2,0),fxM.holo,g).scale.y=1.4;add(new T.OctahedronGeometry(.12,0),fxM.prism,g);return g},fakebox:()=>mkFake(.3),
 beetle:()=>mkBug(.7),hook:()=>{const g=new T.Group();add(new T.TorusGeometry(.14,.045,6,14,Math.PI*1.3),fxM.iron,g);add(new T.CylinderGeometry(.03,.03,.3,6),fxM.iron,g,0,.2,0);return g},
 curse:()=>mkCrownM(.55,fxM.curse),weather:()=>mkJar(.8)});
// v23.5: the beetle sits with its underside on the rear of the target's kart/bike
const BR=new T.Vector3(),BUG_BACK=1.25,BUG_UP=.85;function bugRear(v,t){return v.set(t.x-Math.sin(t.h)*BUG_BACK,t.ey+t.y+BUG_UP,t.z-Math.cos(t.h)*BUG_BACK)}
// v23.5: the cursed crown is black with a glowing eye on front and back (the raw model has no eye of its own)
function curseEyes(root){const eye=new T.Group(),ge=new T.SphereGeometry(1,16,10),a=new T.MeshBasicMaterial({color:'#e05bff',toneMapped:false}),c=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),k=new T.MeshBasicMaterial({color:'#08040c',toneMapped:false});
  const e1=new T.Mesh(ge,a);e1.scale.set(.3,.15,.06);const e2=new T.Mesh(ge,c);e2.scale.set(.22,.1,.07);const e3=new T.Mesh(ge,k);e3.scale.set(.045,.1,.08);eye.add(e1,e2,e3);
  for(const z of[1,-1]){const q=eye.clone();q.position.set(0,CURSE_EYE_Y,z*CURSE_EYE_Z);if(z<0)q.rotation.y=Math.PI;root.add(q)}}
const CURSE_EYE_Y=-.2,CURSE_EYE_Z=1.0;
// v24.7 final approach of the homing items: straight at the target at constant speed (always faster than the kart, never trailing behind it); o.t / o.ft = time to impact
function homeTo(p,to,v,dt,o,key='t'){const dx=to.x-p.x,dy=to.y-p.y,dz=to.z-p.z,L=Math.hypot(dx,dy,dz),s=v*dt;if(L<=s+.9){p.copy(to);o[key]=0}else{p.x+=dx/L*s;p.y+=dy/L*s;p.z+=dz/L*s;o[key]=(L-.9)/v}}
const X16=[];  // flying v16 items: boomerang, barrel, beetle, hook, curse
const IDUR={double:7,beetle:5,curse:8,weather:5};
// one hit event for pose, minimap, sound and gems (gems are inside hitRacer); blocked hits give no reaction at all
function hitEv(v,by){v.mmWob=.6;v.react={k:'flinch',t:.5};if(by&&by!==v&&!by.fin&&!(by.react&&by.react.k==='flinch'&&by.react.t>0))by.react={k:'cheer',t:.9};
  if(by&&by.me&&!v.me&&!(hitEv.cd>RACE.t)){hitEv.cd=RACE.t+.5;beep(1320,.09,.05);setTimeout(()=>beep(1760,.12,.05),90)}if(window.__hitLog)window.__hitLog.push([RACE.t,v.id,by?by.id:-1])}
// effect without a spin (mirror beetle, horn push): same blocking rules as an item hit, same event, no gem loss
function affect(v,by){if(prot(v)||v.fin||v.fall)return false;hitEv(v,by);return true}
function decoyHit(r){if(!(r.decoy>0)||Math.random()>=.3)return false;r.decoy=0;if(r.me||dist2(r,st)<2500){shatter(v3(r.x+1.6,r.ey+r.y+1,r.z),'#5ff2ff');sfx('pop')}if(r.me)flash('Doppel-Ich hat es abgefangen!','#9ff3ff');return true}
function srDone(d){RACE.srBusy=d+20}
function use16(r,it){const me=r.me,near=me||dist2(r,st)<900,hx=Math.sin(r.h),hz=Math.cos(r.h);
  switch(it){
  case 'turbo3':r.boost=Math.max(r.boost,1.05);r.bMul=1.38;r.bCol='#2fe0c8';r.kick=.35;if(me)sfx('turbo','item');r.icount=(r.icount||3)-1;if(r.icount>0){r.item='turbo3';if(me)hudItem();else r.ai.useT=1+Math.random()*1.5}break;
  case 'double':r.decoy=IDUR.double;if(near)sfx('shield');break;
  case 'fakebox':throwTrap(r,it);break;
  case 'beetle':{const tg=aheadOf(r);if(!tg)break;const m=mkBug();S.add(m);m.position.set(r.x,r.ey+r.y+1.6,r.z);X16.push({k:'beetle',owner:r,target:tg,m,prog:r.prog+5,lat:latOf(r),phase:'fly',t:0,from:new T.Vector3(),s0:m.position.clone(),v:Math.max(72,r.spd+24)});if(near||tg.me)sfx('use_beetle');if(me)flash('Spiegelkäfer auf '+tg.name+'!','#9ff3e0');break}
  case 'hook':{const tg=aheadOf(r);if(!tg)break;const m=new T.Mesh(fxG.rope,fxM.rope.clone());m.frustumCulled=false;S.add(m);X16.push({k:'hook',owner:r,target:tg,m,phase:'final',t:0});if(near||tg.me)sfx('use_hook');break}
  case 'curse':{const tg=standings().find(q=>q!==r&&!q.fin);if(!tg)break;const m=MSH.curse?mshFit('curse',2.4,false):mkCrownM(2.2,fxM.curse);m.userData.s0=m.scale.x;S.add(m);m.position.set(tg.x,tg.ey+tg.y+CURSE_HEAD,tg.z);m.scale.setScalar(.01);RACE.cChain=new Set([r.id,tg.id]);X16.push({k:'curse',owner:r,target:tg,m,phase:'final',t:PRJ.curse.fin});RACE.srBusy=999;sfx('use_curse');flash('Königsfluch auf '+tg.name+'!','#e0b3ff');break}
  case 'weather':RACE.rain=IDUR.weather;RACE.rainBy=r;srDone(IDUR.weather);sfx('use_weather');flash(me?'Wetterumschwung: nur du hast Grip!':'Regen! Weniger Grip','#9fb8ff');break
  }}
// flights of the new items; called once per step after the other projectiles
function step16(dt){for(let i=X16.length-1;i>=0;i--){const o=X16[i];o.t+=dt;let dead=false;
  if(o.k==='beetle'){const tg=o.target;o.m.userData.w.forEach((w,j)=>w.rotation.x=Math.sin(o.t*60+j)*.6);
    if(o.phase==='ride'){if(!(tg.invert>0)||tg.fall||tg.fin){dead=true;if(dist2(tg,st)<2500)burst(o.m.position,'#2a8f86')}else{bugRear(o.m.position,tg);o.m.rotation.y=tg.h;o.m.position.y+=Math.sin(o.t*9)*.04}}
    else if(!tg||tg.fin)dead=true;
    else if(o.phase==='fly'){o.prog+=o.v*dt;const gap=tg.prog-o.prog;o.lat+=(latOf(tg)-o.lat)*Math.min(1,dt*3);const fi=((o.prog%LEN)+LEN)%LEN/LEN*N,j=Math.floor(fi);o.m.position.copy(at(j,o.lat,1.8));if(o.t<.2)o.m.position.lerpVectors(o.s0,o.m.position,o.t/.2);   // v24.7 leaves the kart straight ahead, never behind it
o.m.rotation.y=yawAt(j);if(gap<26){o.phase='final';o.t=0;o.ft=PRJ.beetle.fin;o.from.copy(o.m.position)}}
    else{bugRear(BR,tg);homeTo(o.m.position,BR,o.v,dt,o,'ft');o.m.rotation.y+=(tg.h-o.m.rotation.y)*Math.min(1,dt*6);
      if(o.ft<=0){if(!decoyHit(tg)&&affect(tg,o.owner)){tg.invert=IDUR.beetle;tg.invN=0;tg.invS=0;o.phase='ride';o.t=0;if(tg.me){sfx('hit');flash('Spiegelkäfer! Lenkung vertauscht: schnell hin und her schütteln','#9ff3e0')}}else{dead=true;if(dist2(tg,st)<2500)burst(o.m.position,'#2a8f86')}}}}
  else if(o.k==='hook'){const w=o.owner,tg=o.target;if(tg.fin||w.fin||w.fall||tg.fall){dead=true}else{const tl=PRJ.hook.fin-o.t,sx=Math.sin(w.vh),cz=Math.cos(w.vh);
    // v24.6 Greifarm (v24.7: from the kart front): the arm leaves the kart, the hose grows towards the rider ahead (claw head at its tip), the claw closes, hose and claw are pulled back
    const a=v3(w.x+sx*1.7,w.ey+w.y+1,w.z+cz*1.7),b=v3(tg.x,tg.ey+tg.y+1.2,tg.z);if(tl>0)o.b=b;else b.copy(o.b||b);
    const d=a.distanceTo(b),u=-tl,ez=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},ext=tl>0?ez(o.t/.45):1-ez((u-.15)/.3),len=Math.max(.1,d*ext);
    if(!o.h){if(MSH.hook){o.h=mshFit('hook',2.2,false);o.h.traverse(x=>{if(x.isMesh)o.mesh=x});o.h.children[0].position.z-=.35}else o.h=new T.Group();S.add(o.h)}   // v24.7: empty group while the model is still streaming in
    o.m.position.copy(a);o.m.lookAt(b);o.m.scale.set(2.4,2.4,Math.max(.1,len-.5));
    o.h.position.copy(a).lerp(b,len/d);o.h.lookAt(b);if(o.mesh){o.mesh.morphTargetInfluences[0]=1;o.mesh.morphTargetInfluences[1]=u>0?Math.min(1,u/.12):0}
    o.m.material.color.set('#5e5232');
    o.left=tl;if(tl<=0&&!o.done){o.done=true;if(!decoyHit(tg)&&affect(tg,w)){const k=tg.item&&tg.roll<=0?tg.item:null;if(k){const n=tg.icount;tg.item=null;tg.icount=0;if(tg.me){hudItem();flash(w.name+' hat dein Item geklaut!','#ff9a8a')}if(w.roll<=0&&grant(w,k,k==='turbo3'?Math.max(1,n):0)&&w.me){hudItem();sfx('lock')}}w.spd=Math.min(w.spd+6,MAX*1.15);
      if(dist2(w,st)<2500){sfx('clang');for(let q=0;q<6;q++)emit(a.clone().lerp(b,q/6),'#7fffd0',v3(0,1,0),.4,.35,0,true)}}}if(u>.45)dead=true}}
  else if(o.k==='curse'){const tg=o.target;if(o.phase==='ride'){if(!(tg.curse>0)||tg.fin){dead=true;srDone(0)}else{if(o.on!==tg){o.on=tg}o.m.scale.setScalar(o.m.userData.s0*.55);o.m.position.set(tg.x,tg.ey+tg.y+CURSE_HEAD+Math.sin(o.t*3)*.18,tg.z);o.m.rotation.y+=dt*2}}
    else if(tg.fin){dead=true;srDone(0)}
    else{o.ft=(o.ft??PRJ.curse.fin)-dt;o.left=o.ft;const k=1-Math.max(0,o.ft)/PRJ.curse.fin,e=k*k*(3-2*k);o.m.position.set(tg.x,tg.ey+tg.y+CURSE_HEAD,tg.z);o.m.scale.setScalar(o.m.userData.s0*(.2+.35*e));o.m.rotation.y+=dt*6;   // v24.7 teleport: pops up above the target at once
      if(o.ft<=0){if(affect(tg,o.owner)){tg.curse=IDUR.curse;o.phase='ride';o.target=tg;sfx('boom');if(tg.me)flash('Königsfluch: schwer und langsamer. Ramm jemanden, um ihn loszuwerden!','#e0b3ff')}else{dead=true;srDone(0);if(dist2(tg,st)<2500)shatter(o.m.position,'#b34dff')}}}}
  if(dead){S.remove(o.m);if(o.h)S.remove(o.h);X16.splice(i,1)}}
  // v21.2 trails: comet rainbow, Spürkugel red sparks, drone blue glints
  for(const r of racers)if(r.cap>0&&Math.random()<.8)emit(v3(r.x-Math.sin(r.h)*2,r.ey+r.y+1.2,r.z-Math.cos(r.h)*2),['#ff5fa2','#ffd23a','#3ce6a0','#3a9bff','#b98cff'][Math.random()*5|0],v3((Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2),.5,.4,0,true);
  for(const b of balls)if(dist2(b.m.position,st)<3600){const g=b.type==='gball';emit(b.m.position.clone(),g?'#5cf07a':'#ff6a5a',v3(0,.5,0),.3,.3,0,true);if(g||b.phase==='fly')emit(v3(b.m.position.x,b.m.position.y-.35,b.m.position.z),g?'#c8ffd4':'#ffc0b0',v3(0,.2,0),.45,.22,0,true)}   // v21.6 ground trail
  for(const d of drones)if(dist2(d.mesh.position,st)<3600&&Math.random()<.6)emit(d.mesh.position.clone(),'#7fd0ff',v3(0,-.5,0),.35,.25,0,true);
  // the curse jumps to whoever the cursed rider bumps (crown follows: the ride object reads the new target)
  if(RACE.rain>0){RACE.rain-=dt;if(RACE.rain<=0)RACE.rainBy=null}if(RACE.srBusy>0&&RACE.srBusy<900)RACE.srBusy-=dt}
const CURSE_HEAD=3.3;  // v24.7 crown floats above rider and vehicle (height above the ground point)
function passCurse(a,b){if(!(a.curse>0)||b.curse>0||a.cCd>RACE.t||b.fin||RACE.cChain?.has(b.id))return;RACE.cChain?.add(b.id);b.curse=a.curse;a.curse=0;b.cCd=RACE.t+1;const o=X16.find(x=>x.k==='curse'&&x.target===a);if(o)o.target=b;if(a.me||b.me){sfx('clang');flash(a.me?'Fluch weitergegeben!':'Du hast den Königsfluch!','#e0b3ff')}}
// ---------- two item slots: front = used by the button, back = moves up as soon as the front is free ----------
// a bot gets its own wait before it uses the item (its "plan"); the hammer is used by the hammer logic itself (a.hamAt)
function aiArm(r,k){const a=r.ai;a.hamAt=null;a.useT=k==='turbo'?.3+Math.random()*1.7:k==='oil'||k==='mine'?8+Math.random()*7:k==='hammer'?1e9:k==='gball'?.8+Math.random()*2:k==='double'?2+Math.random()*6:k==='fakebox'?6+Math.random()*8:.5+Math.random()*1.8}
// puts an item into the first free slot; false when both are full
function grant(r,k,n=0){if(!r.item){r.item=k;r.icount=n}else if(!r.item2){r.item2=k;r.icount2=n}else return false;if(!r.me&&r.item===k)aiArm(r,k);return true}
function promote(r){if(r.item||!r.item2)return false;r.item=r.item2;r.icount=r.icount2;r.item2=null;r.icount2=0;if(!r.me)aiArm(r,r.item);return true}
// v21.2 fairness: far behind the leader counts as a worse place (stronger items), the box draw itself stays the weight table
function fairPlace(r){const lead=standings()[0];if(!lead||lead===r||r.fin)return r.place;const g=lead.prog-r.prog;return Math.min(12,r.place+(g>220?3:g>110?1:0))}
function giveItem(r,two){r.roll=1.15;const gp=Math.max(0,(standings()[0]?.prog||0)-r.prog);r.rollItem=drawItem(fairPlace(r),[r.item,r.item2],Math.random,r.place,gp,r.lap);r.rollItem2=two&&!r.item?drawItem(fairPlace(r),[r.rollItem],Math.random,r.place,gp,r.lap):null;if(r.rollItem==='drone'||r.rollItem2==='drone')RACE.droneN=(RACE.droneN|0)+1;r.rollPlace=r.place;if(r.me){sfx('pickup');rollUI.t=0;rollUI.last=-1}}
