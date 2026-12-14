{const STEP=8,SEG=LEN/N*STEP,RD=CROWD.RD,RH=CROWD.RH,Y0=CROWD.Y0,Y3=Y0+3*RH,HW=9.8;
 const steps=[],stairs=[],roofs=[],posts=[],benches=[],pass={p:[],c:[],i:[]};
 // awning: burgundy and cream stripes, a scalloped valance with a gold hem at the front (one texture, cut out by alpha)
 const awT=canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);const top=h*.72;for(let x=0;x<w;x+=64){g.fillStyle='#8a1c36';g.fillRect(x,0,32,top);g.fillStyle='#f3e6cf';g.fillRect(x+32,0,32,top)}
   for(let x=0;x<w;x+=32){const gr=g.createLinearGradient(x,0,x+32,0);gr.addColorStop(0,'rgba(0,0,0,.16)');gr.addColorStop(.5,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=gr;g.fillRect(x,0,32,top)}
   for(let x=0;x<w;x+=64){for(const [dx,c] of[[0,'#8a1c36'],[32,'#f3e6cf']]){g.fillStyle=c;g.beginPath();g.moveTo(x+dx,top);g.lineTo(x+dx+32,top);g.lineTo(x+dx+32,h*.86);g.quadraticCurveTo(x+dx+16,h*1.02,x+dx,h*.86);g.closePath();g.fill();
     g.strokeStyle='#e2b64e';g.lineWidth=5;g.beginPath();g.moveTo(x+dx+32,h*.86);g.quadraticCurveTo(x+dx+16,h*1.02,x+dx,h*.86);g.stroke()}}
   g.fillStyle='#e2b64e';g.fillRect(0,top-3,w,6)});awT.wrapT=T.ClampToEdgeWrapping;
 const awM=mat('#fff',{map:awT,alphaTest:.5,side:T.DoubleSide,roughness:.85,emissive:'#ffffff',emissiveMap:awT,emissiveIntensity:.1});
 // local frame of a block: x along, z outwards (0 = first row), y up
 const awG=(()=>{const L=SEG+.04,y0=8.1,y1=10.3,z0=-1.5,z1=9.6,rep=L/2.4,pos=[-L/2,y1,z1, L/2,y1,z1, -L/2,y0,z0, L/2,y0,z0, -L/2,y0,z0, L/2,y0,z0, -L/2,y0-1.0,z0, L/2,y0-1.0,z0],uv=[0,1,rep,1,0,.28,rep,.28, 0,.28,rep,.28,0,0,rep,0];
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,2,1,1,2,3,4,6,5,5,6,7]);g.computeVertexNormals();return g})();
 const postG=mergeGeometries([new T.CylinderGeometry(.11,.14,8.2,6,1,true).translate(0,4.1,-1.3),new T.CylinderGeometry(.24,.3,.3,6).translate(0,.15,-1.3),new T.SphereGeometry(.2,6,4).translate(0,8.3,-1.3),new T.BoxGeometry(.1,.1,1.1).translate(0,7.2,-.8)].map(q=>{const n=q.index?q.toNonIndexed():q;n.deleteAttribute('uv');return n}));
 const lampG=new T.CylinderGeometry(.2,.15,.5,6).translate(0,6.75,-.3);
 // wooden bench of one block (7.8 m): light seat with a bright front edge, darker apron and supports, and a dark strip on the stone below it (its shadow)
 const benchT=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let k=0;k<70;k++){const y=(k*37)%h,v=200+((k*53)%55);g.fillStyle=`rgba(${v-60},${v-80},${v-100},.22)`;g.fillRect((k*71)%w,y,40+((k*29)%120),1+(k%2))}g.fillStyle='rgba(40,24,12,.55)';g.fillRect(0,0,2,h);g.fillRect(w/2,0,2,h)});benchT.wrapS=benchT.wrapT=T.RepeatWrapping;
 const benchG=(()=>{const L=7.8,gs=[],cc=new T.Color(),bx=(sx,sy,sz,x,y,z,c,rep=1)=>{const g=new T.BoxGeometry(sx,sy,sz).translate(x,y,z).toNonIndexed(),n=g.attributes.position.count,ca=new Float32Array(n*3);cc.set(c);for(let i=0;i<n;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b;g.attributes.uv.setX(i,g.attributes.uv.getX(i)*rep)}g.setAttribute('color',new T.BufferAttribute(ca,3));gs.push(g)};
   bx(L,.09,.52,0,.5,0,'#c2925c',5);bx(L,.035,.07,0,.552,-.225,'#ecc892',5);bx(L,.2,.05,0,.37,-.235,'#855a34',5);for(let k=0;k<5;k++)bx(.13,.46,.44,-L/2+.5+k*(L-1)/4,.23,.01,'#63402a');bx(L+.1,.02,.8,0,.012,-.02,'#1e1712');return mergeGeometries(gs)})();
 const benchM=new T.MeshStandardMaterial({vertexColors:true,map:benchT,roughness:.82,envMapIntensity:.25});
 const stand=(i0,i1,s,off,burg)=>{const cnt=Math.floor((i1-i0)/STEP),zf=off-.8,TAG='st'+STANDS.length,nb=cnt>>1;
   // frame at a track index: a metres along the stand (x of the block), l metres back from the front edge of the first rank
   const frame=j=>{const O=at(j,0),n=NL[idw(j)],ox=n.x*s,oz=n.z*s,xd=v3(oz,0,-ox),o=v3(ox,0,oz);return {yw:yawAt(j),o,xd,W:(a,y,l)=>v3(O.x+xd.x*a+ox*(zf+l),y,O.z+xd.z*a+oz*(zf+l))}};
   const box=(L,F,a,l,y0,y1,dep,len)=>{const p=F.W(a,0,l);L.push([p.x,(y0+y1)/2,p.z,F.yw,dep,y1-y0,len])};
   // on the outside of a bend everything behind the track is longer than on the centre line: real length between two indices, l metres back
   const chord=(j0,j1,l)=>frame(j0).W(0,0,l).distanceTo(frame(j1).W(0,0,l));
   for(let k=0;k<cnt;k++){const i=i0+k*STEP+STEP/2,F=frame(i),j0=i-STEP/2,j1=i+STEP/2;
     for(let r=0;r<4;r++)box(steps,F,0,r*RD+RD/2,-.3,Y0+r*RH,RD,chord(j0,j1,r*RD+RD/2)+.25);
     if(!burg){box(steps,F,0,10.2,-.3,HW-.3,.7,chord(j0,j1,10.2)+.25);const o=at(i,s*off,0);roofs.push([o.x,o.z,F.yw,s]);if(k%2===0){const e=at(i-STEP/2,s*off,0);posts.push([e.x,e.z,yawAt(i-STEP/2),s]);const lp=at(i-STEP/2,s*(off-.3),6.9);GLOWP.push(lp.x,lp.y,lp.z)}}}
   for(let b=0;b<=nb;b++){const F=frame(i0+b*2*STEP),ya=Math.atan2(F.o.x,F.o.z);
     // short stone stairs between the blocks: two extra treads in front of every rank
     for(let r=0;r<3;r++){const y=Y0+r*RH;box(stairs,F,0,(r+1)*RD-.8,y-.05,y+RH/3,1.6,1.5);box(stairs,F,0,(r+1)*RD-.4,y-.05,y+RH*2/3,.8,1.5)}
     if(burg){// the stairs end at a round-topped doorway in the castle wall; behind it a short lit passage
       box(steps,F,0,10.25,-.3,Y3,1.1,2.4);box(steps,F,0,9.95,HW,HW+.9,.6,1.25);
       const p=F.W(0,Y3,10.25);add(archGeo(2.4,HW-Y3,1.7,2.25,3.1,1.1,0),stoneM,S,p.x,p.y,p.z).rotation.y=ya;const q=F.W(0,Y3,9.66);add(archGeo(2.3,3.62,1.7,2.25,3.1,.2,0),stoneW,S,q.x,q.y,q.z,false).rotation.y=ya;
       const n0=pass.p.length/3,V=(a,y,l,c)=>{const w=F.W(a,y,l);pass.p.push(w.x,w.y,w.z);pass.c.push(c[0],c[1],c[2])},D=[.16,.1,.06],M=[.7,.4,.18],B=[1.1,.66,.3],C=[1.5,1.05,.55],y1=Y3+3.1,l0=9.75,l1=13.2;
       for(const a of[-.85,.85]){V(a,Y3,l0,D);V(a,y1,l0,D);V(a,Y3,l1,M);V(a,y1,l1,M)}                     // 0-3 one side, 4-7 the other
       V(-.85,Y3,l1,B);V(.85,Y3,l1,B);V(.85,y1,l1,B);V(-.85,y1,l1,B);V(0,Y3+1.75,l1,C);                   // 8-11 end wall, 12 its bright centre
       for(const t of[[0,2,1],[1,2,3],[4,5,6],[5,7,6],[0,4,2],[4,6,2],[1,3,5],[5,3,7],[8,9,12],[9,10,12],[10,11,12],[11,8,12]])pass.i.push(n0+t[0],n0+t[1],n0+t[2]);
       const gl=F.W(0,Y3+2.1,12.6);GLOWP.push(gl.x,gl.y,gl.z)}
     if(b===nb)break;
     const C=frame(i0+(2*b+1)*STEP),yc=Math.atan2(C.o.x,C.o.z),LB=l=>chord(i0+b*2*STEP,i0+(b+1)*2*STEP,l);
     for(let r=0;r<4;r++){const l=r*RD+RD-.52,p=C.W(0,Y0+r*RH,l);dm.matrix.makeBasis(C.xd.clone().multiplyScalar((LB(l)-1.9)/7.8),v3(0,1,0),C.o);dm.matrix.setPosition(p.x,p.y,p.z);benches.push(dm.matrix.clone())}
     if(burg){// wall panel between two doorways, a pier in front of it, battlements; lanterns and single crown banners on the piers
       const Lp=LB(10.25)-2.3;box(steps,C,0,10.25,-.3,HW,1.1,Lp);box(steps,C,0,10.2,HW-.16,HW+.14,1.5,Lp+.05);box(steps,C,0,9.42,-.3,HW+.4,.58,1.5);box(steps,C,0,9.38,HW+.4,HW+.72,.86,1.84);
       for(const u of[-.39,-.13,.13,.39])box(steps,C,u*Lp,9.95,HW,HW+.9,.6,1.25);
       if(b%2){const p=C.W(0,6.9,9.12);kitLamp(TAG,p.x,p.y,p.z,-C.o.x,-C.o.z,{s:1.3,wall:3.2})}else{const p=C.W(0,6.2,9.06);KIT.bans.push([p.x,p.y,p.z,yc+Math.PI,1])}}
     if(b%2===0&&b+1<nb){// one double block of fans, centred on the stairs between its two blocks (slightly towards the track: the stand is curved)
       const D=frame(i0+(2*b+2)*STEP),p=D.W(0,0,-.18),M=new T.Matrix4().makeBasis(D.xd.clone().multiplyScalar(chord(i0+b*2*STEP,i0+(b+2)*2*STEP,4.8)/19.2),v3(0,1,0),D.o);M.setPosition(p.x,0,p.z);const c=D.W(0,0,4.8);CROWD.pieces.push({M,a:(STANDS.length*2+(b>>1))%3,x:c.x,z:c.z})}}
   STANDS.push({i0,i1})};
 // straight (both sides, under awnings) and the open castle stand on the outside of the long right bend
 stand(N-300,N-12,1,WALL+3.5);stand(0,128,1,WALL+3.5);stand(262,678,1,WALL+3.5,true);stand(N-300,N-12,-1,WALL+3.5);stand(0,128,-1,WALL+3.5);
 const inst=(list,m)=>{const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),m,list.length);list.forEach(([x,y,z,yw,sx,sy,sz],k)=>{dm.position.set(x,y,z);dm.rotation.set(0,yw,0);dm.scale.set(sx,sy,sz);dm.updateMatrix();o.setMatrixAt(k,dm.matrix)});o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;S.add(o);return o};
 inst(steps,stoneM);inst(stairs,stoneW);
 {const o=new T.InstancedMesh(benchG,benchM,benches.length);benches.forEach((m,k)=>o.setMatrixAt(k,m));o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false;S.add(o)}
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pass.p,3));g.setAttribute('color',new T.Float32BufferAttribute(pass.c,3));g.setIndex(pass.i);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.userData.keep=true;S.add(m)}
 const frame=(list,geo,m,sh)=>{const o=new T.InstancedMesh(geo,m,list.length);list.forEach(([x,z,yw,s],k)=>{const c=Math.cos(yw),sn=Math.sin(yw);
     // x along the track (tangent), z outwards
     dm.matrix.makeBasis(v3(sn,0,c),v3(0,1,0),v3(c*s,0,-sn*s));dm.matrix.setPosition(x,0,z);o.setMatrixAt(k,dm.matrix)});o.castShadow=sh;o.receiveShadow=false;o.frustumCulled=false;S.add(o);return o};
 frame(roofs,awG,awM,false);frame(posts,postG,aGoldM,true);frame(posts,lampG,glow('#ffd9a0',2.6),false);
 dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
 CROWD.tick=()=>{const n2=CROWD.near*CROWD.near,m2=CROWD.mid*CROWD.mid;
   for(const c of CROWD.chunks){const d=(cam.position.x-c.x)**2+(cam.position.z-c.z)**2,l=d<n2?0:d<m2?1:2;if(l!==c.l){c.l=l;c.near.visible=l===0;c.mid.visible=l===1;
       const b=CROWD.back[c.a],f=CROWD.far[c.a];b.setMatrixAt(c.k,l===1?c.M:CROWD.ZERO);f.setMatrixAt(c.k,l===2?c.M:CROWD.ZERO);b.instanceMatrix.needsUpdate=f.instanceMatrix.needsUpdate=true}}
   for(let k=0;k<12;k++){const r=racers[k],g=CROWD.grp[k];if(r)g.set(r.x,r.z,r.me?.8:.42);else g.z=0}};
