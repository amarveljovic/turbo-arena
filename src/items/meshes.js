// ---------- shared meshes for item effects ----------
const fxM={oil:mat('#3d1f5e',{roughness:.08,metalness:.3,envMapIntensity:1.2}),oilHi:mat('#b98cff',{roughness:.1,transparent:true,opacity:.55}),
  mine:mat('#4a5060',{roughness:.35,metalness:.6}),mineTop:mat('#5b6273',{roughness:.3,metalness:.5}),mineLed:glow('#ff3b30',2),
  drone:phys('#1f6fff',{roughness:.2}),rotor:mat('#bfe6ff',{transparent:true,opacity:.6}),droneEye:glow('#ffffff',1.5),
  shard:phys('#3a8bff',{roughness:.2}),
  ham:mat('#9aa3b3',{roughness:.25,metalness:.85,flatShading:true}),hamGlow:glow('#ffe14a',2.2),wood:mat('#8a5a34',{roughness:.7}),
  wave:new T.MeshBasicMaterial({color:'#9ff3ff',transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),
  cometW:phys('#f4f6ff',{roughness:.2}),cometR:phys('#ff5fa2',{roughness:.25}),cometB:glow('#3ab0ff',1.2),flame:new T.MeshBasicMaterial({color:'#ffb020',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})};
const fxG={oil:new T.CircleGeometry(1.25,28),drop:new T.SphereGeometry(.3,12,8),mine:new T.CylinderGeometry(.55,.62,.28,6),mineTop:new T.CylinderGeometry(.35,.4,.14,6),led:new T.TorusGeometry(.4,.05,6,18),
  droneB:new T.SphereGeometry(.45,18,12),rotor:new T.CylinderGeometry(.32,.32,.03,16),arm:new T.BoxGeometry(1.5,.08,.08),shard:new T.TetrahedronGeometry(.22),wave:new T.TorusGeometry(1,.12,6,32)};
function mkMine(){const g=new T.Group();if(MSH.mine){g.add(mshFit('mine',1.5));S.add(g);return g}add(fxG.mine,fxM.mine,g,0,.14,0);add(fxG.mineTop,fxM.mineTop,g,0,.3,0);const led=add(fxG.led,fxM.mineLed.clone(),g,0,.3,0,false);led.rotation.x=Math.PI/2;g.userData.led=led;S.add(g);return g}
function mkOil(){const g=new T.Group();const a=add(fxG.oil,fxM.oil,g,0,.05,0,false);a.rotation.x=-Math.PI/2;a.scale.set(1,.8,1);const b=add(fxG.oil,fxM.oilHi,g,.3,.06,-.2,false);b.rotation.x=-Math.PI/2;b.scale.set(.35,.18,1);S.add(g);return g}
// Meshy/Blender models (assets/models/items): the code shapes stay as fallback until a file is loaded
const MSH={};
// v21 "knallig": every item model gets more saturated colours and a little self-light (looks bright even in shade)
function knall(m,sat=1.55){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float lq=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=clamp(mix(vec3(lq),diffuseColor.rgb,'+sat.toFixed(2)+')*1.1,0.,1.);}')};m.customProgramCacheKey=()=>'knall'+sat;if(m.map){m.emissive.set('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.2}m.needsUpdate=true}
function mshFit(k,size,base=true,ry=0,rx=0){const o=MSH[k].clone();o.rotation.set(rx,ry,0);o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),s=size/Math.max(sz.x,sz.y,sz.z);o.scale.setScalar(s);o.position.set(-c.x*s,(base?-bb.min.y:-c.y)*s,-c.z*s);const g=new T.Group();g.add(o);return g}
const MSH_HAND={hook:.8,comet:.91,beetle:.7,rball:.77,double:.6,curse:.7,weather:.7};
function mshLoaded(k){if(k==='worker'){critterSwap();return}if(ITEMS[k])ICQ.push(k);if(MSH_HAND[k]&&HANDMK[k])HANDMK[k]=()=>mshFit(k,MSH_HAND[k],false);if(k==='hammer')racers.forEach(r=>{const h=r.hamMesh;if(!h)return;h.children.forEach(o=>o.visible=false);h.add(mshFit('hammer',1.75))});
  else if(k==='keep'&&CASTLE.keep){const g=CASTLE.keep;g.children.forEach(o=>{if(!KEEPFLAG.includes(o)&&!(o.geometry&&o.geometry.type==='CylinderGeometry'&&o.position.y>50))o.visible=false});const m=mshFit('keep',50);m.rotation.y=Math.PI*.25;g.add(m)}
  else if(k==='bell'){const b=BELLG.userData.body;if(b){b.visible=false;const m=mshFit('bell',3.9*BELL.vs);bell18(m);m.position.copy(b.position);b.parent.add(m)}}}
