// ---------- Traumgipfel: buildings, lanterns, woods: everything that stands still (kinds and helpers: props.js) ----------
// ---------- landmarks ----------
{const c=at(0,0);PROPS.put('startbogen',c.x,c.y-.1,c.z,yawAt(0),1.1);
 // floodlights: festival, castle, ice field, village, last bend
 for(const [i,s] of[[5226,1],[5226,-1],[5320,1],[5320,-1],[24,1],[24,-1],[118,1],[118,-1],[212,1],[212,-1],[2420,-1],[2560,-1],[2690,-1],[4486,-1],[4560,1],[4640,-1],[4990,-1],[5090,-1],[5170,-1]]){const p=beside('flutlicht',i,s,within(i,PLACE.fest)||within(i,PLACE.fest2)?17:9,{room:4});if(p){PROPS.put('lichtkegel',p.x,p.y,p.z,faceRoad(i,s));pool(i,s*7);pool(i+12,s*2);pool(i-12,s*2)}}
 // arches of lights where a new place begins
 for(const i of[452,1246,2078,2392,4738,4990,5204]){const p=at(i,0,-.9);PROPS.put('lichterbogen',p.x,p.y,p.z,yawAt(i),(WL[i]+2.4)/18.4)}
 // castle on its rock inside the long bend, observatory on the hill over the tunnel
 {const x=-68,z=572,y=LAND.h(x,z);PROPS.put('schloss',x,y+7,z,Math.atan2(-60,60),1.18);take(x,z,40)}
 {const p=at(2846,3);PROPS.put('sternwarte',p.x,EL[2846]+15.4,p.z,yawAt(2846)+2.2,1.05);take(p.x,p.z,13)}
 // dream tree in the middle of the spiral
 {const x=-262,z=46;PROPS.put('traumbaum',x,LAND.h(x,z)+4,z,.6,1);take(x,z,25)}
 for(const h of SEC.hazards)if(h.kind==='pendulum'){const p=at(h.i,0,-.2);PROPS.put('galgen',p.x,p.y,p.z,yawAt(h.i),1)}
 // windmills by the lake and behind the village
 for(const [x,z,a] of[[52,214,-.9],[96,-186,.8],[-118,-262,2.6]]){PROPS.put('muehle',x,LAND.h(x,z)-.5,z,a,1.5);take(x,z,8);(PROPS.mills||(PROPS.mills=[])).push([x,LAND.h(x,z)-.5+9.4*1.5,z,a])}}

// ---------- light along the road: lanterns on the walls and railings, star posts on the open bridge, arrows in sharp bends ----------
for(let i=OPEN.from;i<=OPEN.to;i+=EDGE.gap)for(const s of[1,-1]){const p=at(i,s*EDGE.post,.25);PROPS.put('sternpfosten',p.x,p.y,p.z,yawAt(i))}
for(const pl of PLACES){if(pl.edge==='tunnel')continue;const kind=['grat','eis','warte'].includes(pl.id)?'laterneblau':'laterne';
  everyBoth(pl.from+8,pl.to-6,pl.id==='dorf'?16:24,(i,s)=>{if(TUN[idw(i)]||inGap(i+20)||inGap(i-20)||inGap(i)||openEdge(i))return;
    if(pl.edge==='bande')beside(kind,i,s,1.9,{y:-.5,size:1.15});
    else if(pl.edge==='zaun'){const p=at(i,s*(WL[idw(i)]+.4),.5);PROPS.put(i/48&1?'laterneblau':kind,p.x,p.y,p.z,faceRoad(i,s))}
    else if(isDeck(i)){const p=at(i,s*(WL[idw(i)]+.25),rampFloor(i,s*WL[idw(i)])+.3);PROPS.put(kind,p.x,p.y,p.z,faceRoad(i,s),.95)}
    else{const p=onWall(i,s);PROPS.put(kind,p.x,p.y,p.z,faceRoad(i,s),.95)}})}
