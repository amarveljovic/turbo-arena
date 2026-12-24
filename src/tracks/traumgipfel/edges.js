// ---------- Traumgipfel: everything that runs along the road: glowing edge lines, kerbs, shoulders, walls, railings, decks, tunnels ----------
// Each piece is a cross-section pulled along the track (world/forge_build.js). The inner face of every wall stands exactly at WL,
// where the physics stops the vehicle.
const FM=forgeMat({far:true,rim:.16});
function edgesBuild(){const b=forgeBuilder(150),wall=i=>WL[idw(i)],alt=(a,c,n=8)=>i=>Math.floor(i/n)%2?a:c,at1=(s,o)=>i=>WL[idw(i)]*0+o;
  const snowy=i=>snowAt(P[idw(i)].x,P[idw(i)].z,EL[idw(i)])>.5,line=i=>{const p=placeAt(i).id;return p==='hoehle'||p==='eis'||p==='grat'||p==='schloss'||p==='warte'?'kristall':'laterne'},soil=i=>snowy(i)?'schnee':placeAt(i).look==='pflaster'?'steinhell':'moos';
  const runs=(from,to,f)=>{for(const s of[1,-1])f(s,from,to)};
  for(const pl of PLACES)runs(pl.from,pl.to+1,(s,from,to)=>{const skip=inGap,put=(parts,l=wall,o={})=>b.along({from,to,s,line:l,parts,skip,...o}),deck=isDeck(from),tun=pl.edge==='tunnel';
    // edge line and kerb stones
    put([[-.62,.035,-.24,.035,line]],()=>W);
    put([[0,.02,.1,.12,alt('violett','creme'),.8],[.1,.12,KB-.25,.12,alt('violett','creme')],[KB-.25,.12,KB,.02,alt('violett','creme'),1,.7]],()=>W);
    // ground between kerb and wall
    if(!deck)put([[0,.02,1,.06,soil,.75,1]],()=>W+KB),b.along({from,to,s,line:()=>0,skip,parts:[]});
    if(!deck)for(const q of[.5,1])b.along({from,to,s,skip,line:i=>{const a=W+KB+1,c=WL[idw(i)];return a+(c-a)*(q-.5)},parts:[[0,.06,0,.06,null]]});
    if(!deck)strip(b,from,to,s,i=>W+KB+1,i=>Math.max(W+KB+1.01,WL[idw(i)]),.06,soil,skip);
    if(pl.edge==='mauer'||pl.edge==='schnee')put([[0,0,.06,1.0,snowy(from)?'fels':'stein',.55,1],[.06,1.0,.06,1.16,line],[-.08,1.16,.02,1.34,'steinhell',.9],[.02,1.34,.78,1.34,i=>snowy(i)?'schnee':'steinhell'],[.78,1.34,.86,1.1,'steinhell',.9,.7],[.86,1.1,1.0,-.4,'stein',.8,.5]]);
    else if(pl.edge==='zaun')put([[0,0,.12,.5,'fels',.5,1],[.12,.5,.7,.62,'moos'],[.7,.62,1.1,-.4,'fels',.9,.5],[.3,.78,.3,1.02,'holzdunkel'],[.3,1.02,.5,1.02,'holz'],[.5,1.02,.5,.78,'holzdunkel'],[.3,1.3,.3,1.5,'holzdunkel'],[.3,1.5,.5,1.5,'holzhell'],[.5,1.5,.5,1.3,'holzdunkel']]);
    else if(pl.edge==='bande')put([[0,0,-.1,.35,alt('pink','violett',12),.6,.9],[-.1,.35,.1,.9,alt('pink','violett',12),.9,1],[.1,.9,.5,1.12,alt('pink','violett',12)],[.5,1.12,.95,.9,alt('pink','violett',12)],[.95,.9,1.1,0,alt('pink','violett',12),.9,.5],[-.06,.5,-.02,.62,'sternlicht']]);
    else if(deck){// deck with a thick edge; the railing leaves the open part of the sky bridge free
      const open=i=>openEdge(i),rail=(parts,o)=>b.along({from,to,s,line:wall,parts,skip:i=>open(i),...o});
      strip(b,from,to,s,()=>W+KB,wall,.02,'holzhell',skip);put([[0,.02,0,.3,'holz',.8],[0,.3,.5,.3,'holzhell'],[.5,.3,.62,-.9,'holzdunkel',1,.7],[.62,-.9,-1.2,-1.5,'holzdunkel',.6,.4],[.1,.3,.34,.36,line]]);
      strip(b,from,to,s,()=>0,()=>DECK-1.2,-1.5,'holzdunkel',skip,true);
      rail([[.05,.62,.05,.78,'messing'],[.05,.78,.4,.78,'messing'],[.4,.78,.4,.62,'messing'],[-.02,1.12,-.02,1.32,'gold'],[-.02,1.32,.46,1.32,'gold'],[.46,1.32,.46,1.12,'gold']]);
      for(let i=Math.ceil(from/8)*8;i<to;i+=8)if(!open(i)){const p=at(i,s*(wall(i)+.22),rampFloor(i,s*wall(i)));b.box(p.x,p.y+.3,p.z,[.24,1.1,.24],yawAt(i),'messing')}}
    // apron: ties the wall to the land outside
    if(!deck&&!tun)b.along({from,to,s,line:wall,skip,parts:[[.9,-.1,3.4,-1.1,i=>snowy(i)?'schnee':'fels',.7,.8],[3.4,-1.1,9.5,-4.6,i=>snowy(i)?'schnee':'moos',.8,.6]]})});
  // banked bends: the raised side stands on a stone foundation
  for(const k of BANKS)if(!isDeck(k.from))b.along({from:k.from-40,to:k.to+40,s:Math.sign(k.s),line:wall,parts:[[1,1,1.5,-6.5,i=>snowy(i)?'fels':'stein',.8,.45]]});
  tunnelBuild(b,PLACE.hoehle,{rib:'kristallviolett',wall:['felsdunkel','fels','felsdunkel','nacht'],crystal:true});
  tunnelBuild(b,PLACE.warte,{rib:'messing',wall:['nacht','tiefblau','nacht','tiefblau'],crystal:false});
  starLine(b);canyonWalls(b);rampsBuild(b);
  for(const pd of SEC.pads){const h=TRACK.floor(pd.i,pd.o);for(const sd of[-1,1]){const p=at(pd.i,pd.o+sd*(pd.w/2+.12),h);b.box(p.x,p.y,p.z,[.18,.1,6.3],yawAt(pd.i),'glut')}addLamp(...at(pd.i,pd.o,h+1).toArray(),'#ff9a3a',6,.5)}
  b.done(FM)}
