// track residents: mechanical castle guards (own design) who push a tool cart slowly across one half of the road
const critters=[];
{const body=rim(mat('#c9773d',{metalness:.6,roughness:.35}),'#ffe2b8',.3),dark=mat('#2b2f38',{metalness:.5,roughness:.5}),eye=glow('#7ff6ff',2.4),lampM=glow('#ffd27a',3),cartM=mat('#7a5433',{roughness:.8}),wheelM=mat('#22252b',{roughness:.6}),toolM=mat('#cfd5dc',{metalness:.7,roughness:.3});
 for(const spot of SEC.critters)for(let k=0;k<spot.n;k++){const g=new T.Group();S.add(g);
  add(RB(.9,1.1,.7,.18,2),body,g,0,1.15,0);add(new T.CylinderGeometry(.12,.12,.5,8),dark,g,-.22,.35,0);add(new T.CylinderGeometry(.12,.12,.5,8),dark,g,.22,.35,0);
  add(RB(.62,.48,.55,.14,2),body,g,0,1.98,0);add(new T.BoxGeometry(.42,.1,.05),eye,g,0,2.0,.29,false);
  add(new T.SphereGeometry(.13,10,8),lampM,g,0,2.36,0,false);add(new T.CylinderGeometry(.03,.03,.2,6),dark,g,0,2.26,0);
  flare('#ffd27a',2.6,g,0,2.4,0,.8);
  [-1,1].forEach(s=>{const a=add(new T.CapsuleGeometry(.09,.5,4,8),dark,g,s*.5,1.25,.38);a.rotation.x=1.25});
  const cart=new T.Group();cart.position.set(0,0,1.25);g.add(cart);add(RB(1.4,.55,1.0,.08,2),cartM,cart,0,.62,0);[[-.55,-.35],[.55,-.35],[-.55,.35],[.55,.35]].forEach(([x,z])=>add(new T.CylinderGeometry(.18,.18,.12,12),wheelM,cart,x,.18,z).rotation.z=Math.PI/2);
  add(new T.BoxGeometry(.9,.12,.18),toolM,cart,-.1,1.0,.1);add(new T.CylinderGeometry(.08,.08,.7,8),toolM,cart,.35,1.1,-.1).rotation.z=1.2;add(RB(.36,.3,.3,.05,1),mat('#c9473d'),cart,-.35,1.05,-.2);
  const lo=spot.lo??-W,hi=spot.hi??W;
  bake(g);critters.push({m:g,feet:[],i:spot.i+k*14,lat:k?lo+1:hi-1,lo,hi,dir:k?1:-1,spd:.85+k*.15,ph:k*2,hit:new Set(),x:0,y:0,z:0,hop:0,r2:3.4})}}

// v21.4: the tunnel workers get their Blender model (assets/models/items/worker.glb, front +z like the code shape, cart in front); the code shape is the fallback
function critterSwap(){if(!MSH.worker)return;for(const c of critters){while(c.m.children.length)c.m.remove(c.m.children[0]);c.m.add(MSH.worker.clone());const p=c.m.position.clone(),q=c.m.rotation.y;c.m.position.set(0,0,0);c.m.rotation.set(0,0,0);bake(c.m);c.m.position.copy(p);c.m.rotation.y=q}}   // baked at the origin: before the start the critter position is still unset (NaN) and a NaN matrix made the merged mesh invisible forever
