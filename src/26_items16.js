// ---------- v16: the 16 new items (meshes, use, flight, effect, clean-up) ----------
Object.assign(fxM,{gold:phys('#ffc21a',{roughness:.22,metalness:.7}),goldD:phys('#e09a00',{roughness:.3,metalness:.6}),gemR:glow('#ff3b6b',1.2),gemB:glow('#3aa8ff',1.2),gemG:glow('#3ce6a0',1.2),
  curse:phys('#ffc21a',{roughness:.2,metalness:.75,emissive:'#8a2be2',emissiveIntensity:.55}),wood2:mat('#a8693a',{roughness:.75}),iron:mat('#5b6273',{roughness:.4,metalness:.7}),
  duck:phys('#ffd23a',{roughness:.35}),beak:mat('#ff8a1a',{roughness:.5}),shades:mat('#1b2a4a',{roughness:.2,metalness:.4}),
  beetle:phys('#2a8f86',{roughness:.15,metalness:.4}),wing:new T.MeshBasicMaterial({color:'#e8f6ff',transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false}),
  bub:new T.MeshPhysicalMaterial({color:'#dff6ff',roughness:.05,iridescence:1,iridescenceIOR:1.4,transparent:true,opacity:.32,depthWrite:false,emissive:'#7fd8ff',emissiveIntensity:.12}),
  pink:phys('#ffb3d4',{roughness:.45}),holo:new T.MeshBasicMaterial({color:'#5ff2ff',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}),
  rope:new T.MeshBasicMaterial({color:'#ff3b30',transparent:true,opacity:.85,depthWrite:false}),horn:phys('#ff5fa2',{roughness:.35}),sand:glow('#5ff2ff',1.2),glass:mat('#e6f6ff',{roughness:.1,transparent:true,opacity:.6}),cloud:mat('#5b6273',{roughness:.8}),
  confetti:new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})});
Object.assign(fxG,{crown:crownGeo(),barrel:new T.CylinderGeometry(.62,.62,1.3,16),bring:new T.TorusGeometry(.63,.05,6,20),duckB:new T.SphereGeometry(.55,16,12),duckH:new T.SphereGeometry(.34,14,10),beak:new T.ConeGeometry(.12,.3,8),
  bub:new T.IcosahedronGeometry(2.1,3),cush:new T.TorusGeometry(1.55,.32,10,24),rope:new T.CylinderGeometry(.04,.04,1,6,1,true),bug:new T.SphereGeometry(.32,14,10),wing:new T.PlaneGeometry(.55,.3)});
fxG.rope.translate(0,.5,0).rotateX(Math.PI/2);
function mkCrownM(s=1,m=fxM.gold){const g=new T.Group();const c=add(fxG.crown,m,g,0,0,0);c.scale.set(s,s,s*.9);[[fxM.gemR,-.25],[fxM.gemB,0],[fxM.gemG,.25]].forEach(([gm,x])=>add(fxG.drop,gm,g,x*s,-.05*s,.12*s,false).scale.setScalar(.25*s));return g}
function mkBarrel(s=1){const g=new T.Group(),q=new T.Group();g.add(q);if(MSH.barrel){const m=mshFit('barrel',1.35*s,false);m.rotation.z=Math.PI/2;q.add(m);g.userData.spin=q;return g}const b=add(fxG.barrel,fxM.wood2,q);b.rotation.z=Math.PI/2;b.scale.setScalar(s);[-.4,.4].forEach(x=>{const r=add(fxG.bring,fxM.iron,q,x*s,0,0,false);r.rotation.y=Math.PI/2;r.scale.setScalar(s)});g.userData.spin=q;return g}
function mkDuck(s=1){const g=new T.Group();if(MSH.duck){g.add(mshFit('duck',1.3*s));return g}add(fxG.duckB,fxM.duck,g,0,.5*s,0).scale.set(s,s*.8,s*1.15);add(fxG.duckH,fxM.duck,g,0,1.0*s,.3*s).scale.setScalar(s);const b=add(fxG.beak,fxM.beak,g,0,.95*s,.66*s,false);b.rotation.x=Math.PI/2;b.scale.setScalar(s);
  add(new T.BoxGeometry(.5*s,.1*s,.08*s),fxM.shades,g,0,1.06*s,.6*s,false);return g}