// v18: the big bell on the bridge. The streamed model becomes as wide as its hit circle (lip = 2 x BELL.r), gets a light patina (own
// material, the item bell keeps its look) and a subtle crown relief on both faces that follows the curved surface.
function bell18(m){m.updateMatrixWorld(true);const inv=m.matrixWorld.clone().invert(),bb=new T.Box3().setFromObject(m).applyMatrix4(inv),sz=bb.getSize(new T.Vector3()),H=sz.y,sx=2*BELL.r*1.04/Math.max(sz.x,sz.z),sy=1.12;
  let r1=0,r2=0;const v=new T.Vector3();
  m.traverse(o=>{if(!o.isMesh)return;const M=inv.clone().multiply(o.matrixWorld),ps=o.geometry.attributes.position;
    for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i).applyMatrix4(M);const h=v.y/H,r=Math.hypot(v.x,v.z);if(h>.2&&h<.3)r1=Math.max(r1,r);else if(h>.5&&h<.6)r2=Math.max(r2,r)}
    const mm=o.material.clone();mm.onBeforeCompile=sh=>{sh.uniforms.uBM={value:M};sh.uniforms.uBH={value:H};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uBM;varying vec3 vBP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBP=(uBM*vec4(position,1.)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBH;varying vec3 vBP;\nfloat bellPat(){float h=vBP.y/uBH,a=atan(vBP.z,vBP.x),n=sin(a*7.+h*9.)*.5+sin(a*13.-h*5.3)*.3+sin(a*29.+h*17.)*.2;float lip=smoothstep(.17,.02,h),top=smoothstep(.56,.84,h),st=smoothstep(.25,.9,n*.5+.5)*smoothstep(.06,.5,h)*smoothstep(.95,.6,h);return clamp(lip*.5+top*.4+st*.3,0.,1.)*(.6+.4*(n*.5+.5));}')
        .replace('#include <map_fragment>','#include <map_fragment>\nfloat bpt=bellPat();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.72,.62),bpt*.44);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.10,.22,.19),bpt*.6);')};
    mm.customProgramCacheKey=()=>'bell18';o.material=mm});
  m.scale.set(sx,sy,sx);
  // crown relief: bent onto the cone between the two measured radii
  const yc=.4*H,rAt=y=>(r1+(r2-r1)*((y/H-.25)/.3))*sx,S=1.55,sh=new T.Shape();[[-.4,-.2],[-.47,.26],[-.22,.02],[0,.4],[.22,.02],[.47,.26],[.4,-.2]].forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const gs=[new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false}),new T.BoxGeometry(.92,.13,.06,10,1,1).translate(0,-.3,.03)];for(const [x,y] of[[-.47,.31],[0,.46],[.47,.31]])gs.push(new T.SphereGeometry(.07,8,6).scale(1,1,.6).translate(x,y,.03));
  const cg=kitMerge(gs),ps=cg.attributes.position;
  for(let i=0;i<ps.count;i++){const x=ps.getX(i)*S,y=ps.getY(i)*S,z=ps.getZ(i)*S,R=rAt(yc+y/sy)-.02+z,a=x/R;ps.setXYZ(i,R*Math.sin(a),yc*sy+y,R*Math.cos(a))}
  cg.computeVertexNormals();const cm=mat('#cf8f58',{metalness:.6,roughness:.36,emissive:'#6a3512',emissiveIntensity:.3});
  for(const ry of[0,Math.PI]){const c=new T.Mesh(cg,cm);c.rotation.y=ry;c.castShadow=false;c.userData.keep=true;m.add(c);c.scale.set(1/sx,1/sy,1/sx)}}

