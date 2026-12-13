// ---------- racers: Kaito (player) + eleven rivals, all with the same driving values ----------
const racers=[];const START_O=2.8;const GEM={max:10,bonus:1.07,loss:3,prot:3.5};
function mkState(i,idx,o){const h0=yawAt(idx),p=at(idx,o);return{id:i,x:p.x,z:p.z,y:0,vy:0,vh:h0,h:h0,slip:0,yr:0,spd:0,idx,steer:0,dDir:0,dT:0,pick:false,pickT:0,lvlPrev:0,boost:0,bMul:1,bCol:'#ffb020',lap:1,cp:false,lapT:0,tot:0,laps:[],go:false,fin:false,finT:0,gems:0,gemLost:0,vox:0,voz:0,voh:0,hitProt:0,
  ground:true,prevDrift:false,prevPr:idx/N,lean:0,ub:0,hit:0,land:0,gas:false,boostEdge:false,
  item:null,roll:0,rollItem:null,stun:0,stunType:'',recover:0,ws:0,wsCd:0,gp:0,vyw:0,vyv:0,lv:0,cap:0,capBlend:0,spinA:0,slideDir:0,hitBy:new Set(),ham:-1,hamWave:false,kick:0,lastPlace:0,hamUsed:false,warn:null,place:12,prog:0,cd:3.6,ey:EL[idx],air:false,airT:0,trick:false,rampV:0,padT:0,bump:0,grass:false,inc:null,
  icount:0,item2:null,icount2:0,decoy:0,invert:0,invN:0,invS:0,curse:0,cCd:0,react:null,mmWob:0,sparkCd:0,resc:null}}
const GRID=[];for(let k=0;k<12;k++){const row=Math.floor(k/2),idx=N-12-row*9;GRID.push([idx,k%2?-3.2:START_O])}
// grid order: Kaito starts last on the left, rivals fill the rows ahead
const PLAYER_SLOT=10;
const st0={me:true,name:'AyVe',col:'#7b3cff',model:{K,B,UB,head:headG}};
racers.push(Object.assign(mkState(0,...GRID[PLAYER_SLOT]),st0));
let gi=0;RIVALS.forEach((spec,k)=>{if(gi===PLAYER_SLOT)gi++;const m=mkBike(spec);racers.push(Object.assign(mkState(k+1,...GRID[gi]),{me:false,name:spec.name,col:spec.paint==='#f1f1ee'?'#ffcc22':spec.paint,model:m,spec}));gi++});
const GRIPS={Kobalt:1.15,Basalt:1.25,Knospa:.85,Nori:.9,Zapp:.92,Miso:.95,Vela:.9};
racers.forEach(r=>{r.hamMesh=mkHammer();r.arm=r.me?{bar:kArmBar,hold:kHold}:{bar:r.model.armBar,hold:r.model.hold};r.arm.hold.anchor.add(r.hamMesh);r.hamMesh.position.set(0,-.42,0);r.hands={};r.arm.hold.anchor.scale.setScalar((GRIPS[r.name]||1)*2.1)});
// v13: rider + vehicle models made with Meshy and finished in Blender (assets/models/<file>_lod0.glb for the player, _lod1.glb for rivals).
// A model replaces the built-in figure of that rider as soon as it has loaded; without the file the built-in figure stays.
const SKINS={AyVe:{f:'ayvek',car:1,s:1,hw:1.05,grip:[-1.15,1.9,-.1],split:1,rig:'ayve',face:{w:.27,y:[.08,.56],rad:.06,pad:.03,skin:'#f4b27c',hair:'#16110f',line:'#2a1812',iris:'#1f7a58',iris2:'#5fc79a',ex:.22,ey:.45,ew:.14,eh:.11,ir:.1,by:.19,bw:.055,ny:.6,my:.7,mw:.24}},Fenn:{f:'fenn',car:1,s:1.16,grip:[-1.15,1.9,-.1],sway:[.84,1]},Orbi:{f:'orbi',car:1,s:1.085,grip:[-1.45,2,-.1],sway:[.9,.7]},Basalt:{f:'basalt',car:1,s:1.2,grip:[-1.25,1.9,-.1]},
  'Queen Sirin':{f:'sirin',car:1,s:.9,hw:.78,grip:[-1.25,1.9,-.1],sway:[.72,.5],split:1,rig:'sirin'},Nori:{f:'nori',car:1,s:1.11,grip:[-1.15,1.9,-.1],sway:[.76,.8]},Vela:{f:'vela',s:1.26,grip:[-.9,2.1,-.2],sway:[.86,1.5],flap:[.36,.16,9]},Kobalt:{f:'kobalt',s:1.36,grip:[-.9,2.1,-.2]},
  Knospa:{f:'knospa',s:1.29,grip:[-.9,2.1,-.2],sway:[.84,.6]},Riff:{f:'riff',s:1.33,grip:[-1.1,2.1,-.2],flap:[.3,.12,7]},Miso:{f:'miso',s:1.35,grip:[-.9,2.1,-.2],sway:[.88,.6]},Zapp:{f:'zapp',s:1.28,grip:[-.9,2.1,-.2],sway:[.88,2.2]}};