function mkBug(s=1){const g=new T.Group();if(MSH.beetle){g.add(mshFit('beetle',1.4*s,false));g.userData.w=[];return g}add(fxG.bug,fxM.beetle,g).scale.set(s,s*.7,s*1.25);const w=[-1,1].map(k=>{const m=add(fxG.wing,fxM.wing,g,k*.3*s,.18*s,0,false);m.scale.setScalar(s);return m});g.userData.w=w;return g}
function mkFake(){const g=new T.Group();add(boxG,boxM,g,0,1.1,0,false);const c=mkCrownM(1.1);c.position.set(0,1.15,0);c.rotation.z=.42;g.add(c);return g}
function mkHorn(s=1){const g=new T.Group();const c=add(new T.ConeGeometry(.35*s,1*s,16,1,true),fxM.horn,g);c.rotation.x=-Math.PI/2;add(new T.CylinderGeometry(.06*s,.06*s,.4*s,8),fxM.gold,g,0,0,-.6*s).rotation.x=Math.PI/2;return g}
function mkHour(s=1){const g=new T.Group();add(new T.ConeGeometry(.22*s,.3*s,12),fxM.glass,g,0,.16*s,0).rotation.x=Math.PI;add(new T.ConeGeometry(.22*s,.3*s,12),fxM.glass,g,0,-.16*s,0);add(fxG.drop,fxM.sand,g,0,-.2*s,0,false).scale.setScalar(.45*s);[-1,1].forEach(k=>add(new T.CylinderGeometry(.26*s,.26*s,.05*s,14),fxM.wood,g,0,k*.33*s,0));return g}
function mkJar(s=1){const g=new T.Group();add(new T.CylinderGeometry(.2*s,.2*s,.46*s,14),fxM.glass,g);add(fxG.drop,fxM.cloud,g,0,.06*s,0,false).scale.set(.6*s,.4*s,.6*s);add(new T.CylinderGeometry(.21*s,.21*s,.06*s,14),fxM.wood,g,0,.26*s,0);return g}
function mkWheel(s=1){const g=new T.Group();const c=['#ff5fa2','#ffd23a','#3ce6a0','#3a9bff','#a24dff'];c.forEach((col,k)=>{const m=add(new T.CylinderGeometry(.3*s,.3*s,.06*s,8,1,false,k*1.2566,1.2566),mat(col,{roughness:.5}),g,0,0,0,false);m.rotation.x=Math.PI/2});return g}
Object.assign(HANDMK,{turbo3:()=>{const g=new T.Group();[-1,0,1].forEach(k=>{const c=mkCaps(.45);c.position.set(k*.2,Math.abs(k)?-.05:.05,0);g.add(c)});return g},
 magnet:()=>{const g=new T.Group();const m=add(new T.TorusGeometry(.18,.06,8,16,Math.PI),mat('#ee3b3b',{roughness:.4}),g);m.rotation.z=Math.PI;[-1,1].forEach(k=>add(new T.BoxGeometry(.12,.08,.12),fxM.mineTop,g,k*.18,.02,0));return g},
 bubble:()=>{const g=new T.Group();add(fxG.bub,fxM.bub,g).scale.setScalar(.14);return g},airbag:()=>{const g=new T.Group();add(new T.CapsuleGeometry(.14,.2,6,10),fxM.pink,g).rotation.z=Math.PI/2;return g},
 double:()=>{const g=new T.Group();add(new T.OctahedronGeometry(.2,0),fxM.holo,g).scale.y=1.4;add(new T.OctahedronGeometry(.12,0),fxM.prism,g);return g},fakebox:()=>{const g=new T.Group();add(boxG,boxM,g).scale.setScalar(.3);const c=mkCrownM(.3);c.rotation.z=.42;g.add(c);return g},
 beetle:()=>mkBug(.7),boomer:()=>mkCrownM(.5),barrel:()=>mkBarrel(.36),hook:()=>{const g=new T.Group();add(new T.TorusGeometry(.14,.045,6,14,Math.PI*1.3),fxM.iron,g);add(new T.CylinderGeometry(.03,.03,.3,6),fxM.iron,g,0,.2,0);return g},
 horn:()=>mkHorn(.5),duck:()=>mkDuck(.42),wheel:()=>mkWheel(.9),curse:()=>mkCrownM(.55,fxM.curse),hourglass:()=>mkHour(.8),weather:()=>mkJar(.8)});