// the middle line of this world: small stars laid into the road
function starLine(b){const flat=(i,o,pts)=>{const t=TG[idw(i)],n=NL[idw(i)],c=pts.map(([a,e])=>{const v=at(i,o+e,rampFloor(i,o+e)+.035);return [v.x+t.x*a,v.y,v.z+t.z*a]});b.quad(c[0],c[1],c[2],c[3],'sternlicht',1,[0,1,0])};
  const blocked=i=>inGap(i)||SEC.ramps.some(r=>{const d=idw(i-r.i0);return (d<r.len+3||d>N-4)&&r.o0<1&&r.o1>-1})||SEC.pads.some(p=>Math.abs(p.o)<3&&Math.abs(p.i-i)<8);
  for(let i=8;i<N;i+=16)if(!blocked(i)){const l=1.15,w=.17,s=.42;flat(i,0,[[-l,0],[0,w],[l,0],[0,-w]]);flat(i,0,[[-w,0],[0,s],[w,0],[0,-s]])}}
// flat strip between two side offsets, level with the road's bank (down = seen from below)
function strip(b,from,to,s,o0,o1,y,m,skip,down=false){const step=down?8:4;for(let i=from;i<to;i+=step){const j=Math.min(to,i+step);if(skip&&(skip(i)||skip(j)))continue;const A=(k,o)=>{const e=s*o,v=at(k,e,y+rampFloor(k,e));return [v.x,v.y,v.z]},a=A(i,o0(i)),c=A(j,o0(j)),d=A(j,o1(j)),e=A(i,o1(i)),mm=typeof m==='function'?m(i):m;if((s>0)!==down)b.quad(a,c,d,e,mm);else b.quad(c,a,e,d,mm)}}
// a vault over the road: faceted inner skin, ribs with a glowing edge every 12 points, a portal at both ends
const VAULT=[[0,0],[.9,3.2],[.2,6.4],[-3.2,9.6],[-8.4,11.6],[-15.1,12.2]];
function tunnelBuild(b,pl,{rib,wall,crystal}){const from=pl.from,to=pl.to+1,H=crystal?1:.94;
  for(const s of[1,-1]){const L=i=>WL[idw(i)],bump=(i,k)=>crystal?(smoothNoise(i*.23+k*9,k*3.7+s)-.5)*1.5*(k>0&&k<5?1:.3):0;
    for(let i=from;i<to;i+=4){const j=Math.min(to,i+4);for(let k=0;k<5;k++){const A=(q,n)=>{const v=at(q,s*(L(q)+VAULT[n][0]+Math.max(0,bump(q,n))*(n<3?1:0)),VAULT[n][1]*H+(n>=3?Math.abs(bump(q,n)):0));return [v.x,v.y,v.z]};
        const m=wall[(k+Math.floor(i/4)*(crystal?1:0))%4],a=A(i,k),c=A(j,k),d=A(j,k+1),e=A(i,k+1),sh=.75+.25*smoothNoise(i*.7,k*2.3);if(s>0)b.quad(a,c,d,e,m,sh);else b.quad(c,a,e,d,m,sh)}}
    for(let i=from;i<=to;i+=12)for(let k=0;k<5;k++){const y=yawAt(i),e=q=>{const v=at(i,s*(L(i)+VAULT[q][0]-.25),VAULT[q][1]*H);return v},p=e(k),q=e(k+1),d=q.clone().sub(p),t=TG[idw(i)],w=i===from||i===to-(to-from)%12?1.1:.42,n=d.clone().cross(v3(t.x,0,t.z)).normalize().multiplyScalar(s*.5),V=(a,f,g)=>[a.x+t.x*f+n.x*g,a.y+n.y*g,a.z+t.z*f+n.z*g];
        const f1=[V(p,-w,1),V(p,w,1),V(q,w,1),V(q,-w,1)];if(s>0)b.quad(...f1,rib);else b.quad(f1[1],f1[0],f1[3],f1[2],rib);
        for(const z of[-1,1]){const g=[V(p,z*w,0),V(p,z*w,1),V(q,z*w,1),V(q,z*w,0)];if((s>0)===(z>0))b.quad(...g,'eisen');else b.quad(g[1],g[0],g[3],g[2],'eisen')}}
    // outer skin above the ground, so the vault is no paper wall from outside
    b.along({from,to,step:8,s,line:L,parts:[[2.2,-3,2.6,7,'felsdunkel',.6,1],[2.6,7,-3,12.4,'fels'],[-3,12.4,-L(from),14,'felshell']]})}
  if(crystal)for(let i=from+6;i<to;i+=18)for(const s of[1,-1])addLamp(...at(i,s*(WL[i]-1.2),4).toArray(),i/18&1?'#7feaff':'#c08cff',14,1.15,0);
  else starVault(b,from,to,H);
  for(const i of[from,to]){const d=i===from?-1:1;for(const s of[1,-1]){const A=(o,y)=>{const v=at(i,s*o,y);return [v.x+TG[idw(i)].x*d*.3,v.y,v.z+TG[idw(i)].z*d*.3]},w=WL[idw(i)];
      for(let k=0;k<5;k++){const f=[A(w+VAULT[k][0],VAULT[k][1]*H),A(w+6-k*.6,VAULT[k][1]*H*1.2),A(w+6-(k+1)*.6+VAULT[k+1][0]*.86,VAULT[k+1][1]*H*1.28),A(w+VAULT[k+1][0],VAULT[k+1][1]*H)];if((s>0)===(d<0))b.quad(f[1],f[0],f[3],f[2],crystal?'fels':'stein',.9);else b.quad(...f,crystal?'fels':'stein',.9)}}}}