// v23.3 common size class: every kart + rider is brought to the size of AyVe's and Sirin's by ONE factor each (model, rider and hit width together)
const SIZE={AyVe:.8,'Queen Sirin':.78},SIZE_DEF=.78;
for(const k in SKINS){const c=SKINS[k],f=SIZE[k]||SIZE_DEF;c.hw=(c.hw||(c.car?.95:.75))*f;c.s*=f}
const SKIN_LOG=[];
// ---------- rider models: wheels, suspension and small body motions are done in the vertex shader ----------
// tools/wheels.py marks every vertex (attribute _wheel: 0 body, k rim of wheel k, k+.5 rebuilt tyre) and stores the wheel centres.
// So a rider stays ONE mesh and one draw call, yet all wheels roll by distance / radius, the front wheels steer and the body springs.
const RDV0='attribute float _wheel;uniform vec4 uWc[4];uniform vec2 uWr[4];uniform vec4 uBody;uniform vec4 uRid;uniform vec4 uFx;uniform vec4 uHd;uniform float uArm;varying float vTy;varying vec3 vWq;\n',
 RDV1=`float wI=floor(_wheel+.01);vTy=wI>.5?step(.25,fract(_wheel+.01)):0.;vWq=vec3(0.,0.,1.);mat3 wR=mat3(1.);vec4 wC=vec4(0.,0.,0.,1.);
 if(wI>.5){int wk=int(wI)-1;wC=uWc[wk];vec2 wa=uWr[wk];float c1=cos(wa.x),s1=sin(wa.x),c2=cos(wa.y),s2=sin(wa.y);
  wR=mat3(c2,0.,-s2,0.,1.,0.,s2,0.,c2)*mat3(1.,0.,0.,0.,c1,s1,0.,-s1,c1);objectNormal=wR*objectNormal;vWq=vec3(position.z-wC.z,position.y-wC.y,wC.w);}
`,RDV2=`if(wI>.5){transformed=wR*(transformed-wC.xyz)+wC.xyz;}
 else if(wI<-.5){float ag=uArm*min(-1.-_wheel,1.),ca=cos(ag);vec3 wq=transformed-vec3(0.,.11,.88),wn=vec3(0.,.93,-.37);transformed=vec3(0.,.11,.88)+wq*ca+cross(wn,wq)*sin(ag)+wn*dot(wn,wq)*(1.-ca);}
 else if(wI>-.5){float hh=transformed.y,wr=smoothstep(uRid.x,uRid.y,hh);transformed.x+=(hh-uRid.x)*uRid.z*wr;transformed.z+=(hh-uRid.x)*uRid.w*wr;
  float hdk=smoothstep(uHd.x,uHd.y,hh);transformed.x+=uHd.z*hdk;transformed.z+=uHd.w*hdk;
  float ws=max(0.,hh-uFx.x);transformed.x+=uFx.y*ws*ws;float wf=max(0.,abs(transformed.x)-uFx.z);transformed.y+=uFx.w*wf;
  transformed.y+=transformed.x*uBody.y+transformed.z*uBody.z-uBody.x;transformed.x-=(hh-uBody.w)*uBody.y;}
`,RDF0='uniform vec4 uTyre;uniform float uFade;uniform vec4 uProt;varying float vTy;varying vec3 vWq;\n',RDF2='gl_FragColor.rgb+=uProt.rgb*uProt.a*pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.);\n',
 RDF1='if(uFade<.99){float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(ign>uFade)discard;}\nif(vTy>.5){float rr=length(vWq.xy)/vWq.z;float lug=step(0.,sin(atan(vWq.y,vWq.x)*16.))*smoothstep(.9,.96,rr);diffuseColor.rgb=mix(diffuseColor.rgb,uTyre.rgb*(1.+uTyre.w*lug),smoothstep(.5,.56,rr));}\n';
