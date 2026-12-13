// ---------- v20.6 living face: ONE decal patch on the front of a split rider's head (SKINS[name].face = config, see AyVe) ----------
// The patch is a small grid projected onto the head surface once at load; its texture is ONE atlas (all expressions, drawn once with canvasTex,
// opaque skin + eyes/brows/mouth, so the painted Meshy face below it is covered, not doubled). Per frame only 5 uniform numbers change:
// cell A, cell B and the fade k between them (cheap cross-fade). Events are read from existing racer fields (no hooks in other files):
// r.react (flinch = hit, cheer = hit someone), r.boost, r.place (overtake), r.item (pick-up), r.fin; priority finish > hit > turbo > joy/grin > blink.
// lookA/lookB = pupils to the left/right of the patch; the head turns to +hd = right of the patch
const FX_NAMES=['neutral','blink','lookA','lookB','joy','grin','squint','angry','cheer','frown'],FX_PRI={angry:4,squint:3,joy:2,grin:2,cheer:5,frown:5};
// per expression: o eye open, h happy arch eyes, g gaze, bt brow tilt (inner end down), bh brow raise, m smile (-frown), mo mouth open, mw mouth width
const FX_P={neutral:{o:1,m:.5,mw:.8},blink:{o:0,m:.5,mw:.8},lookA:{o:1,g:-1,m:.5,mw:.8},lookB:{o:1,g:1,m:.5,mw:.8},joy:{o:1,h:.5,bh:.25,m:1.2,mo:.5,mw:1.05},grin:{o:.8,bh:.1,m:1.6,mw:1.25},
  squint:{o:.3,bt:.35,m:-.1,mw:.7,mo:.1},angry:{o:.65,bt:1.2,bh:-.1,m:-.9,mw:.85},cheer:{o:0,h:1,bh:.4,m:1.4,mo:1,mw:1.2},frown:{o:.75,bt:.5,bh:.2,m:-1.1,mw:.8}};