// the observatory tunnel is a planetarium: stars on the vault, joined to constellations by thin lines
function starVault(b,from,to,H){for(const s of[1,-1]){let last=null;for(let i=from+3;i<to-2;i+=2){const r=smoothNoise(i*1.7,s*5.3),k=1+Math.floor(smoothNoise(i*.9+4,s*2.1)*3.99),f=.15+.7*smoothNoise(i*2.3,s*9.1);if(r<.4)continue;
      const A=q=>at(i,s*(WL[i]+VAULT[q][0]-.22),VAULT[q][1]*H-.1),p=A(k).lerp(A(k+1),f),u=A(k+1).sub(A(k)).normalize(),t=TG[idw(i)],z=.16+.75*r*r,P2=(a,e)=>[p.x+t.x*a+u.x*e,p.y+u.y*e,p.z+t.z*a+u.z*e],both=(w,x,y,q,m)=>{b.quad(w,x,y,q,m);b.quad(q,y,x,w,m)},m=i%5?'sternlicht':'kristall';
      both(P2(-z,0),P2(0,-z*.2),P2(z,0),P2(0,z*.2),m);both(P2(0,-z),P2(z*.2,0),P2(0,z),P2(-z*.2,0),m);
      if(last&&last.p.distanceTo(p)<9&&r>.5){const d=p.clone().sub(last.p).normalize(),w=.035;both([last.p.x-u.x*w,last.p.y-u.y*w,last.p.z-u.z*w],[p.x-u.x*w,p.y-u.y*w,p.z-u.z*w],[p.x+u.x*w,p.y+u.y*w,p.z+u.z*w],[last.p.x+u.x*w,last.p.y+u.y*w,last.p.z+u.z*w],'flieder')}last={p}}}}