function riderRig(mesh,cfg){const ws=mesh.userData.wheels||[],M=mesh.material,bb=mesh.geometry.boundingBox||(mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox),H=bb.max.y;
  const tc=new T.Color().setRGB(...(ws[0]?ws[0].tyre:[.09,.09,.09]),T.SRGBColorSpace).multiplyScalar(1.5);
  const u={uWc:{value:[0,1,2,3].map(k=>ws[k]?new T.Vector4(ws[k].c[0],ws[k].c[1],ws[k].c[2],ws[k].r):new T.Vector4(0,0,0,1))},uWr:{value:[0,1,2,3].map(()=>new T.Vector2())},
    uBody:{value:new T.Vector4(0,0,0,ws[0]?ws[0].c[1]:.35)},uRid:{value:new T.Vector4((cfg.rid?cfg.rid[0]:.5)*H,(cfg.rid?cfg.rid[1]:.78)*H,0,0)},uFx:{value:new T.Vector4((cfg.sway?cfg.sway[0]:9)*H,0,cfg.flap?cfg.flap[0]:9,0)},uHd:{value:new T.Vector4((cfg.rid?cfg.rid[1]:.78)*H,Math.min(H,((cfg.rid?cfg.rid[1]:.78)+.14)*H),0,0)},uTyre:{value:new T.Vector4(tc.r,tc.g,tc.b,.8)},uFade:{value:1},uArm:{value:0},uProt:{value:new T.Vector4(.62,.95,1,0)}};
  M.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+RDV0).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+RDV1).replace('#include <begin_vertex>','#include <begin_vertex>\n'+RDV2);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+RDF0).replace('#include <map_fragment>','#include <map_fragment>\n'+RDF1).replace('#include <dithering_fragment>',RDF2+'#include <dithering_fragment>')};
  M.customProgramCacheKey=()=>'rider6';M.needsUpdate=true;
  const fr=ws.find(w=>w.front)||ws[0],re=ws.find(w=>!w.front)||ws[0];
  return {u,ws,H,rf:fr?fr.r:.33,rr:re?re.r:.33,sf:0,sr:0,st:0,sus:0,sv:0,pl:0,pv:0,pit:0,rol:0,pv2:0,rv:0,mx:cfg.car?.6:.2}}