function faceDraw(c,W,H,F,p,col,row){c.save();c.translate(col*W,row*H);c.beginPath();c.rect(0,0,W,H);c.clip();c.fillStyle=F.skin;c.fillRect(0,0,W,H);
  const S=W,X=x=>x*S,Y=y=>y*S,blob=(x,y,rx,ry,col)=>{const g=c.createRadialGradient(X(x),Y(y),0,X(x),Y(y),X(rx));g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.translate(0,Y(y));c.scale(1,ry/rx);c.translate(0,-Y(y));c.fillStyle=g;c.fillRect(0,0,W,H*3);c.restore()},line=(w,s)=>{c.lineWidth=w*S;c.strokeStyle=s;c.lineCap=c.lineJoin='round'};
  blob(.5,F.ny,.07,.05,'rgba(150,70,35,.3)');for(const sd of[-1,1])blob(.5+sd*F.ex*1.05,F.ny+.02,.1,.07,'rgba(235,100,85,.22)');   // nose tip shade, cheeks
  for(const sd of[-1,1]){const ex=.5+sd*F.ex,ey=F.ey,ew=F.ew,eh=F.eh*Math.max(.04,p.o||0);
    // brow: from the inner end (near the nose) to the outer end; tilt lowers the inner end, bh lifts the whole brow
    const by=F.by-(p.bh||0)*.09,bt=(p.bt||0)*.06,x0=ex-sd*(ew*.9),x1=ex+sd*(ew*1.05);line(F.bw,F.hair);c.beginPath();c.moveTo(X(x0),Y(by+bt));c.quadraticCurveTo(X((x0+x1)/2),Y(by-.03),X(x1),Y(by-bt*.5+.012));c.stroke();
    if(p.h){line(.022,F.line);c.beginPath();c.arc(X(ex),Y(ey+.02),ew*.8*S,Math.PI*1.12,Math.PI*1.88);c.stroke();continue}   // happy arch eye ^
    if((p.o||0)<.08){line(.02,F.line);c.beginPath();c.moveTo(X(ex-ew),Y(ey));c.quadraticCurveTo(X(ex),Y(ey+.03),X(ex+ew),Y(ey));c.stroke();continue}   // closed lid
    c.save();c.beginPath();c.ellipse(X(ex),Y(ey),X(ew),Y(eh),0,0,7);c.clip();c.fillStyle='#f4f1ea';c.fillRect(0,0,W,H);
    const ix=ex+(p.g||0)*ew*.38,ir=Math.min(F.ir,eh*1.05),g=c.createRadialGradient(X(ix),Y(ey+ir*.2),0,X(ix),Y(ey),Y(ir));g.addColorStop(0,F.iris2);g.addColorStop(1,F.iris);c.fillStyle=g;c.beginPath();c.arc(X(ix),Y(ey),Y(ir),0,7);c.fill();
    c.fillStyle='#10161a';c.beginPath();c.arc(X(ix),Y(ey),Y(ir*.5),0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(X(ix-ir*.3),Y(ey-ir*.35),Y(ir*.22),0,7);c.fill();c.restore();
    line(.016,F.line);c.beginPath();c.ellipse(X(ex),Y(ey),X(ew),Y(eh),0,Math.PI*1.02,Math.PI*1.98);c.stroke();line(.011,F.line);c.beginPath();c.ellipse(X(ex),Y(ey),X(ew),Y(eh),0,.1,Math.PI-.1);c.globalAlpha=.4;c.stroke();c.globalAlpha=1}
  // mouth: curve m (+smile / -frown), mo = how far it opens (dark inside, teeth, tongue)
  const mx=.5,my=F.my,mw=F.mw*(p.mw||1),cv=(p.m||0)*.06,mo=(p.mo||0)*.07;line(.014,F.line);c.fillStyle='#6a1f2a';c.beginPath();c.moveTo(X(mx-mw),Y(my-cv*.4));c.quadraticCurveTo(X(mx),Y(my+cv*1.2),X(mx+mw),Y(my-cv*.4));
  if(mo>0){c.quadraticCurveTo(X(mx),Y(my+cv*1.2+mo*2.2),X(mx-mw),Y(my-cv*.4));c.fill();c.save();c.clip();c.fillStyle='#fff';c.fillRect(X(mx-mw),Y(my-cv*.4),X(mw*2),Y(mo*.55));c.fillStyle='#d2526a';c.beginPath();c.ellipse(X(mx),Y(my+cv*1.2+mo*2),X(mw*.45),Y(mo*.9),0,0,7);c.fill();c.restore();c.beginPath();c.moveTo(X(mx-mw),Y(my-cv*.4));c.quadraticCurveTo(X(mx),Y(my+cv*1.2),X(mx+mw),Y(my-cv*.4));c.quadraticCurveTo(X(mx),Y(my+cv*1.2+mo*2.2),X(mx-mw),Y(my-cv*.4))}
  c.stroke();c.restore()}
// F = SKINS[..].face: w = half width and y = [bottom,top] of the patch in the head's local space (it looks along +z); the rest are eyes, brows, mouth
// in units of the patch WIDTH (x from the middle, y from the top) and colours
function faceRig(d,F){const v=d.dv,hd=v.hd,[y0,y1]=F.y,w=F.w,nx=16,ny=12,CW=384,CH=Math.round(CW*(y1-y0)/(2*w)),COLS=5,ROWS=2;
  const tx=canvasTex(CW*COLS,CH*ROWS,c=>FX_NAMES.forEach((n,i)=>faceDraw(c,CW,CH,F,FX_P[n],i%COLS,Math.floor(i/COLS))));tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;
  // grid on a smooth envelope of the (shard-like) Meshy head: highest z of the head vertices around each grid point, blurred once, plus a small margin
  const P=hd.geometry.attributes.position,E=[],B=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=w*(2*i/nx-1),y=y1-(y1-y0)*j/ny;let m=-9;
    for(let k=0;k<P.count;k++){const dx=P.getX(k)-x,dy=P.getY(k)-y;if(dx*dx+dy*dy<F.rad*F.rad&&P.getZ(k)>m)m=P.getZ(k)}E.push(m)}
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let s=0,c=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>nx||b>ny||E[b*(nx+1)+a]<-8)continue;s+=E[b*(nx+1)+a];c++}B.push(c?s/c:-.1)}
  const pos=[],uv=[],idx=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){pos.push(w*(2*i/nx-1),y1-(y1-y0)*j/ny,B[j*(nx+1)+i]+F.pad);uv.push(i/nx,1-j/ny);if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,a+1,b,b+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const u={uFc:{value:new T.Vector4()},uFk:{value:1}},M=new T.MeshStandardMaterial({map:tx,roughness:.62,metalness:0,envMapIntensity:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  M.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u,{uFade:d.u.uFade});sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uFc;uniform float uFk,uFade;\n')
    .replace('#include <map_fragment>',`if(uFade<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uFade)discard;
    diffuseColor*=mix(texture2D(map,(vMapUv+uFc.xy)*vec2(${1/COLS},${1/ROWS})),texture2D(map,(vMapUv+uFc.zw)*vec2(${1/COLS},${1/ROWS})),uFk);
    diffuseColor.a*=1.-smoothstep(.7,.95,length((vMapUv-.5)*2.));`)};
  u.uFc.value.set(0,ROWS-1,0,ROWS-1);M.customProgramCacheKey=()=>'face1';const mesh=new T.Mesh(g,M);mesh.frustumCulled=false;mesh.renderOrder=2;hd.add(mesh);
  v.fc={F,u,cell:n=>{const i=FX_NAMES.indexOf(n);return[i%COLS,ROWS-1-Math.floor(i/COLS)]},ex:'neutral',prv:'neutral',cur:'neutral',k:1,sp:10,hold:0,pri:0,bl:2+Math.random()*3,rc:null,gz:0,pl:0,it:null,fin:false}}
