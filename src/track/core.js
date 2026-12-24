// ---------- track geometry shared by every track: the arrays every other package reads ----------
// PTS comes from src/tracks/<id>/points.js. W = half road width, KB = kerb, GRS = shoulder, WALL = usual wall distance.
// Per point: P position, TG direction, NL side vector (+ = driver's left), L distance from the start line, EL height, CURV curvature.
// WL (half width of the usable ground), WF (visible wall face), TUN (tunnel), ELV (raised part) are filled in by tracks/<id>/layout.js.
const N=PTS.length, W=12, KB=2.2, GRS=5, WALL=W+KB+GRS, P=[], TG=[], NL=[], L=[0], EL=[], WL=[], TUN=[], CURV=[], ELV=[];
for(let i=0;i<N;i++){P.push(v3(PTS[i][0],0,PTS[i][1]));EL.push(Math.max(0,PTS[i][2]))}
for(let i=0;i<N;i++){const a=P[(i-1+N)%N],b=P[(i+1)%N];const t=b.clone().sub(a).normalize();TG.push(t);NL.push(v3(t.z,0,-t.x));if(i)L.push(L[i-1]+P[i].distanceTo(P[i-1]))}
const LEN=L[N-1]+P[N-1].distanceTo(P[0]);
const idw=i=>((i%N)+N)%N;
for(let i=0;i<N;i++){const a=TG[idw(i-6)],b=TG[idw(i+6)];CURV.push((a.x*b.z-a.z*b.x)/7.2)}
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const at=(i,o,y=0)=>{i=idw(Math.round(i));const p=P[i],n=NL[i];return v3(p.x+n.x*o,y+EL[i],p.z+n.z*o)}; // o>0 = driver's left
const yawAt=i=>{const t=TG[idw(Math.round(i))];return Math.atan2(t.x,t.z)};
// generic ribbon along the track: profile [[offset,height,abs?],...]; heights follow the track's elevation unless abs
function ribbon(prof,vs,m,step=1,from=0,to=N,flt=null,sh=false){const pos=[],uv=[],idx=[],Rn=prof.length;let rows=0;
  for(let i=from;i<=to;i+=step){const k=idw(i),p=P[k],n=NL[k],u=(i>=N?LEN+L[k]:L[k])/vs;
    const ev=prof.map(([o,y,abs])=>[typeof o==='function'?o(k):o,typeof y==='function'?y(k):y,abs]);let tot=0;for(let j=1;j<Rn;j++)tot+=Math.hypot(ev[j][0]-ev[j-1][0],ev[j][1]-ev[j-1][1]);let acc=0;
    ev.forEach(([oo,yy,abs],j)=>{pos.push(p.x+n.x*oo,abs?yy:yy+EL[k],p.z+n.z*oo);if(j)acc+=Math.hypot(oo-ev[j-1][0],yy-ev[j-1][1]);uv.push(u,acc/(tot||1))});rows++}
  for(let r=0;r<rows-1;r++){if(flt&&!flt(idw(from+r*step)))continue;for(let j=0;j<Rn-1;j++){const a=r*Rn+j,b=a+Rn;idx.push(a,b,a+1,a+1,b,b+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  m.side=T.DoubleSide;const me=new T.Mesh(g,m);me.receiveShadow=true;me.castShadow=sh;S.add(me);return me}
