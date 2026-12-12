// ---------- the eleven rivals: own characters on own bikes (identical physics, looks only) ----------
// bake(): merges the static meshes of a model into one mesh per material, so twelve riders stay cheap to draw
function bake(root){const keeps=[];root.traverse(o=>{if(o!==root&&o.userData.keep)keeps.push(o)});keeps.reverse().forEach(mergeInto);mergeInto(root)}
function mergeInto(g){g.updateMatrixWorld(true);const inv=new T.Matrix4().copy(g.matrixWorld).invert(),buckets=new Map(),rm=[];
  (function walk(o){for(const c of o.children){if(c.userData.keep||c.userData.merged)continue;
    if(c.isMesh&&!c.userData.nomerge){const m=new T.Matrix4().multiplyMatrices(inv,c.matrixWorld);let geo=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();geo.applyMatrix4(m);
      for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')geo.deleteAttribute(k);
      if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
      const key=c.material.uuid+(c.castShadow?'s':'');if(!buckets.has(key))buckets.set(key,{m:c.material,cs:c.castShadow,g:[]});buckets.get(key).g.push(geo);rm.push(c)}
    walk(c)}})(g);
  rm.forEach(c=>c.parent&&c.parent.remove(c));
  for(const b of buckets.values()){const me=new T.Mesh(mergeGeometries(b.g),b.m);me.castShadow=b.cs;me.receiveShadow=true;me.userData.merged=true;g.add(me)}}