function faceSet(f,e,hold,pri,sp=10){if(f.hold>0&&pri<f.pri)return;f.pri=pri;f.hold=hold;if(e!==f.ex){f.ex=e;f.sp=sp}}
// per frame (after drvAnim): events -> expression, cross-fade, head shake / cheer bounce at the finish
function faceAnim(d,r,dt,t){const v=d.dv,f=v.fc,go=RACE.go;f.hold-=dt;
  if(r.react&&r.react!==f.rc){f.rc=r.react;faceSet(f,r.react.k==='flinch'?'angry':'joy',r.react.k==='flinch'?1.3:1,r.react.k==='flinch'?4:2)}
  if(r.boost>0)faceSet(f,'squint',.15,3,14);
  if(r.item&&!f.it&&go)faceSet(f,'joy',.7,2);f.it=r.item;
  if(go&&!r.fin&&f.pl&&r.place<f.pl)faceSet(f,'grin',1.1,2);f.pl=go?r.place:0;
  if(r.fin&&!f.fin)faceSet(f,r.place===1?'cheer':r.place<4?'grin':'frown',4.5,5,7);f.fin=r.fin;
  if(f.hold<=0){f.pri=0;f.bl-=dt;if(f.bl<0){f.bl=2.2+Math.random()*3.8;faceSet(f,'blink',.1,1,16)}else{const a=Math.abs(d.hd);f.gz=a>.5?Math.sign(d.hd):a<.25?0:f.gz;const g=f.gz>0?'lookB':f.gz<0?'lookA':'neutral';if(g!==f.ex)faceSet(f,g,0,0,6)}}
  if(f.mm){}else{
  if(f.ex!==f.cur){f.prv=f.k<.5?f.prv:f.cur;f.cur=f.ex;f.k=0}
  if(f.k<1){f.k=Math.min(1,f.k+dt*f.sp);const a=f.cell(f.prv),b=f.cell(f.cur);f.u.uFc.value.set(a[0],a[1],b[0],b[1]);f.u.uFk.value=f.k}}
  // finish: winner bounces and tilts back, the frustrated rider shakes his head
  if(r.fin&&f.hold>0){const q=Math.min(1,f.hold*3);if(f.ex==='cheer'){v.dr.position.y+=Math.abs(Math.sin(t*9))*.05*q;v.hd.rotation.x=-.18*q;v.dr.rotation.z+=Math.sin(t*9)*.05*q}else if(f.ex==='frown')v.hd.rotation.y+=Math.sin(t*8)*.35*q}}