// per frame: wheel angles, steering lock (in a drift the front wheels point where the car is going = visible counter-steer), suspension, rider
function riderAnim(r,m,dt,t){const d=m.rd,u=d.u,cfg=m.skin,sc=cfg.s||1,TAU=6.283185307;
  const roll=r.stun>0?r.spd*.4:r.spd;d.sf=(d.sf+roll*dt/(d.rf*sc))%TAU;d.sr=(d.sr+roll*dt/(d.rr*sc))%TAU;
  const slip=wrap(r.vh-r.h)-(r.vyw||0),tg=Math.max(-d.mx,Math.min(d.mx,slip*.95+r.steer*(cfg.car?OPT.radLenk:OPT.radLenkBike)));d.st+=(tg-d.st)*Math.min(1,dt*9);
  for(let k=0;k<d.ws.length;k++){const f=d.ws[k].front;u.uWr.value[k].set(f?d.sf:d.sr,f?d.st:0)}
  // suspension: a spring; landing pushes the body down onto the wheels, in the air the wheels hang a little
  if(dt>0){if(r.land>d.pl+.01)d.sv+=1.1+Math.min(1.6,((r.landK||.05)-.05)*16);d.pl=r.land>0?r.land:0;
    const rest=r.air?-.035:0;d.sv+=(-(d.sus-rest)*230-d.sv*13)*dt;d.sus=Math.max(-.05,Math.min(.11,d.sus+d.sv*dt));
    // v15.1 weight: pitch and roll are springs (slightly under-damped), so the body settles onto the wheels like a real car:
    // it squats on the throttle, dips its nose when the speed drops, rolls outwards with the sideways force (speed x turn rate)
    // and swings back through the middle once in a quick slalom. Drawing only: the input reaches the wheels without delay.
    const ds=Math.min(dt,.05),acc=(r.spd-d.pv)/dt;d.pv=r.spd;const chg=r.me&&!RACE.go&&RACE.charge?Math.min(1,(RACE.gasAt-RACE.cd)/1.2):0;if(r.boostEdge&&!d.be)d.pv2+=OPT.turboNicken;d.be=r.boostEdge;   // v19.1 mini-turbo: the nose lifts
    const pt=Math.max(-.07,Math.min(.07,acc*OPT.nickAcc+(r.boost>0?.02:0)))+chg*(.05+Math.sin(t*60)*.008)+(r.air?Math.max(-.12,Math.min(.1,-r.vy*.012)):0);
    d.pv2+=((pt-d.pit)*110-d.pv2*15)*ds;d.pit+=d.pv2*ds;
    const rt=cfg.car&&r.ground?Math.max(-OPT.rollMax,Math.min(OPT.rollMax,r.spd*r.yr*OPT.rollKurve+r.dDir*OPT.rollDrift)):0;d.rv+=((rt-d.rol)*150-d.rv*OPT.rollDaempf)*ds;d.rol+=d.rv*ds}
  // v19.1 life: road vibration by surface (grass > stone > asphalt) and a rhythmic rocking in a drift, more the harder you steer
  const vib=r.ground&&!r.air?(r.gk>.3?OPT.vibGras:(r.y>.4||TUN[r.idx])?OPT.vibStein:OPT.vibAsphalt)*Math.min(1,r.spd/MAX)*(Math.sin(t*41+r.id)*.6+Math.sin(t*67.3+r.id*3)*.4):0,
    wob=r.dDir&&r.ground?Math.sin(t*OPT.wippenHz*6.283+r.id)*(OPT.wippen+OPT.wippenLenk*Math.abs(r.steer)):0;
  u.uBody.value.set((d.sus+vib+Math.abs(wob)*.5)/sc,d.rol+(cfg.car?wob:0),d.pit,u.uBody.value.w);
  // rider: leans into the bend, tucks in on a boost, dips on landing; ears / hair / wings follow (each model has its own settings)
  const sp=Math.min(1,r.spd/MAX),leanT=cfg.car?Math.max(-OPT.fahrerMax,Math.min(OPT.fahrerMax,r.yr*OPT.fahrerKurve+r.steer*OPT.fahrerLenk+r.dDir*OPT.fahrerDrift)):-r.lean*.12;
  // v19.1: the rider's lean is a spring (a touch late, swings back once); the head looks into the next bend and at a rival right beside you
  {const ds=Math.min(dt,.05);d.lv=(d.lv||0)+((leanT-(d.ln||0))*OPT.fahrerFeder-(d.lv||0)*OPT.fahrerDaempf)*ds;d.ln=(d.ln||0)+d.lv*ds;
   let lk=wrap(yawAt(r.idx+18)-r.vh)*OPT.kopfKurve;const fx=Math.sin(r.vh),fz=Math.cos(r.vh);for(const o of racers){if(o===r||o.fall)continue;const dx=o.x-r.x,dz=o.z-r.z;if(dx*dx+dz*dz>20||Math.abs(dx*fx+dz*fz)>3)continue;lk+=Math.sign(dx*fz-dz*fx)*OPT.kopfGegner;break}
   d.hd=(d.hd||0)+(Math.max(-1,Math.min(1,lk))-(d.hd||0))*Math.min(1,dt*5);u.uHd.value.z=d.hd*OPT.kopfMax*d.H;d.kb=(d.kb||0)+((r.kick>0?1:0)-(d.kb||0))*Math.min(1,dt*14)}
  const lean=d.ln;
  const chg2=r.me&&!RACE.go&&RACE.charge?Math.min(1,(RACE.gasAt-RACE.cd)/1.2):0;// start trick: rider crouches into the seat and trembles with the revving engine
  u.uRid.value.z=lean+(r.trick&&r.air?Math.sin(t*14)*.1:0)+chg2*Math.sin(t*31)*.025;u.uRid.value.w=(r.boost>0?.07:0)-OPT.turboSitz*d.kb+chg2*.1+d.sus*.5+Math.sin(t*2.1+r.id)*.006+(r.stun>0?Math.sin(t*20)*.05:0);
  if(cfg.sway)u.uFx.value.y=(-lean*.9+Math.sin(t*(5+sp*6)+r.id)*.05*(.3+sp))*cfg.sway[1]-d.sv*.02*cfg.sway[1];
  if(cfg.flap)u.uFx.value.w=(Math.sin(t*cfg.flap[2]+r.id)*.5+.5)*cfg.flap[1]*(.25+sp*.75)+d.sus*.6;
  u.uTyre.value.w=.9*(1-Math.min(1,Math.abs(r.spd)/14));
  // v16 reactions (drawing only, input is never delayed): cheer = leans back, sways, held hand goes up; flinch = ducks and shakes.
  // A flinch always wins over a cheer; both end with the hand back at the grip.
  const q=r.react,hg=r.arm&&r.arm.hold&&r.arm.hold.g;let up=0;
  if(q&&q.t>0){q.t-=dt;if(q.k==='cheer'){const k=Math.sin(Math.min(1,1-q.t/.9)*Math.PI);u.uRid.value.w-=.16*k;u.uRid.value.z+=Math.sin(t*16)*.09*k;up=.45*k}else{const k=Math.min(1,q.t/.5);u.uRid.value.w+=.18*k;u.uRid.value.z+=Math.sin(t*42)*.06*k}if(q.t<=0)r.react=null}
  if(d.dv){drvAnim(d,u);if(d.dv.fc)faceAnim(d,r,dt,t);if(d.dv.rg)ayvePose(d,r,dt,t)}
  if(hg&&cfg.grip)hg.position.y=cfg.grip[1]+up}