// ---------- end v18 tribuene
 // ad boards along the stands
 const adT=canvasTex(1024,128,(q,w,h)=>{q.fillStyle='#7d1730';q.fillRect(0,0,w,h);for(let x=0;x<w;x+=64){const gr=q.createLinearGradient(x,0,x+64,0);gr.addColorStop(0,'rgba(0,0,0,.3)');gr.addColorStop(.5,'rgba(255,200,180,.12)');gr.addColorStop(1,'rgba(0,0,0,.3)');q.fillStyle=gr;q.fillRect(x,0,64,h)}
   q.fillStyle='#d9b25a';q.fillRect(0,0,w,10);q.fillRect(0,h-12,w,12);for(let k=0;k<4;k++){crownPath(q,k*w/4+w/8,h*.5,26)}});
 ribbon([[WALL+2.2,0],[WALL+2.2,1.4]],26,mat('#fff',{map:adT,emissive:'#ffffff',emissiveMap:adT,emissiveIntensity:.25,roughness:.6}),1,N-300,N+144);
 ribbon([[-WALL-2.2,1.4],[-WALL-2.2,0]],26,mat('#fff',{map:adT,emissive:'#ffffff',emissiveMap:adT,emissiveIntensity:.25,roughness:.6}),1,N-300,N+144);
 ribbon([[WALL+2.2,0],[WALL+2.2,1.4]],26,mat('#fff',{map:adT,emissive:'#ffffff',emissiveMap:adT,emissiveIntensity:.25,roughness:.6}),1,262,678);
 // floodlight masts: cool white lamp heads, a soft light island on the asphalt below each
 const mastM=mat('#d9dde6',{metalness:.5,roughness:.4}),lampM=glow('#eef6ff',3.2);
 for(const [i,s] of[[N-250,1],[N-120,-1],[20,1],[150,-1],[300,1],[420,1],[560,1],[650,-1]]){const p=at(i,s*(WALL+12));const yw=yawAt(i);
  add(new T.CylinderGeometry(.35,.6,26,10),mastM,S,p.x,13,p.z);const hd=new T.Group();hd.position.set(p.x,26.5,p.z);hd.rotation.y=yw+(s>0?-Math.PI/2:Math.PI/2);S.add(hd);
  add(new T.BoxGeometry(5,3,.6),mastM,hd,0,0,0);for(let a=0;a<3;a++)for(let b=0;b<2;b++)add(new T.BoxGeometry(1.4,1.1,.2),lampM,hd,-1.6+a*1.6,.6-b*1.3,.4,false);
  flare('#dfeaff',22,S,p.x,26.6,p.z,.55);lightPools.push([at(i,s*4.5).x,EL[idw(i)]+.06,at(i,s*4.5).z,26,'#cfe0ff'])}
 // start/finish gantry with a banner, visible from the high point
 {const g=new T.Group();g.position.copy(at(0,0));g.rotation.y=yawAt(0);S.add(g);const fm=mat('#1b2a4a',{metalness:.4,roughness:.4});
  [-1,1].forEach(s=>{add(RB(2.2,10.4,2.2,.14,1),stoneM,g,s*(W+KB+1.3),5.0,0);add(RB(2.7,.5,2.7,.1,1),stoneD,g,s*(W+KB+1.3),10.3,0);add(new T.ConeGeometry(1.5,2.4,4).rotateY(Math.PI/4),patM,g,s*(W+KB+1.3),11.7,0);add(new T.SphereGeometry(.3,8,6),aGoldM,g,s*(W+KB+1.3),13.1,0)});add(RB(2*(W+KB)+1.2,2.0,.9,.12,1),aBurgM,g,0,9.3,0);for(const y of[8.24,10.36])add(new T.BoxGeometry(2*(W+KB)+1.2,.14,1.04),aGoldM,g,0,y,0);
  const zT=canvasTex(1024,128,(q,w,h)=>{q.fillStyle='#232b5e';q.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){q.fillStyle=(x/32)%2?'#f3ead8':'#1c1c22';q.fillRect(x,h-22,32,11);q.fillStyle=(x/32)%2?'#1c1c22':'#f3ead8';q.fillRect(x,h-11,32,11)}q.fillStyle='#e2b64e';q.fillRect(0,0,w,7);q.fillRect(0,h-26,w,4);q.font='bold 70px '+FONT;q.textAlign='center';q.fillText('KRONENRING',w/2-250,84);q.fillText('ZIEL',w/2+290,84);crownPath(q,w/2+20,50,34)});
  for(const z of[-.58,.58]){const b=add(new T.PlaneGeometry(2*(W+KB)+.8,1.9),mat('#fff',{map:zT,emissive:'#ffffff',emissiveMap:zT,emissiveIntensity:.3}),g,0,9.3,z*.82,false);if(z<0)b.rotation.y=Math.PI}
  add(crownGeo().scale(5.2,5.2,3.4),aGoldM,g,0,12.1,0);
  const pbM=mat('#fff',{map:banBurgT,side:T.DoubleSide,emissive:'#ffffff',emissiveMap:banBurgT,emissiveIntensity:.14,roughness:.8});for(const s of[-1,1])for(const z of[-.56,.56])add(new T.PlaneGeometry(1.5,3.3),pbM,g,s*(W+KB+.8),5.6,z,false)}}
