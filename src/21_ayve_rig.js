// ---------- v22 AyVe: the rigged driver (assets/models/ayve2/ayve_game.glb, made by tools/ayve_game.py from the validated master) ----------
// The car keeps its old vertex-shader animation (wheels, springs, roll); only the driver is new: a skinned mesh with the master's 24 bones and 25 face morphs.
// It sits in the old 'driver' node (hip = origin of that node), so every spring/lean/cheer of drvAnim carries it along.
// No baked clips: the pose is built per frame in code from the rest skeleton (cheap, 24 bones): the spine leans/twists, two-bone IK puts the hands on a
// steering wheel (built here, NOT part of the character) and the feet on the pedals. Face = morph targets chosen by the game state (faceAnim in 21_face).
const AYR=(()=>{
  const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),QT=()=>new T.Quaternion(),AX=V3(1,0,0),AY_=V3(0,1,0),AZ=V3(0,0,1);
  const D2R=Math.PI/180;
  // everything in the units of the DRIVER NODE (hip = origin, +z forward, +x = the driver's left), before the rig scale
  const CFG={scale:1.4,seatZ:-.02,wheel:{c:V3(0,.35,.34),R:.19,tilt:28*D2R,grip:84*D2R},foot:{x:.12,y:-.34,z:.40},pole:{arm:.75,leg:V3(0,1,.25)}};
  // morph presets: expression -> {morph:weight}; 'drive' is what he wears while driving (a little focus)
  const E={
    neutral:{Brow_L_Inner_Down:.2,Brow_R_Inner_Down:.2},
    blink:{Blink_L:1,Blink_R:1},
    lookA:{Eye_L_In:.9,Eye_R_Out:.9,Brow_L_Inner_Down:.2,Brow_R_Inner_Down:.2},
    lookB:{Eye_L_Out:.9,Eye_R_In:.9,Brow_L_Inner_Down:.2,Brow_R_Inner_Down:.2},
    joy:{Mouth_L_Smile:.8,Mouth_R_Smile:.8,Cheek_L_Raise:.6,Cheek_R_Raise:.6,Brow_L_Inner_Up:.3,Brow_R_Inner_Up:.3,Jaw_Open:.12},
    grin:{Mouth_L_Smile:1,Mouth_R_Smile:1,Cheek_L_Raise:.9,Cheek_R_Raise:.9,Jaw_Open:.3,Blink_L:.15,Blink_R:.15},
    squint:{Blink_L:.5,Blink_R:.5,Brow_L_Inner_Down:.8,Brow_R_Inner_Down:.8,Brow_L_Outer_Down:.3,Brow_R_Outer_Down:.3,Mouth_L_Smile:.25,Mouth_R_Smile:.25},
    angry:{Brow_L_Inner_Down:1,Brow_R_Inner_Down:1,Brow_L_Outer_Down:.5,Brow_R_Outer_Down:.5,Mouth_L_Frown:1,Mouth_R_Frown:1,Blink_L:.3,Blink_R:.3,Jaw_Open:.25},
    cheer:{Jaw_Open:.75,Mouth_L_Smile:1,Mouth_R_Smile:1,Cheek_L_Raise:1,Cheek_R_Raise:1,Blink_L:.55,Blink_R:.55,Brow_L_Outer_Up:.5,Brow_R_Outer_Up:.5},
    frown:{Brow_L_Inner_Up:1,Brow_R_Inner_Up:1,Mouth_L_Frown:1,Mouth_R_Frown:1,Blink_L:.25,Blink_R:.25}
  };
  const MORPHS=['Jaw_Open','Blink_L','Blink_R','Eye_L_In','Eye_L_Out','Eye_L_Up','Eye_L_Down','Eye_R_In','Eye_R_Out','Eye_R_Up','Eye_R_Down','Brow_L_Inner_Up','Brow_L_Inner_Down','Brow_R_Inner_Up','Brow_R_Inner_Down','Brow_L_Outer_Up','Brow_L_Outer_Down','Brow_R_Outer_Up','Brow_R_Outer_Down','Cheek_L_Raise','Cheek_R_Raise','Mouth_L_Smile','Mouth_L_Frown','Mouth_R_Smile','Mouth_R_Frown'];
  const tmpA=V3(),tmpB=V3(),tmpC=V3(),tmpD=V3(),tmpE=V3(),tq1=QT(),tq2=QT(),tq3=QT();
  // rotate a bone by a rotation given in WORLD axes, on top of what it inherits from its parent
  function rotW(b,qd){const p=b.parent;p.updateWorldMatrix(true,false);p.getWorldQuaternion(tq1);tq2.copy(tq1).invert().multiply(qd).multiply(tq1);b.quaternion.premultiply(tq2);b.updateWorldMatrix(false,false)}
  const eul=(x,y,z)=>QT().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  // two-bone IK in world space: up -> lo -> end reach target T (world), the middle joint bends towards the pole direction
  function ik(up,lo,end,Tg,pole){up.getWorldPosition(tmpA);lo.getWorldPosition(tmpB);end.getWorldPosition(tmpC);
    const l1=tmpA.distanceTo(tmpB),l2=tmpB.distanceTo(tmpC);tmpD.copy(Tg).sub(tmpA);let d=tmpD.length();const dm=l1+l2-1e-4;if(d>dm)d=dm;if(d<Math.abs(l1-l2)+1e-4)d=Math.abs(l1-l2)+1e-4;tmpD.normalize();
    const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
    tmpE.copy(pole).addScaledVector(tmpD,-pole.dot(tmpD)).normalize();                       // perpendicular part of the pole
    const E_=V3().copy(tmpA).addScaledVector(tmpD,a).addScaledVector(tmpE,h),Tn=V3().copy(tmpA).addScaledVector(tmpD,d);
    rotW(up,tq3.setFromUnitVectors(V3().copy(tmpB).sub(tmpA).normalize(),V3().copy(E_).sub(tmpA).normalize()));
    lo.getWorldPosition(tmpB);end.getWorldPosition(tmpC);
    rotW(lo,tq3.setFromUnitVectors(V3().copy(tmpC).sub(tmpB).normalize(),V3().copy(Tn).sub(E_).normalize()))}
  // attach the loaded GLB to the old 'driver' node: returns the rig object the per-frame pose works on
  function attach(dr,gltf,car,over){   // over: per-character {scale,seatZ} (Sirin is another body than AyVe)
    const root=gltf.scene,g=new T.Group();g.add(root);const S=(over&&over.scale)||CFG.scale,SZ=over&&over.seatZ!==undefined?over.seatZ:CFG.seatZ,SY=(over&&over.seatY)||0;g.scale.setScalar(S);
    const bones={},morph=[],skinned=[];root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh){skinned.push(o);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;o.userData.noHolo=1;
      const M=o.material;if(M&&M.map)M.map.anisotropy=4;if(M){M.envMapIntensity=.7;if(M.isMeshStandardMaterial&&!o.name.endsWith('_2')){M.roughness=1;M.metalness=1}if(o.morphTargetDictionary)o.material=M.clone()}depthKind(o)   // skin: ORM texture decides; the morph face gets its own copy (no shader switch per frame)
      if(o.morphTargetDictionary)morph.push(o)}});
    dr.add(g);root.updateWorldMatrix(true,true);
    const hp=V3();bones.Hips.getWorldPosition(hp);
    // hips of the rest skeleton (in the rig's own units) go to the origin of the driver node
    const hipL=root.worldToLocal(hp.clone());g.position.set(-hipL.x*S,-hipL.y*S+SY,-hipL.z*S+SZ);
    // rest data
    const rest={};for(const n in bones)rest[n]=bones[n].quaternion.clone();
    dr.updateWorldMatrix(true,true);const dq=dr.getWorldQuaternion(QT()).invert(),restW={};for(const n of['LeftFoot','RightFoot']){restW[n]=dq.clone().multiply(bones[n].getWorldQuaternion(QT()))}   // rest rotation of the standing foot, seen from the driver node
    // steering wheel: built here (a car part, not part of the character), sits in the driver node and turns about its own axis
    // the car's own steering wheel (node 'steer', cut out by tools/kart_split.py) turns with the hands; without one a simple wheel is built
    const sm=car&&car.getObjectByName('steer'),wh=new T.Group();let W={...CFG.wheel};   // the wheel of THIS car (each character sits in its own kart)
    if(sm){const e=sm.userData;W={...W,c:V3(...e.c),R:e.R,tilt:e.tilt};sm.removeFromParent();sm.position.set(0,0,0);sm.rotation.set(0,0,0);wh.add(sm)}
    else{const bm=new T.MeshStandardMaterial({color:'#17171c',roughness:.55,metalness:.1});
    const ring=new T.Mesh(new T.TorusGeometry(W.R,.03,10,28),bm);wh.add(ring);
    for(let k=0;k<3;k++){const sp=new T.Mesh(new T.BoxGeometry(W.R*.95,.028,.02),bm);sp.rotation.z=k*2.0944+1.5708;sp.position.set(Math.cos(k*2.0944+1.5708)*W.R*.47,Math.sin(k*2.0944+1.5708)*W.R*.47,0);wh.add(sp)}
    const hub=new T.Mesh(new T.CylinderGeometry(.06,.06,.04,14),new T.MeshStandardMaterial({color:'#7b1d3a',roughness:.4}));hub.rotation.x=1.5708;wh.add(hub)}
    const wpiv=new T.Group();wpiv.position.copy(W.c);wpiv.add(wh);dr.add(wpiv);
    // wheel face: the torus lies in its local XY plane, local z = face normal (towards the driver, back and up), local y = up in the face, local x = the driver's right
    const nrm=V3(0,Math.sin(W.tilt),-Math.cos(W.tilt)),vUp=V3(0,Math.cos(W.tilt),Math.sin(W.tilt));          // face normal (towards the driver) and "up in the face"
    wpiv.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V3(-1,0,0),vUp,nrm));                       // local x = driver's right = -x, y = up in the face, z = normal
    const rg={g,root,bones,rest,restW,skinned,morph,wh,wpiv,nrm,vUp,S,dr,W,foot:{...CFG.foot,...(over&&over.foot)},
      w:{},wv:0,steer:0,sw:0,lean:0,mv:{},mt:{},sp:10,exp:'neutral'};
    MORPHS.forEach(n=>rg.mv[n]=0);return rg}
  // morph weights: each frame the current weights move towards the target ones
  function setMorph(rg,name,v){for(const m of rg.morph){const i=m.morphTargetDictionary[name];if(i!==undefined)m.morphTargetInfluences[i]=v}}
  function face(rg,exp,dt,sp,extra){const tgt=E[exp]||E.neutral,k=Math.min(1,dt*sp);
    for(const n of MORPHS){let t=tgt[n]||0;if(extra&&extra[n]!==undefined)t=Math.max(t,extra[n]);const c=rg.mv[n]+(t-rg.mv[n])*k;if(Math.abs(c-rg.mv[n])>1e-4||c!==rg.mv[n]){rg.mv[n]=c;setMorph(rg,n,c)}}}
  // the pose. P: steer (-1..1, + = left), lean (rad, + = into a left bend), pitch (forward), twist, hx/hy/hz head yaw/pitch/roll (rad), arms: 0 = on the wheel,
  // up = 0..1 raise both arms (cheer), throw = 0..1 right arm swing, tuck = 0..1 arms pulled in (hit)
  function pose(rg,P){const B=rg.bones,s=rg.S,W=rg.W;
    for(const n in B)B[n].quaternion.copy(rg.rest[n]);
    rg.g.updateWorldMatrix(true,true);
    const lean=P.lean||0,pit=P.pitch||0,tw=P.twist||0;
    // spine: three bones share the lean (roll about z, - = towards +x), the forward pitch (about x) and the twist (about y)
    for(const [n,w] of[['Spine02',.3],['Spine01',.35],['Spine',.35]])rotW(B[n],eul(pit*w,tw*w,-lean*w));
    rotW(B.neck,eul((P.hy||0)*.35,(P.hx||0)*.4,-(P.hz||0)*.4-lean*.0));rotW(B.Head,eul((P.hy||0)*.65,(P.hx||0)*.6,-(P.hz||0)*.6));
    rg.g.updateWorldMatrix(true,true);
    // wheel angle: the hands turn with the wheel
    const a=(P.steer||0)*1.5,gr=W.grip,up=P.up||0,th=P.throw||0,tuck=P.tuck||0,dr=rg.dr;
    dr.updateWorldMatrix(true,false);rg.wh.rotation.z=a;   // + = left: the top of the rim moves towards the driver's left
    const rim=(sd)=>{const al=gr*sd+a;return V3().addScaledVector(AX,Math.sin(al)*W.R).addScaledVector(rg.vUp,Math.cos(al)*W.R).add(W.c)};   // hand spot on the rim: sd +1 left hand, -1 right hand
    const tgt=(sd)=>{const p=rim(sd);if(up>0||th>0||tuck>0){p.lerp(V3(sd*.3,.62,.22),Math.min(1,up));if(sd<0&&th>0)p.lerp(V3(-.1,.5,.85),Math.sin(th*Math.PI)*.9);p.lerp(V3(sd*.2,.2,.18),tuck*.8)}return dr.localToWorld(p)};
    const arm=(sd,U,Lo,H)=>ik(B[U],B[Lo],B[H],tgt(sd),V3(sd*.7,-.55,-.25).transformDirection(dr.matrixWorld));
    arm(1,'LeftArm','LeftForeArm','LeftHand');arm(-1,'RightArm','RightForeArm','RightHand');
    // legs: feet on the pedals, knees up and a bit out
    const F=rg.foot;for(const [sd,U,Lo,Fo,To] of[[1,'LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase'],[-1,'RightUpLeg','RightLeg','RightFoot','RightToeBase']]){
      const p=V3(sd*F.x,F.y+(sd<0?(P.gas||0)*-.03:(P.brake||0)*-.03),F.z);const pole=V3(sd*.25,1,.3).transformDirection(dr.matrixWorld);ik(B[U],B[Lo],B[Fo],dr.localToWorld(p),pole);
      // keep the foot flat on the pedal: its world rotation = rest rotation of the standing foot, tilted toes-down a little (in the driver node's frame)
      const want=dr.getWorldQuaternion(QT()).multiply(QT().setFromAxisAngle(AX,.35)).multiply(rg.restW[Fo]);
      const cur=B[Fo].getWorldQuaternion(QT());rotW(B[Fo],want.multiply(cur.invert()))}
    rg.g.updateWorldMatrix(true,true)}
  const OVER={ayve:{scale:1.9,seatY:-.1},sirin:{scale:2.25,foot:{x:.1,y:-.25,z:.42}}};   // rig scale = (rider size in the world, 1.4 x old kart scale) / kart scale s: the cars were brought into the common size class (v23.2), the riders stay as big as before   // per-character fit in the kart (scale, seatZ)
  return {CFG,OVER,E,MORPHS,attach,pose,face,setMorph,rotW}
})();
// ---------- glue to the racer system ----------
const AYG={};   // loaded rig GLBs by key (SKINS[x].rig): 22_loading fills them, each is used once (a GLB scene can only hang under one racer)
const AYV={cull:null};   // the old Meshy car has torn flaps where its first driver was cut out: triangles in this box (|x|<, y>, z from..to) are dropped
function ayveAttach(rd,skinRoot,key){const v=rd.dv;if(!v||v.rg||!AYG[key])return;
  const none=()=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3));v.dr.geometry=none();v.hd.geometry=none();   // the old chibi driver and head stay as (invisible) pivots
  v.rg=AYR.attach(v.dr,AYG[key],skinRoot,AYR.OVER[key]);AYG[key]=null;
  v.fc={ex:'neutral',prv:'neutral',cur:'neutral',k:1,sp:10,hold:0,pri:0,bl:2+Math.random()*3,rc:null,gz:0,pl:0,it:null,fin:false,mm:1};
  const bm=AYV.cull&&skinRoot&&skinRoot.getObjectByName('body');if(bm&&bm.geometry&&bm.geometry.index){const g=bm.geometry,P=g.attributes.position,ix=g.index.array,out=[],[xa,ya,za,zb]=AYV.cull;
    for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],cx=(P.getX(a)+P.getX(b)+P.getX(c))/3,cy=(P.getY(a)+P.getY(b)+P.getY(c))/3,cz=(P.getZ(a)+P.getZ(b)+P.getZ(c))/3;
      if(Math.abs(cx)<xa&&cy>ya&&cz>za&&cz<zb)continue;out.push(a,b,c)}g.setIndex(out)}}
