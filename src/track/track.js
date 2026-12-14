// ---------- Kronenring: a floodlit stadium in the courtyard of a wide castle ----------
// figure eight: start straight north -> stadium (long right bend) -> castle gate + workshop tunnel -> rising rampart with two levels
// -> bell bridge 14 m above the start straight -> descent along the outer wall -> final ramp -> last left bend
// Kronenring: figure-eight through a castle courtyard; the bell bridge crosses over the start straight
function trackDef(){
  const S=1.2;
  const C=[
   [0,-20,0],[0,20,0],[0,60,0],[0,100,0],                  // start straight (heading north)
   [2.6,119.4,0],[10.0,137.5,0],[22.0,153.0,0],[37.5,165.0,0],[55.6,172.4,0],[75.0,175.0,0],[94.4,172.4,0],[112.5,165.0,0],[128.0,153.0,0],[140.0,137.5,0],[147.4,119.4,0],[150.0,100.0,0], // stadium: long right bend on a true circle (R 90 m), three lines; reference bend for the drift test
   [153,60,0],[159,20,0],[155,-20,0],[145,-58,0],          // castle gate + workshop tunnel
   [126,-94,1.2],[94,-113,3],[62,-104,5],[48,-74,7],[56,-38,9],[63,-4,10.8],[62,30,12.4], // rampart: rising S, two levels
   [46,57,13.6],[14,72,14.2],[-24,74,14.2],[-56,64,13.8],  // bell bridge over the start straight
   [-82,40,12.2],[-96,4,10],[-98,-34,7.2],[-90,-70,4.2],    // descent along the outer wall to the final ramp
   [-70,-104,1.4],[-40,-122,0],[-12,-112,0],[-1,-62,0]];    // last left bend onto the straight
  const pts=C.map(([x,z,y])=>[-x*S,z*S,y]); // mirrored: three.js is right-handed, +x is the driver's left when heading +z
  // closed centripetal Catmull-Rom through x,z and elevation
  const n=pts.length,raw=[];
  const cr=(p0,p1,p2,p3,t)=>{const a=(q,r)=>Math.pow(Math.hypot(q[0]-r[0],q[1]-r[1]),.5)||1e-3;const t0=0,t1=t0+a(p0,p1),t2=t1+a(p1,p2),t3=t2+a(p2,p3);const u=t1+(t2-t1)*t;
    const L=(A,B,ta,tb)=>A.map((v,k)=>(tb-u)/(tb-ta)*v+(u-ta)/(tb-ta)*B[k]);const A1=L(p0,p1,t0,t1),A2=L(p1,p2,t1,t2),A3=L(p2,p3,t2,t3),B1=L(A1,A2,t0,t2),B2=L(A2,A3,t1,t3);return L(B1,B2,t1,t2)};
  for(let i=0;i<n;i++)for(let k=0;k<60;k++)raw.push(cr(pts[(i-1+n)%n],pts[i],pts[(i+1)%n],pts[(i+2)%n],k/60));
  const resample=(arr,step)=>{const out=[];let acc=0;out.push(arr[0]);for(let i=1;i<=arr.length;i++){const a=arr[i-1],b=arr[i%arr.length];let d=Math.hypot(b[0]-a[0],b[1]-a[1]);let f=0;while(acc+d*(1-f)>=step){const need=step-acc;f+=need/d*(1);acc=0;out.push(a.map((v,k)=>v+(b[k]-v)*f));d=Math.hypot(b[0]-a[0],b[1]-a[1])}acc+=d*(1-f)}
    if(Math.hypot(out[out.length-1][0]-out[0][0],out[out.length-1][1]-out[0][1])<step*.5)out.pop();return out};
  let P=resample(raw,.6);
  // Laplacian smoothing (keeps the layout, removes kinks); elevation smoothed harder
  for(let it=0;it<60;it++){const Q=P.map((p,i)=>{let sx=0,sz=0,sy=0;for(let d=-6;d<=6;d++){const q=P[(i+d+P.length)%P.length];sx+=q[0];sz+=q[1];sy+=q[2]}return[p[0]*.5+sx/13*.5,p[1]*.5+sz/13*.5,p[2]*.3+sy/13*.7]});P=Q}
  for(let it=0;it<80;it++){P=P.map((p,i)=>{let sy=0;for(let d=-10;d<=10;d++)sy+=P[(i+d+P.length)%P.length][2];return[p[0],p[1],sy/21]})}
  P=resample(P,.6);
  // index 0 = start line on the straight (heading north at z = -24)
  let bi=0,bd=1e9;P.forEach((p,i)=>{const d=Math.abs(p[0])+Math.abs(p[1]+24)+(i&&P[(i+1)%P.length][1]>p[1]?0:100);if(d<bd){bd=d;bi=i}});
  return P.slice(bi).concat(P.slice(0,bi))}

