// ---------- racers: Kaito (player) + eleven rivals, all with the same driving values ----------
const racers=[];const START_O=2.8;const GEM={max:10,bonus:1.07,loss:3,prot:3.5};
function mkState(i,idx,o){const h0=yawAt(idx),p=at(idx,o);return{id:i,x:p.x,z:p.z,y:0,vy:0,vh:h0,h:h0,slip:0,yr:0,spd:0,idx,steer:0,dDir:0,dT:0,pick:false,pickT:0,lvlPrev:0,boost:0,bMul:1,bCol:'#ffb020',lap:1,cp:false,lapT:0,tot:0,laps:[],go:false,fin:false,finT:0,gems:0,gemLost:0,vox:0,voz:0,voh:0,hitProt:0,
  ground:true,prevDrift:false,prevPr:idx/N,lean:0,ub:0,hit:0,land:0,gas:false,boostEdge:false,
  item:null,roll:0,rollItem:null,stun:0,stunType:'',recover:0,ws:0,wsCd:0,gp:0,vyw:0,vyv:0,lv:0,cap:0,capBlend:0,spinA:0,slideDir:0,hitBy:new Set(),ham:-1,hamWave:false,kick:0,lastPlace:0,hamUsed:false,warn:null,place:12,prog:0,cd:3.6,ey:EL[idx],air:false,airT:0,trick:false,rampV:0,padT:0,bump:0,grass:false,inc:null,
  icount:0,item2:null,icount2:0,decoy:0,invert:0,invN:0,invS:0,curse:0,cCd:0,react:null,mmWob:0,sparkCd:0,resc:null}}
const GRID=[];for(let k=0;k<12;k++){const row=Math.floor(k/2),idx=N-12-row*9;GRID.push([idx,k%2?-3.2:START_O])}
// grid order: Kaito starts last on the left, rivals fill the rows ahead
const PLAYER_SLOT=10;
const st0={me:true,name:'AyVe',col:'#7b3cff',model:{K,B,UB,head:headG}};
racers.push(Object.assign(mkState(0,...GRID[PLAYER_SLOT]),st0));
let gi=0;RIVALS.forEach((spec,k)=>{if(gi===PLAYER_SLOT)gi++;const m=mkBike(spec);racers.push(Object.assign(mkState(k+1,...GRID[gi]),{me:false,name:spec.name,col:spec.paint==='#f1f1ee'?'#ffcc22':spec.paint,model:m,spec}));gi++});
const GRIPS={Kobalt:1.15,Basalt:1.25,Knospa:.85,Nori:.9,Zapp:.92,Miso:.95,Vela:.9};
racers.forEach(r=>{r.hamMesh=mkHammer();r.arm=r.me?{bar:kArmBar,hold:kHold}:{bar:r.model.armBar,hold:r.model.hold};r.arm.hold.anchor.add(r.hamMesh);r.hamMesh.position.set(0,-.42,0);r.hands={};r.arm.hold.anchor.scale.setScalar((GRIPS[r.name]||1)*2.1)});
// v13: rider + vehicle models made with Meshy and finished in Blender (assets/models/<file>_lod0.glb for the player, _lod1.glb for rivals).
// A model replaces the built-in figure of that rider as soon as it has loaded; without the file the built-in figure stays.
const SKINS={AyVe:{f:'ayvek',car:1,s:1,hw:1.05,grip:[-1.15,1.9,-.1],split:1,rig:'ayve',face:{w:.27,y:[.08,.56],rad:.06,pad:.03,skin:'#f4b27c',hair:'#16110f',line:'#2a1812',iris:'#1f7a58',iris2:'#5fc79a',ex:.22,ey:.45,ew:.14,eh:.11,ir:.1,by:.19,bw:.055,ny:.6,my:.7,mw:.24}},Fenn:{f:'fenn',car:1,s:1.16,grip:[-1.15,1.9,-.1],sway:[.84,1]},Orbi:{f:'orbi',car:1,s:1.085,grip:[-1.45,2,-.1],sway:[.9,.7]},Basalt:{f:'basalt',car:1,s:1.2,grip:[-1.25,1.9,-.1]},
  'Queen Sirin':{f:'sirin',car:1,s:.9,hw:.78,grip:[-1.25,1.9,-.1],sway:[.72,.5],split:1,rig:'sirin'},Nori:{f:'nori',car:1,s:1.11,grip:[-1.15,1.9,-.1],sway:[.76,.8]},Vela:{f:'vela',s:1.26,grip:[-.9,2.1,-.2],sway:[.86,1.5],flap:[.36,.16,9]},Kobalt:{f:'kobalt',s:1.36,grip:[-.9,2.1,-.2]},
  Knospa:{f:'knospa',s:1.29,grip:[-.9,2.1,-.2],sway:[.84,.6]},Riff:{f:'riff',s:1.33,grip:[-1.1,2.1,-.2],flap:[.3,.12,7]},Miso:{f:'miso',s:1.35,grip:[-.9,2.1,-.2],sway:[.88,.6]},Zapp:{f:'zapp',s:1.28,grip:[-.9,2.1,-.2],sway:[.88,2.2]}};
// v23.3 common size class: every kart + rider is brought to the size of AyVe's and Sirin's by ONE factor each (model, rider and hit width together)
const SIZE={AyVe:.8,'Queen Sirin':.86},SIZE_DEF=.78;
for(const k in SKINS){const c=SKINS[k],f=SIZE[k]||SIZE_DEF;c.hw=(c.hw||(c.car?.95:.75))*f;c.s*=f}
const SKIN_LOG=[];
