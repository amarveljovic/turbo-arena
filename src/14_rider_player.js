// ---------- Kaito's sport bike ----------
const K=new T.Group(), B=new T.Group();K.add(B);S.add(K);
const paint=rim(phys('#7b3cff',{roughness:.22,metalness:.05,clearcoat:1,clearcoatRoughness:.04}),'#e2d4ff',.35);
const yel=rim(phys('#ffc21f',{roughness:.25}),'#fff3b0',.3), wht=rim(phys('#f7f7fb',{roughness:.3}),'#ffffff',.25);
const dark=mat('#2a2f42',{roughness:.5}), chrome=mat('#ffffff',{roughness:.08,metalness:1}), satin=mat('#c9d0da',{roughness:.3,metalness:.9});
const treadT=canvasTex(16,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#8e929c';for(let y=0;y<h;y+=16){g.fillRect(0,y,w*.45,5);g.fillRect(w*.55,y+8,w*.45,5)}});treadT.repeat.set(1,3);
const tyreM=mat('#2b2d33',{map:treadT,roughness:.9,envMapIntensity:.15});
function tyreGeo(R,w){const ri=R*.62,pts=[[ri,-w/2],[R-.15,-w/2],[R-.05,-w/2+.06],[R,-w/2+.17],[R,w/2-.17],[R-.05,w/2-.06],[R-.15,w/2],[ri,w/2]].map(([x,y])=>new T.Vector2(x,y));return new T.LatheGeometry(pts,40)}
const wheels=[];let frontPiv;
[[1.2,.5,.34,1],[-1.05,.53,.42,0]].forEach(([z,r,w,f])=>{const piv=new T.Group();piv.position.set(0,r,z);B.add(piv);const sp=new T.Group();piv.add(sp);
  add(tyreGeo(r,w),tyreM,sp).rotation.z=Math.PI/2;
  add(new T.CylinderGeometry(r*.64,r*.64,w*.55,32),yel,sp).rotation.z=Math.PI/2;
  for(let k=0;k<5;k++){const sp2=add(RB(.07,r*1.1,.12,.03,2),yel,sp,0,0,0);sp2.rotation.x=k/5*Math.PI*2}
  add(new T.CylinderGeometry(r*.2,r*.2,w*.75,16),satin,sp).rotation.z=Math.PI/2;
  if(f){add(new T.CylinderGeometry(r*.5,r*.5,.03,32),chrome,sp,.2,0,0).rotation.z=Math.PI/2}
  wheels.push({sp,r});if(f)frontPiv=piv});
// fork
const fork=new T.Group();fork.position.set(0,.5,1.2);B.add(fork);
[-1,1].forEach(s=>{const t=add(new T.CylinderGeometry(.055,.06,1.05,12),chrome,fork,s*.24,.5,-.2);t.rotation.x=-.4;add(new T.CylinderGeometry(.075,.075,.45,12),yel,fork,s*.24,.15,-.03).rotation.x=-.4});
// body: front cowl, screen, headlight, tank, side panels, belly, seat, tail
add(new T.CapsuleGeometry(.34,.55,10,24),paint,B,0,1.12,.95).rotation.x=Math.PI/2-.55;
add(new T.SphereGeometry(.3,24,16),paint,B,0,1.0,1.18).scale.set(1.25,.95,1.1);
add(new T.SphereGeometry(.15,20,14),glow('#fff7d6',1.2),B,0,1.0,1.46,false).scale.set(1.2,1,.6);
add(new T.SphereGeometry(.34,24,12,0,Math.PI*2,0,Math.PI*.5),phys('#7fd6ff',{roughness:.05,transparent:true,opacity:.55,clearcoat:1}),B,0,1.32,.92,false).scale.set(.95,1.1,.55);
add(new T.SphereGeometry(.4,28,20),paint,B,0,1.25,.38).scale.set(.95,.72,1.3);
add(RB(.12,.06,.7,.03,2),yel,B,0,1.52,.38,false);
[-1,1].forEach(s=>{const pnl=add(RB(.18,.62,1.15,.08),paint,B,s*.33,.92,.45);pnl.rotation.z=s*.06});
const numT=canvasTex(128,128,(g)=>{g.fillStyle='#fff';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.fillStyle='#ffc21f';g.beginPath();g.arc(64,64,50,0,7);g.fill();g.font='84px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1b2a4a';g.fillText('7',64,70)});
[-1,1].forEach(s=>add(new T.CircleGeometry(.2,28),mat('#fff',{map:numT,roughness:.35}),B,s*.43,.95,.5,false).rotation.y=s*Math.PI/2);
add(RB(.5,.4,.75,.12),dark,B,0,.66,.15);
add(RB(.42,.14,.75,.07),dark,B,0,1.27,-.42);
add(new T.CapsuleGeometry(.3,.6,10,24),paint,B,0,1.3,-.95).rotation.x=Math.PI/2+.32;
[-1,1].forEach(s=>{const fin=add(RB(.12,.34,.75,.05,2),yel,B,s*.27,1.32,-1.0);fin.rotation.x=.3});
add(RB(.5,.12,.16,.05,2),glow('#ff3a3a',1.6),B,0,1.48,-1.36,false);
const plate=add(new T.PlaneGeometry(.42,.32),mat('#fff',{map:numT,roughness:.35}),B,0,1.08,-1.5,false);plate.rotation.y=Math.PI;plate.rotation.x=-.2;
add(new T.SphereGeometry(.58,28,14,0,Math.PI*2,0,Math.PI*.42),paint,B,0,.62,-1.05).scale.set(.48,1,1);
// swingarm, rear hugger, exhaust
[-1,1].forEach(s=>{const sa=add(RB(.08,.14,1.05,.04,2),satin,B,s*.2,.6,-.55);sa.rotation.x=.08});
add(new T.TorusGeometry(.6,.09,8,24,Math.PI*.6),dark,B,0,.53,-1.05,false).rotation.set(0,Math.PI/2,Math.PI*.35);
const ex=new T.Group();ex.position.set(.28,.82,-.95);ex.rotation.x=-.25;B.add(ex);add(new T.CylinderGeometry(.11,.13,.75,20),chrome,ex).rotation.x=Math.PI/2;add(new T.TorusGeometry(.11,.025,8,20),dark,ex,0,0,-.38,false);
const flame=new T.Mesh(new T.ConeGeometry(.24,.95,16),new T.MeshBasicMaterial({color:'#ffb020',transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));flame.rotation.x=-Math.PI/2;flame.position.set(0,0,-.95);flame.visible=false;ex.add(flame);
// handlebar, pegs
const bar=new T.Group();bar.position.set(0,1.38,.78);B.add(bar);[-1,1].forEach(s=>{add(new T.CylinderGeometry(.035,.035,.32,10),satin,bar,s*.24,0,0).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.05,.05,.16,12),dark,bar,s*.44,0,0).rotation.z=Math.PI/2});
[-1,1].forEach(s=>add(new T.CylinderGeometry(.04,.04,.22,10),satin,B,s*.33,.62,-.32).rotation.z=Math.PI/2);
// contact: one soft blob for the bike and tight dark patches right under each tyre
const blob=new T.Mesh(new T.PlaneGeometry(2.2,4.2),new T.MeshBasicMaterial({map:softT,color:'#000',transparent:true,opacity:.5,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.set(0,.065,0);K.add(blob);
const contact=[1.2,-1.05].map(z=>{const m=new T.Mesh(new T.PlaneGeometry(.7,1.0),new T.MeshBasicMaterial({map:softT,color:'#000',transparent:true,opacity:.75,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,.07,z);K.add(m);return m});

// ---------- Kaito: recognisable from behind (spiky navy hair with cyan tips, goggle strap, pink scarf, navy jacket with cyan stripes and a big K) ----------
const skin=rim(mat('#ffd6bd',{roughness:.45}),'#ffe8d8',.3), jacketM=rim(phys('#f4f6ff',{roughness:.42,clearcoat:.35}),'#bfeaff',.35), navyM=rim(phys('#2a3a8c',{roughness:.45,clearcoat:.35}),'#8fdcff',.5), hair=rim(phys('#3550e6',{roughness:.3,clearcoat:.8,clearcoatRoughness:.15}),'#86b8ff',.55), glove=rim(phys('#2a3a8c',{roughness:.4,clearcoat:.3}),'#8fdcff',.4), cyan=glow('#29e0ff',1.1), pants=rim(mat('#2b2f45',{roughness:.6}),'#9fb0ff',.25);
const RD=new T.Group();RD.position.set(0,1.32,-.4);B.add(RD); // pivot at the hips: the upper body leans from here
const UB=new T.Group();RD.add(UB);
// legs (stay with the bike): hip -> knee -> foot on the peg
[-1,1].forEach(s=>{const hip=v3(s*.2,0,0),kn=v3(s*.36,-.05,.42),ft=v3(s*.34,-.66,.1);limb(hip,kn,.15,pants,RD);limb(kn,ft,.13,pants,RD);add(RB(.2,.22,.42,.08),wht,RD,ft.x,ft.y-.04,ft.z+.08)});
add(new T.SphereGeometry(.27,20,14),pants,RD,0,.02,-.05).scale.set(1.35,.8,1.1);
// torso leaning forward
const torso=add(new T.CapsuleGeometry(.33,.42,10,22),jacketM,UB,0,.38,.22);torso.rotation.x=.85;torso.scale.set(1.22,1,.92);
const backT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#f4f6ff';g.fillRect(0,0,w,h);g.fillStyle='#2a3a8c';g.fillRect(0,0,w,h*.16);g.fillStyle='#29e0ff';g.fillRect(w*.18,0,w*.08,h);g.fillRect(w*.74,0,w*.08,h);g.fillStyle='#ff4f9a';g.beginPath();g.arc(w/2,h*.5,62,0,7);g.fill();g.fillStyle='#ffffff';g.beginPath();g.arc(w/2,h*.5,52,0,7);g.fill();g.font='96px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ff4f9a';g.fillText('K',w/2,h*.53)});
const back=add(new T.SphereGeometry(.4,32,20,0,Math.PI*2,0,Math.PI*.5),rim(phys('#ffffff',{map:backT,roughness:.45,clearcoat:.3}),'#8fdcff',.4),UB,0,.42,.12,false);back.rotation.x=.85-Math.PI/2-.1;back.scale.set(1.12,.35,1.12);
[-1,1].forEach(s=>add(new T.SphereGeometry(.21,20,14),navyM,UB,s*.36,.62,.46));
add(new T.TorusGeometry(.2,.08,12,28),wht,UB,0,.72,.58).rotation.x=Math.PI/2-.4;
// arms to the grips
const grips=[];let kArmBar=null;[-1,1].forEach(s=>{let PA=UB;if(s<0){kArmBar=new T.Group();UB.add(kArmBar);PA=kArmBar}const sh=v3(s*.38,.6,.46),el=v3(s*.5,.28,.78),gr=v3(s*.44,.06,1.18);limb(sh,el,.13,jacketM,PA);limb(el,gr,.115,jacketM,PA);add(new T.TorusGeometry(.12,.04,10,20),cyan,PA,el.x,el.y,el.z,false).rotation.x=.5;grips.push(add(new T.SphereGeometry(.16,20,14),glove,PA,gr.x,gr.y,gr.z))});
const kHold=holdArm(UB,jacketM,glove,-1,1.05);
// head
const headG=new T.Group();headG.position.set(0,.9,.9);headG.scale.setScalar(1.25);UB.add(headG);
add(new T.SphereGeometry(.4,44,32),skin,headG).scale.set(.97,1,1);
add(new T.SphereGeometry(.2,24,16),skin,headG,0,-.2,.16).scale.set(1,.8,1);
[-1,1].forEach(s=>{add(new T.SphereGeometry(.125,28,20),mat('#fff',{roughness:.1}),headG,s*.15,0,.33,false).scale.set(.85,1.3,.45);
  add(new T.SphereGeometry(.09,24,16),mat('#18a8ff',{roughness:.08,emissive:'#0a5bd0',emissiveIntensity:.5}),headG,s*.145,-.015,.378,false).scale.set(.85,1.22,.4);
  add(new T.SphereGeometry(.048,16,10),mat('#0b1030',{roughness:.1}),headG,s*.145,-.02,.398,false).scale.set(.85,1.2,.4);
  add(new T.SphereGeometry(.028,10,8),glow('#ffffff',1),headG,s*.125,.035,.41,false);
  add(new T.BoxGeometry(.16,.032,.04),hair,headG,s*.15,.155,.365,false).rotation.z=s*.25;
  add(new T.SphereGeometry(.06,12,8),mat('#ff9aa8',{roughness:.6,transparent:true,opacity:.55}),headG,s*.25,-.13,.33,false).scale.set(1,.55,.3);
  add(new T.SphereGeometry(.09,14,10),skin,headG,s*.38,-.02,0).scale.set(.5,1,.8)});
add(new T.TorusGeometry(.065,.018,8,16,Math.PI),mat('#8a2a3a'),headG,0,-.16,.355,false).rotation.z=Math.PI;
add(new T.SphereGeometry(.44,40,24,0,Math.PI*2,0,Math.PI*.6),hair,headG,0,.05,-.04).rotation.x=-.35;
// big swept-back spikes, cyan tips: the silhouette from behind
const spikes=[[0,.36,-.2,-1.35,0,.62],[.2,.3,-.22,-1.45,.45,.55],[-.2,.3,-.22,-1.45,-.45,.55],[.32,.1,-.24,-1.6,1.0,.46],[-.32,.1,-.24,-1.6,-1.0,.46],[0,.44,.08,-.75,0,.5],[.22,.4,.08,-.7,.6,.42],[-.22,.4,.08,-.7,-.6,.42],[.12,.08,-.38,-1.9,.35,.36],[-.12,.08,-.38,-1.9,-.35,.36],
  [.12,.24,.3,.55,.3,.3],[-.12,.24,.3,.55,-.3,.3],[0,.3,.28,.45,0,.32],[.34,0,.15,.2,1.4,.3],[-.34,0,.15,.2,-1.4,.3]];
const hairBits=spikes.map(([x,y,z,rx,rz,l])=>{const c=add(new T.ConeGeometry(.15,l,18),hair,headG,x,y,z);c.rotation.set(rx,0,rz);c.scale.z=.55;const tip=add(new T.ConeGeometry(.055,l*.32,12),cyan,c,0,l*.34,0,false);return c});
// goggles on the forehead, strap around the back
const gg=new T.Group();gg.position.set(0,.27,.22);gg.rotation.x=-.55;headG.add(gg);
add(new T.TorusGeometry(.415,.035,10,48),dark,headG,0,.2,0).rotation.x=Math.PI/2-.35;
[-1,1].forEach(s=>{add(new T.CylinderGeometry(.11,.11,.08,28),wht,gg,s*.13,0,0).rotation.x=Math.PI/2;add(new T.CircleGeometry(.085,28),phys('#ff9a2f',{roughness:.05,metalness:.2,emissive:'#7a3000',emissiveIntensity:.4}),gg,s*.13,0,.045,false)});
// scarf: chain of segments that trails in the wind
const scarf=[];let sp0=UB;const scM=rim(mat('#ff4f9a',{roughness:.5}),'#ffc0dc',.45);for(let i=0;i<4;i++){const g=new T.Group();g.position.set(i?0:.1,i?0:.75,i?-.36:.46);sp0.add(g);add(RB(.3-i*.03,.07,.4,.03,2),scM,g,0,0,-.18);scarf.push(g);sp0=g}