for(const [i0,i1,s] of[[262,412,1],[1402,1612,-1],[1690,1880,1],[2430,2680,-1],[4620,4720,-1],[4830,4960,1],[5020,5170,1]])for(let i=i0;i<=i1;i+=30){const o=s*(WL[i]+2.2),p=at(i,o,rampFloor(i,s*WL[i])+.9);PROPS.put(s<0?'pfeil':'pfeilrechts',p.x,p.y,p.z,yawAt(i)+Math.PI+s*.5,1)}

// ---------- sky bridge: pillars ----------
for(let i=PLACE.bruecke.from+34;i<PLACE.baum.to-20;i+=i<3560?62:78){if(Math.abs(i-3408)<14)continue;const p=at(i,0,-1.4);let clear=true;for(let q=0;q<N;q+=4)if(Math.abs(idw(q-i+N/2)-N/2)>60&&(P[q].x-p.x)**2+(P[q].z-p.z)**2<17*17)clear=false;if(clear)PROPS.put('pfeiler',p.x,p.y,p.z,yawAt(i))}

// ---------- village: two rows of crooked houses, market, fountain, bunting ----------
{const H=['haus1','haus2','haus3','haus4'];let k=0;
 for(let i=4748;i<4982;i+=17)for(const s of[1,-1]){const m=H[k++%4];if((s>0&&i>4836&&i<4866)||(s<0&&i>4780&&i<4800))continue;beside(m,i+Math.round(deco.in(-2,2)),s,6.4+deco()*1.4,{size:1.12+deco()*.16,room:6,yaw:faceRoad(i,s)+deco.in(-.13,.13),sink:.9})}
 for(let i=4756;i<4990;i+=21)for(const s of[1,-1])beside(H[k++%4],i,s,19+deco()*4,{size:1.2+deco()*.3,room:6.5,yaw:faceRoad(i,s)+deco.in(-.4,.4),sink:1});
 for(let i=4770;i<4970;i+=26)for(const s of[1,-1])beside(H[k++%4],i,s,34+deco()*8,{size:1.3+deco()*.3,room:7,yaw:faceRoad(i,s)+deco.in(-.7,.7),sink:1.2});
 beside('brunnen',4851,1,8.5,{size:1.5,room:7,sink:.4});beside('markt',4838,1,5.2,{size:1.15,room:3});beside('markt2',4864,1,5.2,{size:1.15,room:3});beside('markt2',4790,-1,5,{size:1.15,room:3});beside('markt',4782,-1,5,{size:1.15,room:3});
 for(let i=4758;i<4980;i+=22){const p=at(i,0,9.6);PROPS.put('wimpel',p.x,p.y,p.z,yawAt(i)+deco.in(-.12,.12),1.12)}
 // single huts on the mountain road and around the castle
 for(const [i,s,o] of[[1286,1,9],[1350,-1,11],[1442,1,8],[1640,1,9],[1668,-1,9],[1930,1,10],[1990,-1,10],[2110,1,9],[2404,1,10],[2470,1,22],[2560,1,26],[2660,1,20],[2730,-1,9],[262,-1,12],[330,-1,16],[404,-1,12],[5030,-1,14],[5110,-1,14],[4500,1,13],[4660,1,14]])beside(H[k++%4],i,s,o,{size:1.25+deco()*.3,room:7,sink:1.1});
 for(let i=5230;i<5400;i+=34)for(const at0 of[i,i-5204]){const p=at(at0,0,11.4);PROPS.put('wimpel',p.x,p.y,p.z,yawAt(at0),1.34)}}

// ---------- observatory tunnel: lanterns on the walls ----------
for(let i=PLACE.warte.from+8;i<PLACE.warte.to-4;i+=24)for(const s of[1,-1]){const p=at(i,s*(WL[i]+.3),4.4);PROPS.put('wandlaterne',p.x,p.y,p.z,faceRoad(i,s),1.5)}

// ---------- canyon: a field of crystals lights the gap from below ----------
for(let k=0;k<26;k++){const p=at(Math.round(deco.in(CANYON.from+7,CANYON.to-7)),deco.in(-34,34));PROPS.put(k%2?'kristalle':'kristallviolett',p.x,LAND.h(p.x,p.z)-1,p.z,deco()*6,2.4+deco()*4)}