// v20.4 split rider (AyVe): body, driver (hip pivot) and head (neck pivot) are separate nodes of the GLB (tools/wheels.py split_driver); arms and steering wheel are built here.
// Everything below is in the driver's local space (origin = hip). Two-bone arms reach from the shoulders to the wheel rim, the wheel turns with the front wheels.
function drvRig(d,root){const dr=root.getObjectByName('driver'),hd=root.getObjectByName('head');if(dr&&hd)d.dv={dr,hd,hip:dr.position.y}}
function drvAnim(d,u){const v=d.dv,Z=u.uRid.value,B=u.uBody.value;
  // the driver follows the body (roll, pitch, spring) and adds his own lean and nod (the numbers that shear a bike rider); the head tilts further into the bend and looks along it;
  // arms and wheel turn about the wheel axis in the vertex shader (uArm, weighted per vertex by tools/wheels.py), the shoulders turn a little with it
  v.dr.position.y=v.hip-B.x-.46*B.z;v.dr.rotation.set(-B.z+Z.w,-d.st*.18,B.y-Z.z);v.hd.rotation.set(0,d.hd*.5+d.st*.18,-(d.ln||0)*.8);Z.z=Z.w=0;u.uHd.value.z=0;u.uArm.value=-d.st*2.2}
function applySkin(r,root,cfg){const m=r.model;m.K.traverse(o=>{if(o.isMesh&&!(o.material&&o.material.isMeshBasicMaterial&&o.material.map===softT)){o.visible=false;o.userData.dead=true}});const g=new T.Group();g.add(root);if(cfg.s)g.scale.setScalar(cfg.s);if(cfg.y)g.position.y=cfg.y;m.B.add(g);
  let tris=0;root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;if(o.material){const M=o.material;M.normalMap=M.roughnessMap=M.metalnessMap=null;M.roughness=.62;M.metalness=0;M.envMapIntensity=.7;if(o.material.map)o.material.map.anisotropy=4}tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3}});
  // held item: floats beside the rider's right shoulder on a small glove (the model itself is one piece)
  const hg=new T.Group(),an=new T.Group();hg.position.set(...cfg.grip);hg.add(an);const gl=add(new T.SphereGeometry(.13,12,10),mat('#f4ead8',{roughness:.6}),hg,0,-.2,0);gl.visible=false;m.B.add(hg);
  const old=r.arm.hold.anchor;an.scale.copy(old.scale).multiplyScalar(.62);[...old.children].forEach(c=>{an.add(c);c.traverse(o=>{if(o.isMesh){o.visible=true;o.userData.dead=false}})});r.arm={bar:null,hold:{g:hg,anchor:an,gl}};
  m.UB=new T.Group();m.head=new T.Group();m.wheels=[];m.anim=[];m.skin=cfg;m.skinRoot=g;r.hw=cfg.hw||(cfg.car?.95:.75);root.traverse(o=>{if(o.isMesh&&o.geometry.attributes._wheel&&o.userData.wheels&&!m.rd)m.rd=riderRig(o,cfg)});if(cfg.split&&m.rd){drvRig(m.rd,root);if(cfg.face&&m.rd.dv&&!cfg.rig)faceRig(m.rd,cfg.face);if(cfg.rig&&m.rd.dv){m.rd.dv.root=root;ayveAttach(m.rd,root,cfg.rig)}}SKIN_LOG.push({name:r.name,file:cfg.file,tris:Math.round(tris)})}

// ---------- v21.8 rider choice: the chosen rider and the player swap looks (name, model, hands ...); everything else (grid slot, AI, physics state) stays ----------
const CER={on:false},PICK={on:false,a:0},SHOW={cam:null};
function riderSet(name){const j=racers.findIndex(r=>r.name===name);if(j<=0)return false;const a=racers[0],b=racers[j];
  for(const k of ['name','col','model','spec','arm','hamMesh','hands','flm','hw','mass']){const t=a[k];a[k]=b[k];b[k]=t}return true}