// every frame (after drvAnim and faceAnim): game state -> pose numbers. d = rider rig, r = racer
function ayvePose(d,r,dt,t){const v=d.dv,rg=v.rg,f=v.fc,B=d.u.uBody.value,mx=d.mx||.6,s=Math.max(-1,Math.min(1,d.st/mx));
  const q=r.react,cheer=q&&q.k==='cheer'&&q.t>0?Math.sin(Math.min(1,1-q.t/.9)*Math.PI):0,flinch=q&&q.k!=='cheer'&&q.t>0?Math.min(1,q.t/.5):0;
  const fin=r.fin&&f.ex==='cheer'&&f.hold>0?Math.min(1,f.hold*2):0;
  // item use: the right arm swings once when the item is gone (thrown or used)
  if(f.itp&&!r.item&&RACE.go)f.thr=.5;f.itp=r.item;if(f.thr>0)f.thr-=dt;const th=f.thr>0?1-f.thr/.5:0;
  v.dr.rotation.z+=d.ln||0;   // the lean now comes from the spine (the old rig tilted the whole body about the hip)
  const boost=r.boost>0?1:0,sp=Math.min(1,r.spd/MAX);f.bt=(f.bt||0)+(boost-(f.bt||0))*Math.min(1,dt*8);
  const P={steer:s,lean:(d.ln||0)*1.3+Math.sin(t*2.3+r.id)*.01*sp,pitch:.1-.2*f.bt-.2*cheer*0-.12*fin+.1*flinch,twist:-s*.12,hx:v.hd.rotation.y,hy:v.hd.rotation.x+.04*f.bt,hz:v.hd.rotation.z,
    up:Math.max(cheer*.8,fin),throw:th,tuck:flinch,gas:r.gas?1:0};
  AYR.pose(rg,P);AYR.face(rg,f.ex,dt,f.sp)}