const MC=new Map();const M=(c,o={},kind='s')=>{const k=c+kind+JSON.stringify(o);if(!MC.has(k))MC.set(k,kind==='p'?rim(phys(c,{roughness:.25,clearcoat:1,clearcoatRoughness:.06,...o}),'#ffffff',.3):kind==='g'?glow(c,o.i||1.4):mat(c,o));return MC.get(k)};
const keepG=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);g.userData.keep=true;parent.add(g);return g};
const TYRE=[tyreGeo(.5,.34),tyreGeo(.53,.42)];
// generic sport-bike chassis; tail() adds the bike's own rear silhouette
function mkBike(o){const K=new T.Group(),B=new T.Group();K.add(B);S.add(K);
  const paint=M(o.paint,{},'p'),acc=M(o.acc,{},'p'),dk=M('#2a2f42',{roughness:.5}),metal=M('#d5dae2',{roughness:.25,metalness:.9});
  const wheels=[];[[1.2,.5,0],[-1.05,.53,1]].forEach(([z,r,k])=>{const piv=new T.Group();piv.position.set(0,r,z);B.add(piv);const sp=keepG(piv);
    add(TYRE[k],tyreM,sp).rotation.z=Math.PI/2;add(new T.CylinderGeometry(r*.64,r*.64,k?.24:.2,24),M(o.rim||o.acc,{},'p'),sp).rotation.z=Math.PI/2;
    for(let q=0;q<4;q++)add(RB(.07,r*1.1,.1,.03,2),M(o.rim||o.acc,{},'p'),sp).rotation.x=q/4*Math.PI;wheels.push({sp,r})});
  [-1,1].forEach(s=>{const t=add(new T.CylinderGeometry(.055,.06,1.05,10),metal,B,s*.24,1,1.0);t.rotation.x=-.4});
  if(!o.noBody){add(new T.CapsuleGeometry(.32,.5,8,18),paint,B,0,1.12,.95).rotation.x=Math.PI/2-.55;add(new T.SphereGeometry(.4,22,16),paint,B,0,1.22,.38).scale.set(.92,.7,1.25)}
  add(RB(.42,.14,.75,.07),dk,B,0,1.27,-.42);add(RB(.46,.38,.7,.12),dk,B,0,.66,.15);
  [-1,1].forEach(s=>{add(RB(.08,.14,1.05,.04,2),metal,B,s*.2,.6,-.55);add(new T.CylinderGeometry(.04,.04,.22,8),metal,B,s*.33,.62,-.32).rotation.z=Math.PI/2});
  const bar=new T.Group();bar.position.set(0,1.38,.78);B.add(bar);[-1,1].forEach(s=>add(new T.CylinderGeometry(.035,.035,.62,8),metal,bar,s*.14,0,0).rotation.z=Math.PI/2);
  const blob=new T.Mesh(new T.PlaneGeometry(2,4),new T.MeshBasicMaterial({map:softT,color:'#000',transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.y=.065;K.add(blob);
  o.tail&&o.tail(B,paint,acc,dk,metal);
  // rider skeleton: hips on the seat, legs to the pegs, upper body leans from the hips
  const RD=new T.Group();RD.position.set(0,1.32,-.4);B.add(RD);const UB=keepG(RD);
  const leg=M(o.leg||'#333a4f',{roughness:.6});[-1,1].forEach(s=>{const hip=v3(s*.2,0,0),kn=v3(s*.36,-.05,.42),ft=v3(s*.34,-.66,.1);limb(hip,kn,.14,leg,RD);limb(kn,ft,.12,leg,RD);add(RB(.2,.2,.4,.08),M(o.boot||'#f4f4f4'),RD,ft.x,ft.y-.04,ft.z+.08)});
  const body=M(o.body,{},'p'),hand=M(o.hand||o.body,{},'p');
  if(!o.noTorso){const tor=add(new T.CapsuleGeometry(.31,.4,8,16),body,UB,0,.38,.22);tor.rotation.x=.85;tor.scale.set(1.2*(o.tw||1),1,.92)}
  let armBar=null;if(!o.noArms)[-1,1].forEach(s=>{const PA=s<0?(armBar=keepG(UB)):UB;const sh=v3(s*.36,.6,.46),el=v3(s*.5,.28,.78),gr=v3(s*.44,.06,1.18);limb(sh,el,.12,o.arm?M(o.arm,{},'p'):body,PA);limb(el,gr,.105,o.arm?M(o.arm,{},'p'):body,PA);add(new T.SphereGeometry(.15,14,10),hand,PA,gr.x,gr.y,gr.z)});
  const hold=holdArm(UB,o.arm?M(o.arm,{},'p'):body,hand,-1,o.tw||1);
  const head=keepG(UB,0,.92,.86);
  const anim=[];o.rider&&o.rider({UB,head,RD,B,K,anim,body,M});
  bake(K);
  return {K,B,UB,head,wheels,anim,col:o.paint,armBar,hold}}

const RIVALS=[
 {name:'Riff',paint:'#1db8b2',acc:'#f4f0e2',rim:'#0f6f78',body:'#22c4bd',leg:'#178f8b',boot:'#e9fbf8',noArms:false,
  tail:(B,p,a)=>{add(RB(2.1,.09,.7,.04,2),p,B,0,1.3,-1.15);[-1,1].forEach(s=>{const t=add(RB(.5,.08,.55,.04,2),a,B,s*1.15,1.42,-1.15);t.rotation.z=s*.45});add(RB(.5,.1,.12,.04,2),M('#ff6a3a',{i:1.6},'g'),B,0,1.36,-1.52,false)},
  rider:({UB,head,anim,body,M})=>{const top=add(new T.SphereGeometry(.5,24,14),body,UB,0,.55,.35);top.scale.set(1.3,.42,1.1);
   add(new T.SphereGeometry(.48,20,12),M('#f6fbfb'),UB,0,.45,.37).scale.set(1.15,.3,1);
   [-1,1].forEach(s=>{const f=keepG(UB,s*.55,.55,.35);const w=add(new T.SphereGeometry(.6,18,10),body,f,s*.5,0,-.05);w.scale.set(1,.12,.7);anim.push((r,t)=>f.rotation.z=s*(Math.sin(t*5+s)*.35+.1))});
   [-1,1].forEach(s=>{const h=add(new T.CapsuleGeometry(.06,.3,6,8),body,head,s*.2,.05,.05);h.rotation.x=-.9;h.rotation.z=s*.3});
   add(new T.SphereGeometry(.3,18,12),body,head,0,-.05,-.05).scale.set(1.3,.55,1);
   const tl=add(new T.CylinderGeometry(.02,.05,1.2,8),body,UB,0,.55,-.65);tl.rotation.x=1.2}},
 {name:'Knospa',paint:'#f3ecd8',acc:'#3fae4f',rim:'#3fae4f',body:'#4fbf55',leg:'#3a8f40',boot:'#3a8f40',noTorso:true,arm:'#4fbf55',hand:'#7ed36a',
  tail:(B,p,a)=>{[-1,1].forEach(s=>{const t=add(new T.TorusGeometry(.75,.06,8,28,Math.PI*1.2),a,B,s*.3,.95,-.25);t.rotation.y=Math.PI/2;t.rotation.z=-.3});add(new T.SphereGeometry(.34,20,14),p,B,0,1.2,-1.05).scale.set(1,.7,1.3);add(new T.SphereGeometry(.12,12,8),M('#ff4a4a',{i:1.6},'g'),B,0,1.3,-1.45,false)},
  rider:({UB,head,anim,M})=>{const pot=M('#e46f4c',{roughness:.35},'p');add(new T.CylinderGeometry(.42,.32,.55,24),pot,UB,0,.12,-.05);add(new T.TorusGeometry(.42,.06,8,24),M('#fff6ea',{},'p'),UB,0,.38,-.05).rotation.x=Math.PI/2;
   add(new T.CylinderGeometry(.12,.12,.12,16),M('#6b4a2e'),UB,0,.4,-.05);const st=add(new T.CapsuleGeometry(.08,.6,6,10),M('#4fbf55',{},'p'),UB,0,.78,.2);st.rotation.x=.7;
   const g=M('#4fbf55',{},'p'),inner=M('#ff5a6e',{roughness:.4});[-1,1].forEach(s=>{const j=keepG(head,0,0,0);const shell=add(new T.SphereGeometry(.36,20,12,0,Math.PI*2,0,Math.PI/2),g,j,0,0,0);shell.rotation.x=s>0?0:Math.PI;add(new T.SphereGeometry(.33,18,10,0,Math.PI*2,0,Math.PI/2),inner,j,0,s*-.01,0).rotation.x=s>0?0:Math.PI;
     for(let k=0;k<5;k++){const a=k/5*Math.PI*2;add(new T.ConeGeometry(.04,.12,6),M('#ffffff'),j,Math.cos(a)*.3,s*-.02,Math.sin(a)*.3).rotation.x=s>0?Math.PI:0}
     anim.push((r,t)=>j.rotation.x=s*(.2+Math.max(0,Math.sin(t*3+s))*.25))});
   [-1,1].forEach(s=>{const lf=add(new T.SphereGeometry(.35,14,8),g,UB,s*.32,.35,.75);lf.scale.set(.35,.08,1)})}},
 {name:'Kobalt',paint:'#2c3448',acc:'#ff8a1f',rim:'#9aa3b3',body:'#1d3a8f',leg:'#1a2b5e',boot:'#9aa3b3',hand:'#9aa3b3',noBody:true,
  tail:(B,p,a,d,m)=>{[[0,1.05,.7,.6,.12,1.1],[0,.85,-.2,.5,.1,1.2]].forEach(([x,y,z,w,h,l])=>{const f=add(new T.BoxGeometry(w,h,l),p,B,x,y,z);f.rotation.x=-.25});[-1,1].forEach(s=>{const b=add(new T.BoxGeometry(.08,.08,1.4),p,B,s*.28,1.05,-.6);b.rotation.x=.35});
   add(new T.CylinderGeometry(.07,.07,.75,10),m,B,0,1.0,-.7).rotation.x=.9;for(let k=0;k<7;k++)add(new T.TorusGeometry(.13,.03,6,14),a,B,0,.86+k*.045,-.6-k*.06).rotation.x=Math.PI/2+.9;
   add(new T.BoxGeometry(.55,.18,.5),p,B,0,1.3,-1.1);add(new T.BoxGeometry(.4,.08,.05),M('#ff3030',{i:1.8},'g'),B,0,1.33,-1.36,false)},
  rider:({UB,head,M})=>{add(RB(.7,.55,.6,.1),M('#1d3a8f',{},'p'),UB,0,.45,.3).rotation.x=.6;const cu=M('#c8743a',{metalness:.8,roughness:.25});
   add(new T.SphereGeometry(.34,18,12),cu,UB,.5,.72,.42);add(new T.TorusGeometry(.32,.07,8,20),cu,UB,.5,.72,.42).rotation.y=Math.PI/2;add(new T.SphereGeometry(.2,14,10),M('#1d3a8f',{},'p'),UB,-.38,.66,.44);
   add(RB(.55,.5,.55,.12),M('#2a4bb0',{},'p'),head,0,0,0);add(RB(.5,.08,.05,.03),M('#39e6ff',{i:1.8},'g'),head,0,.02,.28,false);add(new T.CylinderGeometry(.02,.02,.3,6),M('#c8743a',{metalness:.8}),head,.18,.38,-.05)}},
 {name:'Fenn',paint:'#f2e6cf',acc:'#d8432a',rim:'#d8432a',body:'#c8532a',leg:'#5a3a2a',boot:'#2a2a2a',hand:'#2a2a2a',
  tail:(B,p,a,d,m)=>{add(new T.CapsuleGeometry(.22,.6,8,14),a,B,0,1.3,-.95).rotation.x=Math.PI/2+.25;const ex=add(new T.CylinderGeometry(.09,.1,1.1,12),m,B,.32,1.25,-.75);ex.rotation.x=-.8;add(RB(.42,.32,.05,.04),M('#ffffff'),B,0,1.12,-1.35);add(new T.CircleGeometry(.1,14),M('#ff3030',{i:1.6},'g'),B,0,1.38,-1.25,false).rotation.y=Math.PI},
  rider:({UB,head,anim,body,M})=>{add(new T.SphereGeometry(.34,20,14),body,head,0,0,0);add(new T.SphereGeometry(.2,14,10),M('#f6eee0'),head,0,-.12,.2);
   [-1,1].forEach(s=>{const e=add(new T.ConeGeometry(.13,.42,4),body,head,s*.2,.36,-.02);e.rotation.z=-s*.25;add(new T.ConeGeometry(.06,.14,4),M('#1b1b1b'),head,s*.26,.55,-.02).rotation.z=-s*.25});
   const sc=keepG(UB,0,.72,.5);add(RB(.5,.12,.3,.05),M('#2fb7a8',{},'p'),sc,0,0,0);const tail=keepG(sc,0,0,-.15);add(RB(.18,.05,.5,.03,2),M('#2fb7a8',{},'p'),tail,0,0,-.25);anim.push((r,t)=>{tail.rotation.y=Math.sin(t*11)*.3;tail.rotation.x=.25*(1-r.spd/MAX)});
   const tl=keepG(UB,0,.2,-.25);const tt=add(new T.CapsuleGeometry(.17,.6,6,10),body,tl,0,0,-.35);tt.rotation.x=Math.PI/2-.3;add(new T.SphereGeometry(.16,12,8),M('#f6eee0'),tl,0,-.18,-.75);anim.push((r,t)=>tl.rotation.y=Math.sin(t*6)*.25)}},
 {name:'Miso',paint:'#cfd5dc',acc:'#e9edf2',rim:'#8c939e',body:'#8a8f99',leg:'#5d616b',boot:'#2a2a2a',hand:'#2a2a2a',noBody:true,
  tail:(B,p,a,d,m)=>{const st=M('#d6dce3',{metalness:.85,roughness:.2});add(new T.SphereGeometry(.5,24,16),st,B,0,1.15,.6).scale.set(.9,.75,1.2);add(new T.SphereGeometry(.45,24,16),st,B,0,1.2,-.95).scale.set(.95,.8,1.1);
   [-1,1].forEach(s=>{add(new T.CylinderGeometry(.07,.07,.4,12),st,B,s*.22,.95,-1.35).rotation.x=Math.PI/2+.2});add(new T.SphereGeometry(.09,10,8),M('#ff4040',{i:1.6},'g'),B,0,1.32,-1.4,false)},
  rider:({UB,head,anim,B,body,M})=>{add(new T.SphereGeometry(.45,22,14),body,UB,0,.45,.3).scale.set(1.05,1,.9);add(new T.SphereGeometry(.33,20,14),body,head,0,0,0);
   [-1,1].forEach(s=>add(new T.SphereGeometry(.11,12,8),M('#3b3d44'),head,s*.24,.25,-.05).scale.set(1,1,.5));
   const hat=add(new T.CylinderGeometry(.2,.17,.32,18),M('#ffffff'),head,.06,.42,0);hat.rotation.z=-.35;add(new T.SphereGeometry(.24,16,10),M('#ffffff'),head,.13,.6,0).scale.set(1,.6,1);
   const tl=keepG(UB,0,.15,-.2);for(let k=0;k<5;k++)add(new T.SphereGeometry(.15-k*.012,12,8),M(k%2?'#3b3d44':'#b9bdc6'),tl,0,k*.08,-.15-k*.13);anim.push((r,t)=>tl.rotation.y=Math.sin(t*5)*.3);
   const steam=[-1,1].map(s=>{const p=add(new T.SphereGeometry(.12,10,8),mat('#ffffff',{transparent:true,opacity:.6}),B,s*.22,1.0,-1.6,false);p.userData.nomerge=true;return p});anim.push((r,t)=>steam.forEach((p,i)=>{const k=(t*1.6+i*.5)%1;p.position.set(p.position.x,1+k*.6,-1.6-k*.4);p.scale.setScalar(.6+k*1.4);p.material.opacity=.6*(1-k)}))}},
 {name:'Vela',paint:'#2c2142',acc:'#7a4fd8',rim:'#c9a23a',body:'#4a2f78',leg:'#2c2142',boot:'#e9dcc0',hand:'#e9dcc0',
  tail:(B,p,a)=>{add(new T.CapsuleGeometry(.18,.7,8,14),p,B,0,1.28,-.95).rotation.x=Math.PI/2+.25;[-1,1].forEach(s=>{const c=add(new T.TorusGeometry(.17,.035,8,20,Math.PI),M('#ffcf5a',{i:1.8},'g'),B,s*.14,1.32,-1.36,false);c.rotation.z=s*Math.PI/2})},
  rider:({UB,head,anim,body,M})=>{add(new T.TorusGeometry(.3,.13,10,20),M('#f2e6cc',{roughness:.9}),UB,0,.72,.55).rotation.x=Math.PI/2-.4;add(new T.SphereGeometry(.3,18,12),M('#5a3a8a',{},'p'),head,0,0,0);
   [-1,1].forEach(s=>{const an=add(new T.CylinderGeometry(.015,.02,.5,6),M('#f2e6cc'),head,s*.12,.38,.05);an.rotation.z=-s*.5;an.rotation.x=-.3;add(new T.SphereGeometry(.05,8,6),M('#f2e6cc'),head,s*.27,.6,-.02)});
   const wingT=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#8a5cd8';g.fillRect(0,0,w,h);g.fillStyle='#5a35a8';g.fillRect(0,h*.7,w,h*.3);g.fillStyle='#ffcf5a';g.beginPath();g.arc(w*.5,h*.45,26,0,7);g.fill();g.fillStyle='#2c2142';g.beginPath();g.arc(w*.5,h*.45,12,0,7);g.fill()});
   const wm=new T.MeshStandardMaterial({map:wingT,roughness:.6,side:T.DoubleSide});[-1,1].forEach(s=>{const wg=keepG(UB,s*.1,.62,.2);const w=add(new T.CircleGeometry(.62,24),wm,wg,s*.55,.15,0);w.rotation.x=-Math.PI/2+.55;w.scale.set(1,1.25,1);anim.push((r,t)=>wg.rotation.z=s*(.15+Math.sin(t*7+s)*.12))})}},
 {name:'Basalt',paint:'#3b3f46',acc:'#585e68',rim:'#ff8a2a',body:'#7d7a74',leg:'#5f5c57',boot:'#5f5c57',noBody:true,tw:1.25,
  tail:(B,p,a)=>{const fM=M('#3b3f46',{flatShading:true,roughness:.5,metalness:.3});[[0,1.15,.75,.5,.4,.7],[0,1.25,-.15,.45,.3,.6],[0,1.25,-.95,.5,.36,.6]].forEach(([x,y,z,sx,sy,sz])=>{const f=add(new T.DodecahedronGeometry(1,0),fM,B,x,y,z);f.scale.set(sx,sy,sz)});add(new T.BoxGeometry(.4,.1,.06),M('#ff8a2a',{i:2},'g'),B,0,1.42,-1.45,false)},
  rider:({UB,head,M})=>{const rk=M('#8a857c',{flatShading:true,roughness:.9});[[-.5,.62,.4,.38],[.5,.62,.4,.38],[0,.4,.2,.42],[0,.2,.0,.32]].forEach(([x,y,z,s])=>{const r=add(new T.DodecahedronGeometry(s,0),rk,UB,x,y,z);r.rotation.set(x,y,z)});
   const cr=M('#ff9a3a',{i:2.2},'g');[[-.15,.45,-.05,.5,.04],[.15,.3,-.05,.35,.04],[0,.55,-.1,.04,.3]].forEach(([x,y,z,w,h])=>add(new T.BoxGeometry(w,h,.04),cr,UB,x,y,z-.12,false).rotation.x=.6);
   add(new T.DodecahedronGeometry(.26,0),rk,head,0,-.15,-.1);[-1,1].forEach(s=>add(new T.BoxGeometry(.06,.04,.02),cr,head,s*.08,-.12,.14,false))}},
 {name:'Nori',paint:'#0f6f78',acc:'#e9b44c',rim:'#e9b44c',body:'#ff6a55',leg:'#ff6a55',boot:'#ff6a55',noBody:true,noTorso:true,arm:'#ff6a55',
  tail:(B,p,a)=>{add(new T.CapsuleGeometry(.42,1.2,10,20),p,B,0,1.12,0).rotation.x=Math.PI/2;add(new T.TorusGeometry(.26,.06,10,24),a,B,0,1.15,-1.03);add(new T.CircleGeometry(.22,24),M('#7fe6ff',{i:.9},'g'),B,0,1.15,-1.05,false).rotation.y=Math.PI;
   [-1,1].forEach(s=>add(new T.ConeGeometry(.12,.3,10),a,B,s*.36,1.05,-.85).rotation.x=-Math.PI/2)},
  rider:({UB,head,anim,body,M})=>{const hd=keepG(UB,0,.8,.2);add(new T.SphereGeometry(.48,24,16),body,hd,0,.1,-.1).scale.set(1,1.2,1);for(let k=0;k<6;k++)add(new T.SphereGeometry(.06,8,6),M('#ff9c8a'),hd,Math.cos(k)*.4,-.05+k*.06,-.32+Math.sin(k)*.05);
   add(new T.TorusGeometry(.49,.04,8,28),M('#7a4a2a'),hd,0,.05,-.1).rotation.x=Math.PI/2-.1;[-1,1].forEach(s=>add(new T.CylinderGeometry(.11,.11,.08,16),M('#e9b44c',{metalness:.7,roughness:.2}),hd,s*.18,.05,.35).rotation.x=Math.PI/2);
   anim.push((r,t)=>hd.scale.set(1,1+Math.sin(t*4)*.04,1));
   for(let k=0;k<4;k++){const a=(k/4-.375)*1.6,tg=keepG(UB,Math.sin(a)*.4,.3,-.1);const c=add(new T.TorusGeometry(.25,.07,8,14,Math.PI*1.2),body,tg,0,-.2,0);c.rotation.y=a;anim.push((r,t)=>tg.rotation.x=Math.sin(t*4+k)*.25)}}},
 {name:'Orbi',paint:'#7d1f3d',acc:'#ffd0e0',rim:'#ffd0e0',body:'#ff5fa2',leg:'#2a2340',boot:'#ffffff',hand:'#f2c7a8',
  tail:(B,p,a,d)=>{add(new T.CapsuleGeometry(.24,.5,8,14),p,B,0,1.28,-.9).rotation.x=Math.PI/2+.25;const deck=add(RB(.72,.42,.2,.05),M('#2b2433'),B,0,1.2,-1.28);
   const reel=M('#f4f4f4');[-1,1].forEach(s=>{add(new T.CylinderGeometry(.11,.11,.04,18),reel,B,s*.17,1.22,-1.39).rotation.x=Math.PI/2;add(new T.CylinderGeometry(.04,.04,.05,8),d,B,s*.17,1.22,-1.41).rotation.x=Math.PI/2});add(new T.BoxGeometry(.6,.06,.02),M('#ff5fa2',{i:1.5},'g'),B,0,1.37,-1.39,false)},
  rider:({UB,head,M})=>{const sk=M('#f2c7a8');add(new T.SphereGeometry(.32,20,14),sk,head,0,0,.02);const hr=M('#3a2338',{},'p');add(new T.SphereGeometry(.35,20,14,0,Math.PI*2,0,Math.PI*.62),hr,head,0,.04,-.02).rotation.x=-.3;
   [-1,1].forEach(s=>{add(new T.SphereGeometry(.13,12,8),hr,head,s*.33,.08,-.18);add(new T.CylinderGeometry(.13,.13,.12,18),M('#d8dde4',{metalness:.9,roughness:.2}),head,s*.34,-.02,0).rotation.z=Math.PI/2});
   add(new T.TorusGeometry(.36,.04,8,24,Math.PI),M('#d8dde4',{metalness:.9,roughness:.2}),head,0,0,0)}},
 {name:'Zapp',paint:'#f1f1ee',acc:'#3a7bff',rim:'#3a3f4c',body:'#ffcc22',leg:'#8a8f99',boot:'#3a3f4c',hand:'#3a3f4c',noTorso:true,
  tail:(B,p,a)=>{add(RB(.5,.32,.8,.06),p,B,0,1.22,-.95);[['#ff3b30',.16],['#3a7bff',-.16],['#ffcc22',0]].forEach(([c,x],k)=>{const cv=new T.CatmullRomCurve3([v3(x,1.0,.4),v3(x*1.6,.8,-.2),v3(x*1.2,1.0,-.7),v3(x,1.2,-1.3)]);add(new T.TubeGeometry(cv,16,.035,6),M(c,{},'p'),B,0,0,0)});add(new T.BoxGeometry(.26,.2,.05),M('#ff3030',{i:2},'g'),B,0,1.3,-1.37,false)},
  rider:({UB,head,anim,M})=>{const y=M('#ffcc22',{},'p');add(RB(.62,.55,.5,.1),y,UB,0,.38,.25).rotation.x=.5;add(RB(.3,.25,.05,.03),M('#3a3f4c'),UB,0,.5,.0).rotation.x=.5;
   add(RB(.52,.42,.46,.1),y,head,0,0,0);add(RB(.42,.24,.04,.04),M('#1d2433'),head,0,.02,.24);const an=keepG(head,.12,.2,0);add(new T.CylinderGeometry(.015,.015,.45,6),M('#3a3f4c'),an,0,.22,0);add(new T.SphereGeometry(.07,10,8),M('#ff3b30',{i:1.2},'g'),an,0,.46,0);
   anim.push((r,t)=>{an.rotation.z=Math.sin(t*9)*.35*(.3+r.spd/MAX);an.rotation.x=Math.sin(t*7)*.15})}},
 {name:'Queen Sirin',paint:'#0f8a5c',acc:'#e9c24a',rim:'#e9c24a',body:'#1e6fd0',leg:'#0f4a8a',boot:'#e9c24a',hand:'#e9c24a',
  tail:(B,p,a)=>{add(new T.CapsuleGeometry(.22,.5,8,14),p,B,0,1.25,-.85).rotation.x=Math.PI/2+.25;for(let k=0;k<3;k++){add(RB(.75-k*.12,.06,.42,.03,2),p,B,0,1.2+k*.14,-1.18-k*.05);add(RB(.75-k*.12,.02,.04,.01,2),a,B,0,1.2+k*.14,-1.4-k*.05)}add(new T.BoxGeometry(.3,.05,.03),M('#ff3030',{i:1.8},'g'),B,0,1.12,-1.32,false)},
  rider:({UB,head,anim,body,M})=>{const nk=add(new T.CapsuleGeometry(.12,.35,6,10),body,UB,0,.8,.55);nk.rotation.x=.3;add(new T.SphereGeometry(.24,18,12),body,head,0,0,0);
   for(let k=-1;k<=1;k++){add(new T.CylinderGeometry(.012,.012,.22,5),M('#0f4a8a'),head,k*.06,.28,-.02);add(new T.SphereGeometry(.04,8,6),M('#38d6c8'),head,k*.06,.4,-.02)}
   const eyeT=canvasTex(64,128,(g,w,h)=>{g.fillStyle='#0f8a5c';g.fillRect(0,0,w,h);g.fillStyle='#e9c24a';g.beginPath();g.ellipse(w/2,h*.28,22,26,0,0,7);g.fill();g.fillStyle='#1e6fd0';g.beginPath();g.ellipse(w/2,h*.28,12,15,0,0,7);g.fill()});
   const fm=new T.MeshStandardMaterial({map:eyeT,roughness:.5,side:T.DoubleSide});const fan=keepG(UB,0,.35,-.2);for(let k=0;k<7;k++){const a=(k-3)*.32,f=add(new T.PlaneGeometry(.3,.9),fm,fan,Math.sin(a)*.4,Math.cos(a)*.45,0);f.rotation.z=-a;f.rotation.x=.25}
   anim.push((r,t)=>fan.rotation.z=Math.sin(t*3)*.06)}}
];