// ---------- crystal cave: crystals along the walls, more hanging from the vault ----------
for(let i=PLACE.hoehle.from+5;i<PLACE.hoehle.to-3;i+=5)for(const s of[1,-1]){if(deco()<.62){const o=s*(WL[i]+.35+deco()*.9),p=at(i,o,-.1);PROPS.put(deco()<.5?'kristalle':'kristallviolett',p.x,p.y,p.z,deco()*6,.75+deco()*.85)}
  if(deco()<.4){const o=s*deco.in(3,12),p=at(i,o,11.7-Math.abs(o)*.02);PROPS.put('zapfen',p.x,p.y,p.z,deco()*6,1.2+deco()*1.3)}}

// ---------- along the road: a dense, tidy border behind the walls and on the soft shoulders ----------
const BORDER={   // [model, share, size from, size to]
  fest:[['blumen',3,1,1.5],['blumenblau',2,1,1.5],['gras',3,1,1.6]],fest2:[['blumen',3,1,1.5],['blumenblau',2,1,1.5],['gras',3,1,1.6]],
  see:[['busch',3,.9,1.5],['blumen',3,1,1.7],['kugelbaum',1,.8,1.2],['pilze',1,.8,1.4],['grasblau',3,1,1.7]],
  wald:[['farn',3,1,1.7],['gras',3,1.1,1.8],['pilzeblau',2,.9,1.7],['pilze',2,.9,1.7],['busch',2,.8,1.4],['blumenblau',2,1,1.6],['fels1',1,.8,1.5]],
  serpentinen:[['fels1',2,.9,1.8],['felsschnee',3,.9,1.9],['tanneschnee',3,.8,1.3],['busch',1,.8,1.2],['schneewicht',.35,1,1.3]],grat:[['felsschnee',4,.9,1.9],['kristalle',1.4,.7,1.4],['kristallviolett',1.4,.7,1.4],['tanneschnee',1,.8,1.2]],
  schloss:[['buschviolett',4,.9,1.5],['blumen',2,1,1.6],['wirbelbaum',1.4,.9,1.4],['kugelviolett',1,.8,1.2],['kristallviolett',.8,.6,1]],
  eis:[['felsschnee',3,.8,1.5],['kristalle',2,.7,1.5],['tanneschnee',3,.8,1.3],['schneewicht',.6,1,1.4]],dorf:[['busch',3,.8,1.2],['blumen',3,1,1.5],['blumenblau',2,1,1.5]],ziel:[['busch',3,.9,1.4],['blumen',3,1,1.6],['kugelviolett',1,.8,1.2],['pilze',1,.8,1.3]]};
const pick=L=>{let t=0;for(const e of L)t+=e[1];let r=deco()*t;for(const e of L)if((r-=e[1])<=0)return e;return L[0]};
for(let i=0;i<N;i+=2)for(const s of[1,-1]){const id=placeAt(i).id,L=BORDER[id];if(!L||inGap(i)||inGap(i+8)||inGap(i-8))continue;
  const w=WL[i];
  if(GRASS[i]&&w>17.5&&deco()<.55){const o=deco.in(W+KB+1.2,w-.8),p=at(i,s*o,.02);PROPS.put(deco.of(id==='eis'?['felsschnee']:id==='wald'?['gras','farn','blumenblau','grasblau']:['gras','blumen','blumenblau']),p.x,p.y,p.z,deco()*6,id==='eis'?.4:.8+deco()*.5)}   // on the shoulder: only soft things
  if(deco()<.5){const [m,,a,b]=pick(L),o=1.9+deco()*deco()*7,p=at(i,s*(w+o)),big=/baum|tanne/.test(m)?1.6:.6;if(taken(p.x,p.z,big)||LAND.d(p.x,p.z)<w+1)continue;beside(m,i,s,o+(big>1?2:0),{size:deco.in(a,b),yaw:deco()*6.28,sink:.25})}}