const PTS=trackDef(), N=PTS.length, W=12, KB=2.2, GRS=5, WALL=W+KB+GRS, P=[], TG=[], NL=[], L=[0], EL=[], WL=[], TUN=[], CURV=[], ELV=[];
for(let i=0;i<N;i++){P.push(v3(PTS[i][0],0,PTS[i][1]));EL.push(Math.max(0,PTS[i][2]))}
for(let i=0;i<N;i++){const a=P[(i-1+N)%N],b=P[(i+1)%N];const t=b.clone().sub(a).normalize();TG.push(t);NL.push(v3(t.z,0,-t.x));if(i)L.push(L[i-1]+P[i].distanceTo(P[i-1]))}
const LEN=L[N-1]+P[N-1].distanceTo(P[0]);
const idw=i=>((i%N)+N)%N;
for(let i=0;i<N;i++){const a=TG[idw(i-6)],b=TG[idw(i+6)];CURV.push((a.x*b.z-a.z*b.x)/7.2)}
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// sections (indices at 0.6 m)
const SEC={tun0:790,tun1:995,gate:770,bridge0:1630,bridge1:1785,bellI:1702,ramps:[],pads:[],critters:[],
  deck:{i0:1322,a:42,b:66,c:73,d:89,e:131,tot:177,h:2.8,kh:.7,pit:3.4,o0:1.4,o1:W+KB+.2}};