const X16=[];  // flying v16 items: boomerang, barrel, beetle, hook, curse
const IDUR={bubble:10,airbag:10,double:6,magnet:4,beetle:3,curse:8,hourglass:3,weather:5};
// one hit event for pose, minimap, sound and gems (gems are inside hitRacer); blocked hits give no reaction at all
function hitEv(v,by){v.mmWob=.6;v.react={k:'flinch',t:.5};if(by&&by!==v&&!by.fin&&!(by.react&&by.react.k==='flinch'&&by.react.t>0))by.react={k:'cheer',t:.9};
  if(by&&by.me&&!v.me&&!(hitEv.cd>RACE.t)){hitEv.cd=RACE.t+.5;beep(1320,.09,.05);setTimeout(()=>beep(1760,.12,.05),90)}if(window.__hitLog)window.__hitLog.push([RACE.t,v.id,by?by.id:-1])}
// effect without a spin (mirror beetle, horn push): same blocking rules as an item hit, same event, no gem loss
function affect(v,by){if(prot(v)||v.fin||v.fall)return false;if(v.bubble>0){popBubble(v);return false}hitEv(v,by);return true}
function popBubble(r){r.bubble=0;r.hitProt=Math.max(r.hitProt,.4);if(r.me||dist2(r,st)<900){burst(v3(r.x,r.ey+r.y+1.3,r.z),'#bfefff');sfx('pop')}if(r.me)flash('Blase geplatzt: abgewehrt!','#bfefff')}
function decoyHit(r){if(!(r.decoy>0)||Math.random()>=.5)return false;r.decoy=0;if(r.me||dist2(r,st)<2500){shatter(v3(r.x+1.6,r.ey+r.y+1,r.z),'#5ff2ff');sfx('pop')}if(r.me)flash('Doppel-Ich hat es abgefangen!','#9ff3ff');return true}
function srDone(d){RACE.srBusy=d+20}
function use16(r,it){const me=r.me,near=me||dist2(r,st)<900,hx=Math.sin(r.h),hz=Math.cos(r.h);
  switch(it){
  case 'turbo3':r.boost=Math.max(r.boost,1.05);r.bMul=1.38;r.bCol='#2fe0c8';r.kick=.35;if(me)sfx('turbo','item');r.icount=(r.icount||3)-1;if(r.icount>0){r.item='turbo3';if(me)hudItem('turbo3',true);else r.ai.useT=1+Math.random()*1.5}break;
  case 'magnet':r.magnet=IDUR.magnet;if(me){sfx('shield');flash('Magnet: Edelsteine fliegen zu dir','#7ff6ff')}break;
  case 'bubble':r.bubble=IDUR.bubble;if(me)sfx('shield');break;
  case 'airbag':r.airbag=IDUR.airbag;if(me)sfx('shield');break;
  case 'double':r.decoy=IDUR.double;if(near)sfx('shield');break;
  case 'fakebox':case 'duck':throwTrap(r,it);break;
  case 'horn':{const w=new T.Mesh(fxG.wave,fxM.wave.clone());w.material.color.set('#ff9be0');w.rotation.x=Math.PI/2;w.position.set(r.x,r.ey+r.y+1,r.z);S.add(w);waves.push({m:w,t:0,r,big:1});if(near)sfx('launch');
    for(const q of racers){if(q===r||q.fin||q.fall)continue;const d2=dist2(q,r);if(d2<64&&Math.abs(q.y-r.y)<2&&affect(q,r)){const n=NL[q.idx];q.push=.35;q.pushD=Math.sign((q.x-r.x)*n.x+(q.z-r.z)*n.z)||1;q.spd*=.92;q.dDir=0;q.dT=0}}
    if(near)for(let k=0;k<12;k++)emit(v3(r.x,r.ey+r.y+1.6,r.z),['#ff5fa2','#ffd23a','#3ce6a0','#3a9bff'][k%4],v3((Math.random()-.5)*10,3+Math.random()*4,(Math.random()-.5)*10),.7,.3,8,false);break}
  case 'boomer':{const m=MSH.boomer?mshFit('boomer',1.7,false,0,Math.PI/2):mkCrownM(1.1);S.add(m);m.position.set(r.x+hx*1.5,r.ey+r.y+1.2,r.z+hz*1.5);X16.push({k:'boomer',owner:r,m,t:0,ox:r.x,oz:r.z,oy:r.ey+r.y+1.2,hx,hz,hit:new Set(),n:0});if(near)sfx('throwIt');break}
  case 'barrel':{const m=mkBarrel();S.add(m);X16.push({k:'barrel',owner:r,m,t:0,prog:r.prog+2.5,lat:latOf(r),idx:r.idx});if(near)sfx('throwIt');break}
  case 'beetle':{const tg=aheadOf(r);if(!tg)break;const m=mkBug();S.add(m);m.position.set(r.x,r.ey+r.y+1.6,r.z);X16.push({k:'beetle',owner:r,target:tg,m,prog:r.prog+2,lat:latOf(r),phase:'fly',t:0,from:new T.Vector3()});if(near||tg.me)sfx('launch');if(me)flash('Spiegelkäfer auf '+tg.name+'!','#9ff3e0');break}
  case 'hook':{const tg=aheadOf(r);if(!tg)break;const m=new T.Mesh(fxG.rope,fxM.rope.clone());m.frustumCulled=false;S.add(m);X16.push({k:'hook',owner:r,target:tg,m,phase:'final',t:PRJ.hook.fin});if(near||tg.me)sfx('swing');break}
  case 'curse':{const tg=standings().find(q=>q!==r&&!q.fin);if(!tg)break;const m=MSH.curse?mshFit('curse',2.4,false):mkCrownM(2.2,fxM.curse);S.add(m);m.position.set(r.x,r.ey+r.y+2,r.z);X16.push({k:'curse',owner:r,target:tg,m,phase:'final',t:PRJ.curse.fin,from:m.position.clone()});RACE.srBusy=999;sfx('launch');flash('Königsfluch auf '+tg.name+'!','#e0b3ff');break}
  case 'hourglass':for(const q of racers)if(q!==r&&!q.fin){q.slow=IDUR.hourglass}srDone(IDUR.hourglass);sfx('shield');flash(me?'Zeit-Sanduhr: alle anderen langsamer!':'Zeit-Sanduhr von '+r.name+'!','#9fdcff');break;
  case 'weather':RACE.rain=IDUR.weather;RACE.rainBy=r;srDone(IDUR.weather);sfx('boom');flash(me?'Wetterumschwung: nur du hast Grip!':'Regen! Weniger Grip','#9fb8ff');break;
  case 'wheel':{r.item=null;r.roll=1.1;const x=Math.random();let k='horn';if(x>=.35&&x<.88){for(let i=0;i<8;i++){k=drawItem(r.place,r.lap);if(k!=='wheel')break}if(k==='wheel')k='turbo'}else if(x>=.88)k=RACE.srBusy>0?drawItem(r.place,r.lap):['curse','hourglass','weather'][Math.random()*3|0];r.rollItem=k;if(me){rollUI.t=0;rollUI.last=-1;sfx('pickup')}else r.ai.useT=.5+Math.random()*1.5;break}}}