function mkDrone(){if(MSH.drone){const g=mshFit('drone',1.8,false);S.add(g);return g}const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(1,.6,1.2);const e=add(new T.SphereGeometry(.16,10,8),fxM.droneEye,g,0,0,.5,false);
  [[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].forEach(([x,z])=>{add(fxG.rotor,fxM.rotor,g,x,.18,z,false)});const a1=add(fxG.arm,fxM.drone,g,0,.1,0);a1.rotation.y=Math.PI/4;const a2=add(fxG.arm,fxM.drone,g,0,.1,0);a2.rotation.y=-Math.PI/4;S.add(g);return g}
function mkHammer(){const g=new T.Group();add(new T.CylinderGeometry(.06,.07,1.3,8),fxM.wood,g,0,.65,0);const h=add(new T.BoxGeometry(.75,.42,.42),fxM.ham,g,0,1.35,0);
  [[0,.22,.6,.03],[.2,.05,.03,.35],[-.2,-.05,.03,.35]].forEach(([x,y,w,hh])=>add(new T.BoxGeometry(w,hh,.44),fxM.hamGlow,g,x,1.35+y,0,false));g.visible=false;return g}
function mkComet(){const g=new T.Group();const b=add(new T.CapsuleGeometry(.95,2.4,12,24),fxM.cometW,g,0,1.25,0);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.95,1.3,24),fxM.cometR,g,0,1.25,2.35).rotation.x=Math.PI/2;
  add(new T.TorusGeometry(.97,.12,8,28),fxM.cometR,g,0,1.25,-.4);add(new T.SphereGeometry(.4,16,10),fxM.cometB,g,0,1.7,1.2).scale.set(1,.7,1.2);
  [0,1,2,3].forEach(k=>{const f=add(RB(.12,1,.9,.05,2),fxM.cometR,g,0,1.25,-1.4);f.rotation.z=k*Math.PI/2;f.position.x=Math.sin(k*Math.PI/2)*.9;f.position.y=1.25+Math.cos(k*Math.PI/2)*.9});
  const fl=add(new T.ConeGeometry(.42,2.4,16),fxM.flame,g,0,1.25,-3.1,false);fl.rotation.x=-Math.PI/2;g.userData.fl=fl;if(MSH.comet){g.children.forEach(o=>{if(o!==fl)o.visible=false});const m=mshFit('comet',4.2,false,Math.PI/2);m.position.y=1.25;g.add(m)}g.visible=false;S.add(g);return g}


// ---------- new item meshes: Turbo-Kapsel, balls; small hand models of every item ----------
const capT=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#1fc6b4';g.fillRect(0,0,w,h);g.strokeStyle='#ffd23a';g.lineWidth=12;g.lineJoin='round';g.beginPath();for(let x=-20;x<=w+20;x+=32)g.lineTo(x,h*.55+((x/32|0)%2?-16:16));g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(w*.3,h*.2,40,12,0,0,7);g.fill()});
const gT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#35c75a';g.fillRect(0,0,w,h);g.fillStyle='#2aa24a';for(let i=0;i<10;i++){g.beginPath();g.arc(rnd()*w,rnd()*h,4+rnd()*5,0,7);g.fill()}});
const rT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#ee3b3b';g.fillRect(0,0,w,h);g.strokeStyle='#fff3e0';g.lineWidth=7;g.lineJoin='round';for(let x=8;x<w;x+=32){g.beginPath();g.moveTo(x,10);g.lineTo(x+16,h/2);g.lineTo(x,h-10);g.stroke()}});
Object.assign(fxM,{cap:rim(phys('#fff',{map:capT,roughness:.3}),'#d8fff8',.3),stem:mat('#fff4dc',{roughness:.6}),eye:mat('#1b2a4a',{roughness:.4}),
  gball:phys('#fff',{map:gT,roughness:.18}),ring:glow('#f4fff0',1.3),rball:phys('#fff',{map:rT,roughness:.18}),rfin:mat('#fff3e0',{roughness:.4}),
  prism:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transmission:0,iridescence:1,iridescenceIOR:1.6,clearcoat:1,emissive:'#7fd8ff',emissiveIntensity:.35}),
  jar:mat('#e9e2ff',{roughness:.3,transparent:true,opacity:.85}),bolt:glow('#ffe14a',1.6),glove:mat('#ffffff',{roughness:.5})});