const inTun=i=>{i=idw(i);return i>=SEC.tun0&&i<=SEC.tun1};
for(let i=0;i<N;i++){TUN.push(inTun(i));ELV.push(EL[i]>.55);WL.push(TUN[i]?W+KB+.9:ELV[i]?W+KB+.7:WALL)}
// the shoulders narrow towards the castle gate and stay narrow from the tunnel up to the rampart, so nobody drives through the gate piers
{const TW=W+KB+.9,FUN=46;for(let d=1;d<=FUN+20;d++){const i=SEC.tun0-d;WL[i]=d<=20?TW:TW+(WALL-TW)*sm((d-20)/FUN)}for(let i=SEC.tun1+1;i<N&&!ELV[i];i++)WL[i]=TW}
// v15.1: WF = inner face of the wall as it is drawn (ground: the stone balustrade stands just outside WL; rampart, bridges and
// tunnel: the wall is at WL). GRASS = there is grass beside the road (ground only, wide shoulders)
const WF=[],GRASS=[];const okR=j=>!TUN[idw(j)]&&!TUN[idw(j-6)]&&!TUN[idw(j+6)]&&!ELV[idw(j)]&&!ELV[idw(j+4)]&&!ELV[idw(j-4)];   // "open ground": no tunnel / elevated part nearby
for(let i=0;i<N;i++){WF.push(okR(i)?WL[i]+.38:TUN[i]?WL[i]-1.2*sm(Math.min(i-SEC.tun0,SEC.tun1-i)/12):WL[i]);GRASS.push(!TUN[i]&&!ELV[i]&&WL[i]>W+KB+1.5)}
// v20.6 (tests/walls.js): where something drawn stands inside the usual wall line, the wall is where it is: castle gate piers,
// the iron threshold and the first (thicker) tunnel beams, the exit piers, a pier where the rampart starts, the bell bridge parapet
for(const [i0,i1,f] of[[SEC.tun0-43,SEC.tun0-39,W+KB+2.83],[SEC.tun0-28,SEC.tun0-17,W+KB+.77],[SEC.tun0-16,SEC.tun0+12,W+KB-.1],[SEC.tun1+1,SEC.tun1+14,W+KB+.77],[SEC.tun1+54,SEC.tun1+58,W+KB+.6],[SEC.deck.i0-9,SEC.deck.i0-3,W+KB-.25],[SEC.bellI-22,SEC.bellI-16,W+KB+.48]])for(let i=i0;i<=i1;i++)WF[idw(i)]=Math.min(WF[idw(i)],f); // tunnel: the kerb of the raised walkway
const at=(i,o,y=0)=>{i=idw(Math.round(i));const p=P[i],n=NL[i];return v3(p.x+n.x*o,y+EL[i],p.z+n.z*o)}; // o>0 = driver's left
const yawAt=i=>{const t=TG[idw(Math.round(i))];return Math.atan2(t.x,t.z)};
// the bridge passes over the straight here: no retaining wall, an open girder instead
const overStraight=i=>i>=SEC.bridge0&&i<=SEC.bridge1&&Math.abs(P[i].x)<30;
// Phase 0: the middle of the bell bridge has an open edge (low kerb + lantern posts, no parapet): whoever leaves the deck there falls
const openEdge=i=>{i=idw(i);return i>=SEC.bridge0+12&&i<=SEC.bridge1-12};const RESPAWN_T=2.0;
// v24.9: what stands at the open edge is solid (physics/walls_respawn.js edgePush): the gold posts (drawn by world/rampart.js from
// this list), the stone pillars, the ends of the parapet where the open part begins and ends, and the two bell towers (bell_tower.js, 4.2 m square).
// Boxes in track coordinates: point i, side offset o, half length hs / half width hl, height above the deck y0..y1.
// pw = deck edge (parapet inner face), post = post line (a vehicle whose middle passes it between two posts falls),
// face = outer side of the deck (a falling vehicle stays on it until it is clear of it)
const EDGE={pw:W+KB+.7,obs:[]};EDGE.post=EDGE.pw+.2;EDGE.face=EDGE.pw+.7;EDGE.tow=W+KB+3.2;
for(let i=SEC.bridge0+12;i<=SEC.bridge1-12;i+=16)for(const s of[1,-1])EDGE.obs.push({i,o:s*EDGE.post,hs:.3,hl:.3,y0:-1.5,y1:1.8,post:1});
for(let i=0;i<N;i+=12)if(openEdge(i))for(const s of[1,-1])EDGE.obs.push({i,o:s*(EDGE.pw+.35),hs:.42,hl:.42,y0:-1.5,y1:4.9});   // stone pillars with lanterns (rampart.js, every 12th point)
for(const [i,d] of[[SEC.bridge0+11,-1],[SEC.bridge1-11,1]])for(const s of[1,-1])EDGE.obs.push({i,ds:d*5,o:s*(EDGE.pw+.35),hs:5,hl:.35,y0:-9,y1:1.05});
// upper level on the rampart: incline, plateau, kicker, a jumpable gap (moat), plateau, slope back down
const DK=SEC.deck;
function deckH(i,lat){const d=idw(i-DK.i0);if(d>=DK.tot||lat<=DK.o0||lat>=DK.o1)return 0;
  if(d<DK.a)return DK.h*sm(d/DK.a);if(d<DK.b)return DK.h;if(d<DK.c)return DK.h+DK.kh*(d-DK.b)/(DK.c-DK.b);if(d<DK.d)return -DK.pit;if(d<DK.e)return DK.h;return DK.h*(1-sm((d-DK.e)/(DK.tot-DK.e)))}
const inGap=(i,lat)=>{const d=idw(i-DK.i0);return d>=DK.c&&d<DK.d&&lat>DK.o0&&lat<DK.o1};
// ramps: {i0, len, o0..o1, h}; a ramp is a wedge with a clean, lit edge
SEC.ramps.push({i0:2128,len:16,o0:-W+.6,o1:-3.2,h:1.45,name:'Schlussrampe'});
SEC.pads.push({i:110,o:6,w:3.2},{i:1395,o:-6.5,w:3.2},{i:DK.i0+DK.d+20,o:(DK.o0+DK.o1)/2,w:3.2},{i:2104,o:-7.4,w:2.4});
SEC.critters.push({i:850,n:1,type:'guard',lo:-W+1.2,hi:-1.2},{i:948,n:1,type:'guard',lo:1.2,hi:W-1.2});
function rampH(i,lat){i=idw(i);for(const r of SEC.ramps){const d=idw(i-r.i0);if(d<r.len&&lat>r.o0&&lat<r.o1)return r.h*(d+1)/r.len}return deckH(i,lat)}
// bell: pendulum across the bridge; time-driven so every rider sees the same bell
// v18: c is the lateral rest position of the bell (driver's left = +). Up to v17.2 the visible bell hung mirrored to its hit area; now pivot,
// swing, shadow, zone, sound and hit circle all come from the same BELL.lat
const BELL={i:SEC.bellI,c:2.2,len:12.4,piv:15.2,amp:.62,per:5.6,r:2.45,vs:1.22,ang:0,lat:0,h:0,prev:0,pfq:0};
// v24.9 the bell towers with their brackets, the block and bay before the left one, the round gate towers at both ends of the arch
// (measured from the drawn scene: tests/edge_fall.js); cr = round tower radius
for(const s of[1,-1])EDGE.obs.push({i:SEC.bellI,o:s*(EDGE.tow-.3),hs:4.4,hl:2.1,y0:-9,y1:BELL.piv+6});
EDGE.obs.push({i:SEC.bellI-20,ds:.3,o:15.55,hs:1.3,hl:.85,y0:-9,y1:9},{i:SEC.bellI-20,ds:.3,o:17.7,hs:5.4,hl:1.2,y0:-9,y1:9},
  {i:SEC.bridge0+14,o:-19.2,cr:4.3,y0:-30,y1:30},{i:SEC.bridge0+101,o:-18.9,cr:4,y0:-30,y1:30},{i:SEC.bridge0+107,o:20.9,cr:6.1,y0:-30,y1:30});