// flights of the new items; called once per step after the other projectiles
function step16(dt){for(let i=X16.length-1;i>=0;i--){const o=X16[i];o.t+=dt;let dead=false;
  if(o.k==='boomer'){const T1=.9,k=o.t;let x,y,z;if(k<T1){const e=k/T1,f=1-(1-e)*(1-e),sd=Math.sin(e*Math.PI)*2.5;x=o.ox+o.hx*40*f+o.hz*sd;z=o.oz+o.hz*40*f-o.hx*sd;y=o.oy+Math.sin(e*Math.PI)*.8;o.fx=x;o.fz=z;o.fy=y}
    else{const e=Math.min(1,(k-T1)/T1),w=o.owner;x=o.fx+(w.x-o.fx)*e-o.hz*Math.sin(e*Math.PI)*2.5;z=o.fz+(w.z-o.fz)*e+o.hx*Math.sin(e*Math.PI)*2.5;y=o.fy+(w.ey+w.y+1.2-o.fy)*e;if(e>=1)dead=true}
    o.m.position.set(x,y,z);o.m.rotation.y+=dt*18;
    for(const q of racers){if(q===o.owner||o.hit.has(q.id)||q.fin)continue;if((q.x-x)**2+(q.z-z)**2<2.4&&Math.abs(q.ey+q.y+1-y)<2){o.hit.add(q.id);if(!decoyHit(q)&&hitRacer(q,'ball','item',o.owner)){o.n++;if(dist2(q,st)<2500)sfx('clang')}if(o.n>=2)dead=true}}
    if(dead&&dist2(o.m.position,st)<2500)burst(o.m.position,'#ffd23a')}
  else if(o.k==='barrel'){o.prog+=44*dt;const fi=((o.prog%LEN)+LEN)%LEN/LEN*N;o.idx=Math.floor(fi);const p=at(o.idx,o.lat,.62+Math.abs(Math.sin(o.t*7))*.25);o.m.position.copy(p);o.m.rotation.y=yawAt(o.idx);o.m.userData.spin.rotation.x+=dt*44/.62;
    for(const q of racers){if((q===o.owner&&o.t<.6)||q.fin)continue;if(dist2(q,p)<3.3&&q.y<1.6){hitRacer(q,'ball','item',o.owner);dead=true;break}}
    if(o.t>3.2)dead=true;if(dead&&dist2(p,st)<2500){for(let k=0;k<10;k++)emit(p.clone(),k%2?'#a8693a':'#5b6273',v3((Math.random()-.5)*9,2+Math.random()*5,(Math.random()-.5)*9),.8,.4,14,false);sfx('boom')}}
  else if(o.k==='beetle'){const tg=o.target;o.m.userData.w.forEach((w,j)=>w.rotation.x=Math.sin(o.t*60+j)*.6);
    if(o.phase==='ride'){if(!(tg.invert>0)||tg.fall||tg.fin){dead=true;if(dist2(tg,st)<2500)burst(o.m.position,'#2a8f86')}else{o.m.position.set(tg.x,tg.ey+tg.y+1.45,tg.z);o.m.rotation.y=tg.h+Math.sin(o.t*9)*.4}}
    else if(!tg||tg.fin)dead=true;
    else if(o.phase==='fly'){o.prog+=72*dt;const gap=tg.prog-o.prog;o.lat+=(latOf(tg)-o.lat)*Math.min(1,dt*3);const fi=((o.prog%LEN)+LEN)%LEN/LEN*N,j=Math.floor(fi);o.m.position.copy(at(j,o.lat,1.8));o.m.rotation.y=yawAt(j);if(gap<26){o.phase='final';o.t=0;o.ft=PRJ.beetle.fin;o.from.copy(o.m.position)}}
    else{o.ft-=dt;const k=1-Math.max(0,o.ft)/PRJ.beetle.fin,e=k*k*(3-2*k);o.m.position.set(o.from.x+(tg.x-o.from.x)*e,o.from.y+(tg.ey+tg.y+1.45-o.from.y)*e,o.from.z+(tg.z-o.from.z)*e);
      if(o.ft<=0){if(affect(tg,o.owner)){tg.invert=IDUR.beetle;tg.invN=0;tg.invS=0;o.phase='ride';o.t=0;if(tg.me){sfx('hit');flash('Spiegelkäfer! Lenkung vertauscht: schnell hin und her schütteln','#9ff3e0')}}else{dead=true;if(dist2(tg,st)<2500)burst(o.m.position,'#2a8f86')}}}}
  else if(o.k==='hook'){const w=o.owner,tg=o.target;if(tg.fin||w.fin||w.fall||tg.fall){dead=true}else{const tl=PRJ.hook.fin-o.t;
    const a=v3(w.x,w.ey+w.y+1.3,w.z),b=v3(tg.x,tg.ey+tg.y+1.2,tg.z),d=a.distanceTo(b);o.m.position.copy(a);o.m.lookAt(b);o.m.scale.set(1,1,tl>0?d*Math.min(1,o.t/.15):d);o.m.material.color.set(tl>0?(Math.sin(o.t*30)>0?'#ff3b30':'#ff9a8a'):'#7fffd0');
    o.left=tl;if(tl<=0&&!o.done){o.done=true;if(affect(tg,w)){const k=tg.item&&tg.roll<=0?tg.item:null;if(k){tg.item=null;tg.icount=0;if(tg.me){hudItem(null);flash(w.name+' hat dein Item geklaut!','#ff9a8a')}if(!w.item&&w.roll<=0){w.item=k;w.icount=k==='turbo3'?Math.max(1,tg.icount||1):0;if(w.me){hudItem(k);sfx('lock')}else w.ai.useT=.6+Math.random()}}w.spd=Math.min(w.spd+6,MAX*1.15);
      if(dist2(w,st)<2500){sfx('clang');for(let q=0;q<6;q++)emit(a.clone().lerp(b,q/6),'#7fffd0',v3(0,1,0),.4,.35,0,true)}}}if(tl<-.25)dead=true}}
  else if(o.k==='curse'){const tg=o.target;if(o.phase==='ride'){if(!(tg.curse>0)||tg.fin){dead=true;srDone(0)}else{if(o.on!==tg){o.on=tg}o.m.position.set(tg.x,tg.ey+tg.y+2.6+Math.sin(o.t*3)*.1,tg.z);o.m.rotation.y+=dt*1.5}}
    else if(tg.fin){dead=true;srDone(0)}
    else{o.ft=(o.ft??PRJ.curse.fin)-dt;o.left=o.ft;const k=1-Math.max(0,o.ft)/PRJ.curse.fin,e=k*k*(3-2*k);o.m.position.set(o.from.x+(tg.x-o.from.x)*e,o.from.y+(tg.ey+tg.y+2.6-o.from.y)*e+Math.sin(k*Math.PI)*14,o.from.z+(tg.z-o.from.z)*e);o.m.rotation.y+=dt*6;
      if(o.ft<=0){if(affect(tg,o.owner)){tg.curse=IDUR.curse;o.phase='ride';o.target=tg;sfx('boom');if(tg.me)flash('Königsfluch: schwer und langsamer. Ramm jemanden, um ihn loszuwerden!','#e0b3ff')}else{dead=true;srDone(0);if(dist2(tg,st)<2500)shatter(o.m.position,'#b34dff')}}}}
  if(dead){S.remove(o.m);X16.splice(i,1)}}
  // the curse jumps to whoever the cursed rider bumps (crown follows: the ride object reads the new target)
  if(RACE.rain>0){RACE.rain-=dt;if(RACE.rain<=0)RACE.rainBy=null}if(RACE.srBusy>0&&RACE.srBusy<900)RACE.srBusy-=dt}
function passCurse(a,b){if(!(a.curse>0)||b.curse>0||a.cCd>RACE.t||b.fin)return;b.curse=a.curse;a.curse=0;b.cCd=RACE.t+1;const o=X16.find(x=>x.k==='curse'&&x.target===a);if(o)o.target=b;if(a.me||b.me){sfx('clang');flash(a.me?'Fluch weitergegeben!':'Du hast den Königsfluch!','#e0b3ff')}}
function giveItem(r){r.roll=1.15;r.rollItem=drawItem(r.place,r.lap);r.rollPlace=r.place;if(r.me){sfx('pickup');rollUI.t=0;rollUI.last=-1}
  else{const a=r.ai,k=r.rollItem;a.hamAt=null;a.useT=k==='turbo'?.3+Math.random()*1.7:k==='shield'?1.5+Math.random()*5:k==='oil'||k==='mine'?8+Math.random()*7:k==='hammer'?1e9:k==="gball"?.8+Math.random()*2:k==='bubble'||k==='airbag'||k==='double'?2+Math.random()*6:k==='duck'||k==='fakebox'?6+Math.random()*8:k==='magnet'?Math.random()*3:.5+Math.random()*1.8}}