Object.assign(fxG,{ball:new T.SphereGeometry(.5,24,16),ring:new T.TorusGeometry(.62,.06,8,32),fin:new T.ConeGeometry(.16,.4,4)});
// Turbo-Kapsel: teal booster capsule with the gold zigzag band, a small nozzle and a flame
function mkCaps(s=1){const g=new T.Group(),q=new T.Group();g.add(q);if(MSH.turbo){q.add(mshFit('turbo',1.3*s));q.rotation.z=-.45;return g}add(new T.CapsuleGeometry(.2*s,.34*s,6,16),fxM.cap,q,0,.44*s,0);
  add(new T.CylinderGeometry(.11*s,.16*s,.1*s,12),fxM.stem,q,0,.1*s,0);const f=add(new T.ConeGeometry(.09*s,.24*s,10),fxM.bolt,q,0,-.06*s,0,false);f.rotation.x=Math.PI;q.rotation.z=-.45;q.position.y=.02*s;return g}
function mkBall(type,s=1){const g=new T.Group();if(type==='rball'&&MSH.rball){const m=mshFit('rball',1.6*s,false);g.add(m);g.userData.ball=m;return g}if(type==='gball'&&MSH.gball){const m=mshFit('gball',1.75*s,false);g.add(m);g.userData.ball=m;return g}const b=add(fxG.ball,type==='gball'?fxM.gball:fxM.rball,g);b.scale.setScalar(s);
  if(type==='gball'){const r=add(fxG.ring,fxM.ring,g,0,0,0,false);r.rotation.x=Math.PI/2;r.scale.setScalar(s);g.userData.spin=r}
  else{[-1,1].forEach(k=>{const f=add(fxG.fin,fxM.rfin,g,k*.42*s,0,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)});const f=add(fxG.fin,fxM.rfin,g,0,.42*s,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)}
  g.userData.ball=b;return g}
// small 3D models in the rider's hand (about hand size); world-sized meshes are made separately
const HANDMK={
 turbo:()=>mkCaps(.7),
 oil:()=>{if(MSH.oil)return mshFit('oil',.5,false);const g=new T.Group();add(new T.CylinderGeometry(.13,.16,.34,14),fxM.jar,g,0,.05,0);add(new T.SphereGeometry(.11,12,8),fxM.oil,g,0,.02,0).scale.y=1.4;add(new T.CylinderGeometry(.06,.06,.08,10),fxM.wood,g,0,.26,0);return g},
 mine:()=>{if(MSH.mine)return mshFit('mine',.55,false);const g=new T.Group();add(fxG.mine,fxM.mine,g,0,0,0).scale.setScalar(.48);add(fxG.mineTop,fxM.mineTop,g,0,.08,0).scale.setScalar(.48);const l=add(fxG.led,fxM.mineLed,g,0,.08,0,false);l.rotation.x=Math.PI/2;l.scale.setScalar(.48);return g},
 drone:()=>{if(MSH.drone)return mshFit('drone',.85,false);const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(.38,.24,.46);[[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24]].forEach(([x,z])=>add(fxG.rotor,fxM.rotor,g,x,.08,z,false).scale.setScalar(.4));const a=add(fxG.arm,fxM.drone,g,0,.04,0);a.scale.set(.4,1,1);a.rotation.y=Math.PI/4;const b=add(fxG.arm,fxM.drone,g,0,.04,0);b.scale.set(.4,1,1);b.rotation.y=-Math.PI/4;return g},
 comet:()=>{const g=new T.Group();const b=add(new T.CapsuleGeometry(.13,.36,8,14),fxM.cometW,g);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.13,.2,14),fxM.cometR,g,0,0,.34).rotation.x=Math.PI/2;[0,1,2].forEach(k=>{const f=add(RB(.03,.16,.14,.01,1),fxM.cometR,g,Math.sin(k*2.1)*.13,Math.cos(k*2.1)*.13,-.2)});return g},
 gball:()=>mkBall('gball',.7),
 rball:()=>mkBall('rball',.7)};
const balls=[];