// ---------- the land between and around: woods, meadows of mushrooms, rocks; everything by height, slope and distance to the road ----------
{const q=10.5,isle=[];for(let x=LAND.x0+70;x<LAND.x0+(LAND.nx-1)*LAND.g-70;x+=q)for(let z=LAND.z0+70;z<LAND.z0+(LAND.nz-1)*LAND.g-70;z+=q){
   const X=x+deco.in(-.42,.42)*q,Z=z+deco.in(-.42,.42)*q,d=LAND.d(X,Z);if(d<23||d>235)continue;const y=LAND.h(X,Z);if(y<-8)continue;const [sx,sz]=LAND.slope(X,Z),steep=Math.hypot(sx,sz);
   const wet=X>40&&y<LAKE.y+.5;if(wet)continue;const wood=fbm(X*.017+4,Z*.017+2,3),snow=snowAt(X,Z,y)>.5,near=sm((120-d)/90),want=sm((wood-.36)/.2)*(.4+.5*near);
   if(steep>.95||taken(X,Z,2.6))continue;
   if(steep>.62){if(deco()<.3)PROPS.put(snow?'felsschnee':deco()<.5?'fels1':'fels2',X,y-.6,Z,deco()*6,1.6+deco()*2.4);continue}
   if(deco()>want){if(deco()<.12*near+.03)PROPS.put(snow?'felsschnee':deco.of(['busch','buschviolett','fels2','pilzeblau','pilze']),X,y-.3,Z,deco()*6,1.2+deco()*1.4);continue}
   const r=deco(),big=1.05+deco()*.95;
   if(snow)PROPS.put(r<.9?'tanneschnee':'kristalle',X,y-.5,Z,deco()*6,r<.9?big*1.25:1.2+deco());
   else if(r<.5)PROPS.put('tanne',X,y-.4,Z,deco()*6,big*1.3,deco()<.3?'#c9d8ff':null);
   else if(r<.68)PROPS.put('kugelbaum',X,y-.3,Z,deco()*6,big);
   else if(r<.82)PROPS.put('kugelviolett',X,y-.3,Z,deco()*6,big);
   else if(r<.9)PROPS.put('wirbelbaum',X,y-.3,Z,deco()*6,big);
   else if(d<130)PROPS.put(r<.95?'pilzblau':'pilzpink',X,y-.6,Z,deco()*6,.8+deco()*.75);
   else PROPS.put('tanne',X,y-.4,Z,deco()*6,big*1.4)}
 // giants among the mushrooms: the light of the glowing forest
 for(let i=470;i<1015;i+=13)for(const s of[1,-1])if(deco()<.72){const o=5+deco()*16,p=at(i,s*(WL[i]+o));if(LAND.d(p.x,p.z)<WL[i]+3.5||taken(p.x,p.z,3))continue;beside(deco()<.55?'pilzblau':'pilzpink',i,s,o,{size:.9+deco()*1.15,yaw:deco()*6,sink:.8,room:3})}
 for(let i=2080;i<2392;i+=11)for(const s of[1,-1])if(deco()<.5)beside(deco()<.5?'kristalle':'kristallviolett',i,s,3+deco()*9,{size:1.5+deco()*2.2,yaw:deco()*6,sink:.6});
 // far mountains in a ring, banks of cloud between them
 for(let k=0;k<19;k++){const a=k/19*6.283+deco.in(-.1,.1),R=690+deco()*260,x=-120+Math.sin(a)*R,z=200+Math.cos(a)*R,moon=Math.abs(Math.atan2(Math.sin(a-Math.atan2(MOON.x,MOON.z)),Math.cos(a-Math.atan2(MOON.x,MOON.z))));PROPS.put(k%2?'berg1':'berg2',x,-46,z,deco()*6,(moon<.35?.75:1.15+deco()*.75))}
 for(let k=0;k<54;k++){const a=deco()*6.283,R=330+deco()*560,x=-150+Math.sin(a)*R,z=200+Math.cos(a)*R;if(LAND.d(x,z)<150)continue;PROPS.put(deco()<.5?'wolke1':'wolke2',x,-24+deco()*deco()*120,z,deco()*6,5+deco()*9)}}