// where the road breaks off at the canyon: rock face with crystal veins on both sides
function canyonWalls(b){for(const [i,d] of[[CANYON.from,1],[CANYON.to,-1]]){const t=TG[i],n=24,A=(k,y,r)=>{const o=(k/n*2-1)*24,v=at(i,o,y),q=d*(r+(smoothNoise(k*.9,y*.3+i)-.3)*2.4*(y<-.5?1:0));return [v.x+t.x*q,v.y,v.z+t.z*q]};
    const Y=[0,-1.2,-5,-11,-19,-30],R=[0,.5,-.4,-1.8,-3.6,-7];for(let k=0;k<n;k++)for(let q=0;q<5;q++){const a=A(k,Y[q],R[q]),c=A(k+1,Y[q],R[q]),e=A(k+1,Y[q+1],R[q+1]),f=A(k,Y[q+1],R[q+1]),m=q===0?'steinhell':(k+q)%3?'fels':'felsdunkel',sh=[1,1,.8-q*.08,.8-q*.08];if(d>0)b.quad(a,f,e,c,m,[sh[0],sh[2],sh[2],sh[0]]);else b.quad(c,e,f,a,m,[sh[0],sh[2],sh[2],sh[0]])}
    for(const s of[1,-1])addLamp(...at(i,s*9,-6).toArray(),'#7feaff',16,1,0)}}