// a gap shorter than a vehicle between two things at the edge is closed (no wedging between them, nobody fits through anyway)
for(const sg of[1,-1]){const e=EDGE.obs.filter(o=>!o.cr&&Math.sign(o.o)===sg&&Math.abs(o.o)-o.hl<EDGE.post).map(o=>({o,a:L[o.i]+(o.ds||0)-o.hs,b:L[o.i]+(o.ds||0)+o.hs})).sort((x,y)=>x.a-y.a);
  for(let k=1;k<e.length;k++){const g0=e[k-1].b,g1=e[k].a;if(g1>g0&&g1-g0<3.8){const c=(g0+g1)/2,i=e[k-1].o.i;EDGE.obs.push({i,ds:c-L[i],o:sg*EDGE.post,hs:(g1-g0)/2+.05,hl:.3,y0:-1.5,y1:1.8})}}}
// v16 danger zone of the bell: a soft red patch on the road that follows the bell and glows strongest at the bottom of its swing
function bellZone(){const m=new T.Mesh(new T.CircleGeometry(BELL.r*1.25,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:softT,color:'#ff3b30',transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false}));m.renderOrder=3;S.add(m);BELL.zone=m
  // v18: a dark, soft shadow straight under the bell. Its dark core is exactly the hit circle of step() (BELL.r + .55 m), so what the
  // eye reads as "under the bell" is what counts; it gets lighter while the bell rises towards the turning points
  const R=(BELL.r+.55)/.8,st=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.62,'rgba(0,0,0,.95)');gr.addColorStop(.8,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  const sh=new T.Mesh(new T.CircleGeometry(R,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:st,color:'#1a1420',transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));sh.renderOrder=2;S.add(sh);BELL.shad=sh}
function bellTick(t){BELL.prev=BELL.ang;BELL.ang=BELL.amp*Math.sin(t*2*Math.PI/BELL.per);BELL.lat=BELL.c+BELL.len*Math.sin(BELL.ang);BELL.h=BELL.piv-BELL.len*Math.cos(BELL.ang);return BELL}

// generic ribbon along the track: profile [[offset,height,abs?],...]; heights follow the track's elevation unless abs
function ribbon(prof,vs,m,step=1,from=0,to=N,flt=null,sh=false){const pos=[],uv=[],idx=[],Rn=prof.length;let rows=0;
  for(let i=from;i<=to;i+=step){const k=idw(i),p=P[k],n=NL[k],u=(i>=N?LEN+L[k]:L[k])/vs;
    const ev=prof.map(([o,y,abs])=>[typeof o==='function'?o(k):o,typeof y==='function'?y(k):y,abs]);let tot=0;for(let j=1;j<Rn;j++)tot+=Math.hypot(ev[j][0]-ev[j-1][0],ev[j][1]-ev[j-1][1]);let acc=0;
    ev.forEach(([oo,yy,abs],j)=>{pos.push(p.x+n.x*oo,abs?yy:yy+EL[k],p.z+n.z*oo);if(j)acc+=Math.hypot(oo-ev[j-1][0],yy-ev[j-1][1]);uv.push(u,acc/(tot||1))});rows++}
  for(let r=0;r<rows-1;r++){if(flt&&!flt(idw(from+r*step)))continue;for(let j=0;j<Rn-1;j++){const a=r*Rn+j,b=a+Rn;idx.push(a,b,a+1,a+1,b,b+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  m.side=T.DoubleSide;const me=new T.Mesh(g,m);me.receiveShadow=true;me.castShadow=sh;S.add(me);return me}
