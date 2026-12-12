// ---------- items: own names, shapes and icons (25 + Blitz, which is off) ----------
const ITEMS={
 turbo:{n:'Turbo-Kapsel',svg:'<g transform="rotate(-38 12 12)"><path d="M8.4 19.4l1.3 3.6 2.3-2.4 2.3 2.4 1.3-3.6z" fill="#ffb020" stroke="#1b2a4a" stroke-width="1.2" stroke-linejoin="round"/><rect x="6.5" y="2" width="11" height="18" rx="5.5" fill="#1fc6b4" stroke="#1b2a4a" stroke-width="1.6"/><path d="M6.6 10.6l2.7-2 2.7 2 2.7-2 2.7 2v3l-2.7-2-2.7 2-2.7-2-2.7 2z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1" stroke-linejoin="round"/><path d="M9.2 5.4c.6-1 1.6-1.5 2.8-1.5" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/></g>'},
 shield:{n:'Prisma-Schild',svg:'<defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5fa2"/><stop offset=".35" stop-color="#ffd23a"/><stop offset=".7" stop-color="#3ce6a0"/><stop offset="1" stop-color="#3a9bff"/></linearGradient></defs><path d="M12 2l8.5 5v10L12 22l-8.5-5V7z" fill="url(#pg)" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>'},
 oil:{n:'Ölklecks',svg:'<path d="M3 16c0-3 4-4 6-3 1-3 6-4 8-1 3 0 5 2 4 4-1 3-5 3-8 3-4 1-10 1-10-3z" fill="#4a2a6e" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="9" cy="15" rx="2.6" ry="1" fill="#c89cff" opacity=".8"/><path d="M15 3c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#6a3d9a" stroke="#1b2a4a" stroke-width="1.4"/>'},
 mine:{n:'Puck-Mine',svg:'<ellipse cx="12" cy="15" rx="9" ry="4.5" fill="#3a3f4c" stroke="#1b2a4a" stroke-width="1.6"/><path d="M3 12v3M21 12v3" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="9" ry="4.5" fill="#5b6273" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="4" ry="2" fill="#ff3b30"/><path d="M12 7.5V4" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="12" cy="3.5" r="1.4" fill="#ffd23a"/>'},
 drone:{n:'Jäger-Drohne',svg:'<path d="M5 7l14 10M19 7L5 17" stroke="#1b2a4a" stroke-width="2.2"/><g fill="#7fd0ff" stroke="#1b2a4a" stroke-width="1.3"><ellipse cx="5" cy="7" rx="3.3" ry="1.4"/><ellipse cx="19" cy="7" rx="3.3" ry="1.4"/><ellipse cx="5" cy="17" rx="3.3" ry="1.4"/><ellipse cx="19" cy="17" rx="3.3" ry="1.4"/></g><circle cx="12" cy="12" r="4.6" fill="#1f6fff" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="12" cy="12" r="1.9" fill="#fff"/><circle cx="12" cy="12" r=".9" fill="#ff3b30"/>'},
 hammer:{n:'Gewitterhammer',svg:'<path d="M11 10l3 3-7.5 8-3-3z" fill="#8a5a34" stroke="#1b2a4a" stroke-width="1.5"/><path d="M8 4l7-2 7 7-2 7-4-1 1-4-3-3-4 1z" fill="#9aa3b3" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 4l-1 3 2 0-1 3M18 8l-2 2 1 1-2 2" stroke="#ffe14a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'},
 comet:{n:'Komet',svg:'<path d="M2 20l6-10 3 3z" fill="#ffb020"/><path d="M4 21l3-6 2 2z" fill="#ff3b30"/><path d="M9 15c0-6 5-11 12-12-1 7-6 12-12 12z" fill="#f4f6ff" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="15.5" cy="8.5" r="2" fill="#3ab0ff" stroke="#1b2a4a" stroke-width="1.2"/><path d="M9 15l-2-3 3-1M9 15l3 2 1-3" fill="#ff5fa2" stroke="#1b2a4a" stroke-width="1"/>'},
 /* Phase 0: Blitz ist in dieser Version nicht im Spiel (keine Ziehung, kein Roulette, keine KI) */ zapOff:{off:1,n:'Blitz',svg:'<path d="M13 2L4 13h6l-2 9 10-12h-6l2-8z" fill="#ffe14a" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6l-4 5" stroke="#fff" stroke-width="1.2"/>'},
 gball:{n:'Ringkugel',svg:'<circle cx="12" cy="12" r="8.5" fill="#35c75a" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="10.5" ry="3.4" fill="none" stroke="#f4fff0" stroke-width="2.2"/><ellipse cx="12" cy="12" rx="10.5" ry="3.4" fill="none" stroke="#1b2a4a" stroke-width=".8" opacity=".5"/><circle cx="9" cy="8" r="2" fill="#fff" opacity=".7"/>'},
 rball:{n:'Spürkugel',svg:'<circle cx="12" cy="12" r="8.5" fill="#ee3b3b" stroke="#1b2a4a" stroke-width="1.6"/><path d="M6 9l4 3-4 3M11 9l4 3-4 3" fill="none" stroke="#fff3e0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="17.5" cy="12" r="1.6" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1"/>'},
 turbo3:{n:'Dreifach-Turbo-Kapsel',svg:'<g stroke="#1b2a4a" stroke-width="1.2"><rect x="2" y="8" width="6" height="12" rx="3" fill="#1fc6b4"/><rect x="9" y="3" width="6" height="12" rx="3" fill="#1fc6b4"/><rect x="16" y="8" width="6" height="12" rx="3" fill="#1fc6b4"/></g><path d="M3 13h4M10 8h4M17 13h4" stroke="#ffd23a" stroke-width="1.6"/><text x="12" y="23" font-size="7" text-anchor="middle" fill="#fff" stroke="#1b2a4a" stroke-width=".6" font-family="sans-serif" font-weight="900">3</text>'},
 magnet:{n:'Magnet-Edelsteine',svg:'<path d="M5 3h4v9a3 3 0 0 0 6 0V3h4v9a7 7 0 0 1-14 0z" fill="#ee3b3b" stroke="#1b2a4a" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 3h4v3H5zM15 3h4v3h-4z" fill="#e6ecf5" stroke="#1b2a4a" stroke-width="1.2"/><path d="M12 15.5l2.6 2.4-2.6 4-2.6-4z" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1.1"/>'},
 bubble:{n:'Seifenblase',svg:'<circle cx="12" cy="12" r="9.5" fill="#bfefff" fill-opacity=".55" stroke="#1b2a4a" stroke-width="1.5"/><path d="M6.5 9a6 6 0 0 1 5-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="15" cy="15" r="2.2" fill="#ff9be0" opacity=".7"/><circle cx="8" cy="15" r="1.4" fill="#9fffd6" opacity=".8"/>'},
 airbag:{n:'Airbag-Kissen',svg:'<rect x="2.5" y="5" width="19" height="14" rx="6" fill="#ffd0e4" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="9" cy="11" r="1.3" fill="#1b2a4a"/><circle cx="15" cy="11" r="1.3" fill="#1b2a4a"/><path d="M9.5 14.5q2.5 2 5 0" stroke="#1b2a4a" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M5 7.5q1-1.2 3-1.4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>'},
 double:{n:'Doppel-Ich',svg:'<circle cx="9" cy="8" r="4" fill="#7b3cff" stroke="#1b2a4a" stroke-width="1.4"/><path d="M3 21c0-5 3-8 6-8s6 3 6 8z" fill="#7b3cff" stroke="#1b2a4a" stroke-width="1.4"/><g opacity=".75"><circle cx="16" cy="8" r="4" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1.5 1"/><path d="M10 21c0-5 3-8 6-8s6 3 6 8z" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1.5 1"/></g>'},
 fakebox:{n:'Falsche Krone-Box',svg:'<rect x="3" y="5" width="18" height="16" rx="3" fill="#a9dcff" stroke="#1b2a4a" stroke-width="1.6"/><g transform="rotate(-18 12 12)"><path d="M7 15l-.6-6 3 2.4L12 7l2.6 4.4 3-2.4-.6 6z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1.1" stroke-linejoin="round"/></g><text x="19" y="8" font-size="7" fill="#ff3b30" font-weight="900" font-family="sans-serif">?</text>'},
 beetle:{n:'Spiegelkäfer',svg:'<ellipse cx="12" cy="14" rx="6" ry="7" fill="#2a8f86" stroke="#1b2a4a" stroke-width="1.5"/><path d="M12 7v14" stroke="#1b2a4a" stroke-width="1.2"/><path d="M6 11L1.5 7.5 5 14zM18 11l4.5-3.5L19 14z" fill="#e8f6ff" stroke="#1b2a4a" stroke-width="1"/><circle cx="12" cy="6" r="2.6" fill="#1b2a4a"/><circle cx="11" cy="5.4" r=".7" fill="#fff"/><path d="M9 4L7 1.5M15 4l2-2.5" stroke="#1b2a4a" stroke-width="1"/>'},
 boomer:{n:'Kronen-Bumerang',svg:'<path d="M3 15l2-9 4.2 4L12 3.5l2.8 6.5L19 6l2 9z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1.5" stroke-linejoin="round"/><rect x="3" y="15" width="18" height="4" rx="1.4" fill="#f0a818" stroke="#1b2a4a" stroke-width="1.3"/><circle cx="7" cy="17" r="1" fill="#ff3b6b"/><circle cx="12" cy="17" r="1" fill="#3aa8ff"/><circle cx="17" cy="17" r="1" fill="#3ce6a0"/><path d="M20 21q3-3 1-7" stroke="#ffe14a" stroke-width="1.2" fill="none"/>'},
 barrel:{n:'Rollfass',svg:'<ellipse cx="12" cy="12" rx="8" ry="9.5" fill="#a8693a" stroke="#1b2a4a" stroke-width="1.6"/><path d="M4.4 8h15.2M4.4 16h15.2" stroke="#5b6273" stroke-width="2"/><path d="M9 3.2v17.6M15 3.2v17.6" stroke="#7a4826" stroke-width="1"/><circle cx="12" cy="12" r="2.2" fill="#ffd23a" stroke="#1b2a4a" stroke-width=".9"/>'},
 hook:{n:'Greifhaken',svg:'<path d="M3 21C8 16 9 11 13 9" stroke="#7fffd0" stroke-width="2" fill="none" stroke-dasharray="2 1.4"/><path d="M13 9l2-5 4 2-1.6 3.4M15 4c3-1 6 1 5.6 4.4" stroke="#1b2a4a" stroke-width="1.4" fill="#9aa3b3"/><path d="M12.4 9.4a3.8 3.8 0 0 0 6.6 1.4" stroke="#ee3b3b" stroke-width="2.6" fill="none" stroke-linecap="round"/>'},
 horn:{n:'Party-Tröte',svg:'<path d="M3 10l10-5v14L3 14z" fill="#ff5fa2" stroke="#1b2a4a" stroke-width="1.5" stroke-linejoin="round"/><rect x="1.5" y="10" width="2.5" height="4" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1"/><path d="M16 8q2 4 0 8M19 6q3.5 6 0 12" stroke="#ffd23a" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="8" cy="10.5" r="1" fill="#fff"/>'},
 duck:{n:'Quietsche-Ente',svg:'<path d="M4 15c0-3 3-4 6-3 0-4 2-7 5-7s4 2 4 4l3 1-3 1.4c0 1-.4 2-1 2.6 2 1 2 5-2 6H8c-3 0-4-2-4-5z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1.4" stroke-linejoin="round"/><rect x="13" y="7.2" width="6" height="2.4" rx="1.1" fill="#1b2a4a"/><path d="M8 15q3 2 6 0" stroke="#e0a500" stroke-width="1.2" fill="none"/>'},
 wheel:{n:'Glücksrad',svg:'<circle cx="12" cy="12" r="9.5" fill="#fff" stroke="#1b2a4a" stroke-width="1.6"/><path d="M12 12V2.5A9.5 9.5 0 0 1 20.2 7.3z" fill="#ff5fa2"/><path d="M12 12l8.2-4.7a9.5 9.5 0 0 1 0 9.4z" fill="#ffd23a"/><path d="M12 12l8.2 4.7A9.5 9.5 0 0 1 12 21.5z" fill="#3ce6a0"/><path d="M12 12v9.5a9.5 9.5 0 0 1-8.2-4.8z" fill="#3a9bff"/><path d="M12 12L3.8 16.7a9.5 9.5 0 0 1 0-9.4z" fill="#a24dff"/><circle cx="12" cy="12" r="2" fill="#1b2a4a"/><path d="M12 .5l-1.6 3h3.2z" fill="#1b2a4a"/>'},
 curse:{n:'Königsfluch',svg:'<path d="M3 18l-1-11 5.5 4.5L12 4l4.5 7.5L22 7l-1 11z" fill="#ffc21a" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="17" width="18" height="4" rx="1" fill="#e09a00" stroke="#1b2a4a" stroke-width="1.3"/><circle cx="12" cy="13" r="2" fill="#b34dff" stroke="#1b2a4a" stroke-width=".9"/><path d="M5 2.5l1 2M19 2.5l-1 2M12 .5v2" stroke="#b34dff" stroke-width="1.5" stroke-linecap="round"/>'},
 hourglass:{n:'Zeit-Sanduhr',svg:'<path d="M5 2h14M5 22h14" stroke="#1b2a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3h11c0 5-4 6.5-4 9s4 4 4 9h-11c0-5 4-6.5 4-9s-4-4-4-9z" fill="#e6f6ff" stroke="#1b2a4a" stroke-width="1.4"/><path d="M8.5 6h7c-.8 2-3.5 3.5-3.5 5.5 0-2-2.7-3.5-3.5-5.5zM8 20.5c.7-2.4 3-3.2 4-3.2s3.3.8 4 3.2z" fill="#5ff2ff"/>'},
 weather:{n:'Wetterumschwung',svg:'<rect x="4" y="3" width="16" height="19" rx="4" fill="#dff3ff" fill-opacity=".7" stroke="#1b2a4a" stroke-width="1.5"/><path d="M7 11a3 3 0 0 1 3-3 4 4 0 0 1 7.4 1.2A2.4 2.4 0 0 1 17 14H8a2.6 2.6 0 0 1-1-3z" fill="#5b6273" stroke="#1b2a4a" stroke-width="1"/><path d="M9 16l-1 3M12.5 16l-1 3M16 16l-1 3" stroke="#3a9bff" stroke-width="1.5" stroke-linecap="round"/><path d="M13 12.5l-1.4 2h1.6l-1 2" stroke="#ffe14a" stroke-width="1.1" fill="none"/>'}};
const IKEYS=Object.keys(ITEMS).filter(k=>!ITEMS[k].off);
const icon=k=>k?`<svg viewBox="0 0 24 24">${ITEMS[k].svg}</svg>`:'';
// v16: 25 items (Amar's catalogue, ITEMS.md). Group, weights per place band 1-2 / 3-5 / 6-7 / 8-12 (percent, ITEMS.md table).
// The catalogue names 17 new items but lists 16, so slot 26 stays open (no invented item); Blitz stays off since v15.0.
const IG={turbo:'T',turbo3:'T',comet:'T',magnet:'T',shield:'V',hammer:'V',bubble:'V',airbag:'V',double:'V',oil:'N',mine:'N',fakebox:'N',beetle:'N',
 gball:'A',rball:'A',drone:'A',boomer:'A',barrel:'A',hook:'A',horn:'L',duck:'L',wheel:'L',curse:'S',hourglass:'S',weather:'S'};
const WT={turbo:[5,11,14,10],turbo3:[0,2,6,10],comet:[0,0,2,12],magnet:[0,2,3,3],shield:[8,5,5,6],hammer:[9,4,3,0],bubble:[8,5,3,2],airbag:[5,3,4,2],double:[5,3,0,0],
 oil:[12,8,4,0],mine:[9,6,4,1],fakebox:[10,5,2,0],beetle:[4,6,5,4],gball:[6,5,4,0],rball:[0,6,7,6],drone:[0,0,4,6],boomer:[5,6,4,3],barrel:[4,5,3,0],hook:[0,3,3,5],
 horn:[4,5,5,3],duck:[5,5,4,0],wheel:[1,5,6,7],curse:[0,0,3,8],hourglass:[0,0,0,6],weather:[0,0,2,6]};
// fixed core, in every lap: attack on the leader (Jäger-Drohne), the leader's answer to it (Gewitterhammer), boost (Turbo-Kapsel),
// general defence (Ringkugel, also throwable backwards later). The other 8 of each lap are drawn from the rest.
const IMODE={v:'rot',names:{rot:'Rotation',classic:'Klassisch',chaos:'Chaos'},order:['rot','classic','chaos']},CORE=['drone','hammer','turbo','gball'],POOL=IKEYS.filter(k=>!CORE.includes(k)),ROT_N=12;
const band=p=>p<=2?0:p<=5?1:p<=7?2:3;
function rng32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// one set of 12 per lap, computed when the race is prepared: no duplicates, at most one super-rare item per lap, each lap differs
// from the one before in at least 3 items, and every place band has at least one item with weight (Turbo-Kapsel is core)
function rollRotation(seed,laps=LAPS){const rnd=rng32(seed),out=[];
  for(let l=0;l<laps;l++){let set;for(let tries=0;tries<200;tries++){const p=[...POOL];for(let i=p.length-1;i>0;i--){const j=rnd()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}
      const pick=[];let sr=0;for(const k of p){if(pick.length>=ROT_N-CORE.length)break;if(IG[k]==='S'){if(sr>=1)continue;sr++}pick.push(k)}
      set=[...CORE,...pick];const prev=out[l-1];if(!prev||set.filter(k=>!prev.includes(k)).length>=3)break}
    out.push(set)}return out}
// box draw: weights of the place band, only over the items active in the rider's own lap (normalised by the draw itself);
// super-rare: one in play at a time and 20 s pause after it ends
function drawItem(place,lap=1,rnd=Math.random){const set=(RACE.rot&&RACE.rot[Math.max(0,Math.min(LAPS,lap)-1)])||CORE,b=band(place),srOk=!(RACE.srBusy>0);
  let tot=0;const w=[],ch=IMODE.v==='chaos';for(const k of set){let x=ch?Math.max(...WT[k]):WT[k][b];if(k==='rball'&&place===1)x=0;if(IG[k]==='S'&&!srOk)x=0;if(x>0){w.push([k,x]);tot+=x}}
  if(!tot)return 'turbo';let x=rnd()*tot;for(const [k,v] of w){x-=v;if(x<=0)return k}return w[w.length-1][0]}
// homing projectiles: a fixed, learnable final approach. HW = hammer window before impact
const PRJ={drone:{fin:1.5,hw:.9,name:'Jäger-Drohne',col:'#3a8bff'},rball:{fin:1.15,hw:.7,name:'Spürkugel',col:'#ff4a3a'},beetle:{fin:1,hw:0,name:'Spiegelkäfer'},hook:{fin:.6,hw:0,name:'Greifhaken'},curse:{fin:1.2,hw:0,name:'Königsfluch'}};
const HWIN=PRJ.drone.hw, DUR={slip:.85,mine:1.1,drone:1.25,zap:.9,tumble:.6,ball:.95};

// ---------- item boxes: three rows of seven across the road, own crystal-star symbol ----------
const boxT=canvasTex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff9dba');gr.addColorStop(.45,'#ffe2a6');gr.addColorStop(1,'#b79cff');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const rg=g.createRadialGradient(w*.5,h*.5,10,w*.5,h*.5,w*.6);rg.addColorStop(0,'rgba(255,246,214,.55)');rg.addColorStop(1,'rgba(255,246,214,0)');g.fillStyle=rg;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.beginPath();g.moveTo(26,70);g.lineTo(70,26);g.moveTo(26,118);g.lineTo(118,26);g.moveTo(w-30,h-84);g.lineTo(w-84,h-30);g.stroke();
  g.fillStyle='rgba(255,255,255,.85)';for(const [x,y,r] of[[200,52,5],[58,196,4],[214,180,3]]){g.beginPath();g.moveTo(x,y-r*2.4);g.lineTo(x+r*.6,y-r*.6);g.lineTo(x+r*2.4,y);g.lineTo(x+r*.6,y+r*.6);g.lineTo(x,y+r*2.4);g.lineTo(x-r*.6,y+r*.6);g.lineTo(x-r*2.4,y);g.lineTo(x-r*.6,y-r*.6);g.closePath();g.fill()}});
const boxM=new T.MeshPhysicalMaterial({map:boxT,emissive:'#ffffff',emissiveMap:boxT,emissiveIntensity:.24,roughness:.08,metalness:0,transmission:0,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
const boxG=RB(1.36,1.36,1.36,.2,1);boxM.flatShading=true;boxM.color.set('#ffe9dc');boxM.opacity=.36;boxM.emissiveIntensity=.17;
// gold frame along the twelve edges with a pearl on every corner (one merged mesh, instanced)
const boxFG=(()=>{const a=.7,gs=[];for(const s of[-1,1])for(const u of[-1,1]){gs.push(new T.BoxGeometry(2*a,.06,.06).translate(0,s*a,u*a),new T.BoxGeometry(.06,2*a,.06).translate(s*a,0,u*a),new T.BoxGeometry(.06,.06,2*a).translate(s*a,u*a,0));for(const w of[-1,1])gs.push(new T.OctahedronGeometry(.11,1).translate(s*a,u*a,w*a))}return mergeGeometries(gs.map(q=>{const n=q.index?q.toNonIndexed():q;n.deleteAttribute('uv');return n}))})();
const boxFM=mat('#e2b64e',{metalness:.9,roughness:.24,emissive:'#7a4a08',emissiveIntensity:.5});
// inner core: our crystal star, solid and bright so it reads against sky and dark walls alike
// the sign inside the crystal cube is the Kronenring crown: a gold crown with three pearls on a band
const coreG=crownGeo().scale(1.05,1.05,1.25);
const coreM=mat('#ffc400',{emissive:'#e08400',emissiveIntensity:1.15,roughness:.3,metalness:.3});
const coreO=mat('#7d1730',{roughness:.5,emissive:'#3a0a14',emissiveIntensity:.4});
const ROWS=[420,1092,1880], BOX_O=[-9,-6,-3,0,3,6,9], BOXO={420:[2.5,5.5,8.5,11.2]}, BOX_APPEAR=1.2, BOX_BACK=1.0;
const boxes=[];ROWS.forEach(i=>(BOXO[i]||BOX_O).forEach(o=>{const m=new T.Object3D();const c=new T.Object3D();m.add(c);const co=new T.Object3D();co.scale.setScalar(1.14);co.position.z=-.03;m.add(co);m.userData.core=c;m.userData.coreO=co;const p=at(i,o,1.3+rampH(i,o));m.position.copy(p);m.scale.setScalar(.01);boxes.push({m,i,o,p,t:0,ph:Math.random()*6,glint:0})}));
const boxI={sh:new T.InstancedMesh(boxG,boxM,boxes.length),fr:new T.InstancedMesh(boxFG,boxFM,boxes.length),c:new T.InstancedMesh(coreG,coreM,boxes.length),co:new T.InstancedMesh(coreG,coreO,boxes.length)};boxI.sh.renderOrder=3;for(const k in boxI){boxI[k].frustumCulled=false;S.add(boxI[k])}
function boxSync(){for(let k=0;k<boxes.length;k++){const m=boxes[k].m;m.updateMatrixWorld(true);boxI.sh.setMatrixAt(k,m.matrixWorld);boxI.fr.setMatrixAt(k,m.matrixWorld);boxI.c.setMatrixAt(k,m.userData.core.matrixWorld);boxI.co.setMatrixAt(k,m.userData.coreO.matrixWorld)}for(const k in boxI)boxI[k].instanceMatrix.needsUpdate=true}

// ---------- shared meshes for item effects ----------
const fxM={oil:mat('#3d1f5e',{roughness:.08,metalness:.3,envMapIntensity:1.2}),oilHi:mat('#b98cff',{roughness:.1,transparent:true,opacity:.55}),
  mine:mat('#4a5060',{roughness:.35,metalness:.6}),mineTop:mat('#5b6273',{roughness:.3,metalness:.5}),mineLed:glow('#ff3b30',2),
  drone:phys('#1f6fff',{roughness:.2}),rotor:mat('#bfe6ff',{transparent:true,opacity:.6}),droneEye:glow('#ffffff',1.5),
  shard:phys('#3a8bff',{roughness:.2}),shell:new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false}),
  ham:mat('#9aa3b3',{roughness:.25,metalness:.85,flatShading:true}),hamGlow:glow('#ffe14a',2.2),wood:mat('#8a5a34',{roughness:.7}),
  wave:new T.MeshBasicMaterial({color:'#9ff3ff',transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),
  cometW:phys('#f4f6ff',{roughness:.2}),cometR:phys('#ff5fa2',{roughness:.25}),cometB:glow('#3ab0ff',1.2),flame:new T.MeshBasicMaterial({color:'#ffb020',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})};
const fxG={oil:new T.CircleGeometry(1.25,28),drop:new T.SphereGeometry(.3,12,8),mine:new T.CylinderGeometry(.55,.62,.28,6),mineTop:new T.CylinderGeometry(.35,.4,.14,6),led:new T.TorusGeometry(.4,.05,6,18),
  droneB:new T.SphereGeometry(.45,18,12),rotor:new T.CylinderGeometry(.32,.32,.03,16),arm:new T.BoxGeometry(1.5,.08,.08),shell:new T.IcosahedronGeometry(1.9,2),shard:new T.TetrahedronGeometry(.22),wave:new T.TorusGeometry(1,.12,6,32)};
function mkMine(){const g=new T.Group();if(MSH.mine){g.add(mshFit('mine',1.15));const led=add(fxG.led,fxM.mineLed.clone(),g,0,1.18,0,false);led.rotation.x=Math.PI/2;led.scale.setScalar(.5);g.userData.led=led;S.add(g);return g}add(fxG.mine,fxM.mine,g,0,.14,0);add(fxG.mineTop,fxM.mineTop,g,0,.3,0);const led=add(fxG.led,fxM.mineLed.clone(),g,0,.3,0,false);led.rotation.x=Math.PI/2;g.userData.led=led;S.add(g);return g}
function mkOil(){const g=new T.Group();const a=add(fxG.oil,fxM.oil,g,0,.05,0,false);a.rotation.x=-Math.PI/2;a.scale.set(1,.8,1);const b=add(fxG.oil,fxM.oilHi,g,.3,.06,-.2,false);b.rotation.x=-Math.PI/2;b.scale.set(.35,.18,1);S.add(g);return g}
// Meshy/Blender models (assets/models/items): the code shapes stay as fallback until a file is loaded
const MSH={};
function mshFit(k,size,base=true,ry=0,rx=0){const o=MSH[k].clone();o.rotation.set(rx,ry,0);o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),s=size/Math.max(sz.x,sz.y,sz.z);o.scale.setScalar(s);o.position.set(-c.x*s,(base?-bb.min.y:-c.y)*s,-c.z*s);const g=new T.Group();g.add(o);return g}
const MSH_HAND={shield:.6,magnet:.5,hook:.6,horn:.62,hourglass:.5,comet:.62,beetle:.5,boomer:.55,rball:.48,wheel:.6,bubble:.5,airbag:.55,double:.6,curse:.5,weather:.5};
function mshLoaded(k){if(MSH_HAND[k]&&HANDMK[k])HANDMK[k]=()=>mshFit(k,MSH_HAND[k],false);if(k==='hammer')racers.forEach(r=>{const h=r.hamMesh;if(!h)return;h.children.forEach(o=>o.visible=false);h.add(mshFit('hammer',1.75))});
  else if(k==='keep'&&CASTLE.keep){const g=CASTLE.keep;g.children.forEach(o=>{if(!KEEPFLAG.includes(o)&&!(o.geometry&&o.geometry.type==='CylinderGeometry'&&o.position.y>50))o.visible=false});const m=mshFit('keep',50);m.rotation.y=Math.PI*.25;g.add(m)}
  else if(k==='bell'){const b=BELLG.userData.body;if(b){b.visible=false;const m=mshFit('bell',3.9*BELL.vs);bell18(m);m.position.copy(b.position);b.parent.add(m)}}}
// v18: the big bell on the bridge. The streamed model becomes as wide as its hit circle (lip = 2 x BELL.r), gets a light patina (own
// material, the item bell keeps its look) and a subtle crown relief on both faces that follows the curved surface.
function bell18(m){m.updateMatrixWorld(true);const inv=m.matrixWorld.clone().invert(),bb=new T.Box3().setFromObject(m).applyMatrix4(inv),sz=bb.getSize(new T.Vector3()),H=sz.y,sx=2*BELL.r*1.04/Math.max(sz.x,sz.z),sy=1.12;
  let r1=0,r2=0;const v=new T.Vector3();
  m.traverse(o=>{if(!o.isMesh)return;const M=inv.clone().multiply(o.matrixWorld),ps=o.geometry.attributes.position;
    for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i).applyMatrix4(M);const h=v.y/H,r=Math.hypot(v.x,v.z);if(h>.2&&h<.3)r1=Math.max(r1,r);else if(h>.5&&h<.6)r2=Math.max(r2,r)}
    const mm=o.material.clone();mm.onBeforeCompile=sh=>{sh.uniforms.uBM={value:M};sh.uniforms.uBH={value:H};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uBM;varying vec3 vBP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBP=(uBM*vec4(position,1.)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBH;varying vec3 vBP;\nfloat bellPat(){float h=vBP.y/uBH,a=atan(vBP.z,vBP.x),n=sin(a*7.+h*9.)*.5+sin(a*13.-h*5.3)*.3+sin(a*29.+h*17.)*.2;float lip=smoothstep(.17,.02,h),top=smoothstep(.56,.84,h),st=smoothstep(.25,.9,n*.5+.5)*smoothstep(.06,.5,h)*smoothstep(.95,.6,h);return clamp(lip*.5+top*.4+st*.3,0.,1.)*(.6+.4*(n*.5+.5));}')
        .replace('#include <map_fragment>','#include <map_fragment>\nfloat bpt=bellPat();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.72,.62),bpt*.44);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.10,.22,.19),bpt*.6);')};
    mm.customProgramCacheKey=()=>'bell18';o.material=mm});
  m.scale.set(sx,sy,sx);
  // crown relief: bent onto the cone between the two measured radii
  const yc=.4*H,rAt=y=>(r1+(r2-r1)*((y/H-.25)/.3))*sx,S=1.55,sh=new T.Shape();[[-.4,-.2],[-.47,.26],[-.22,.02],[0,.4],[.22,.02],[.47,.26],[.4,-.2]].forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const gs=[new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false}),new T.BoxGeometry(.92,.13,.06,10,1,1).translate(0,-.3,.03)];for(const [x,y] of[[-.47,.31],[0,.46],[.47,.31]])gs.push(new T.SphereGeometry(.07,8,6).scale(1,1,.6).translate(x,y,.03));
  const cg=kitMerge(gs),ps=cg.attributes.position;
  for(let i=0;i<ps.count;i++){const x=ps.getX(i)*S,y=ps.getY(i)*S,z=ps.getZ(i)*S,R=rAt(yc+y/sy)-.02+z,a=x/R;ps.setXYZ(i,R*Math.sin(a),yc*sy+y,R*Math.cos(a))}
  cg.computeVertexNormals();const cm=mat('#cf8f58',{metalness:.6,roughness:.36,emissive:'#6a3512',emissiveIntensity:.3});
  for(const ry of[0,Math.PI]){const c=new T.Mesh(cg,cm);c.rotation.y=ry;c.castShadow=false;c.userData.keep=true;m.add(c);c.scale.set(1/sx,1/sy,1/sx)}}

function mkDrone(){if(MSH.drone){const g=mshFit('drone',1.8,false);S.add(g);return g}const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(1,.6,1.2);const e=add(new T.SphereGeometry(.16,10,8),fxM.droneEye,g,0,0,.5,false);
  [[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].forEach(([x,z])=>{add(fxG.rotor,fxM.rotor,g,x,.18,z,false)});const a1=add(fxG.arm,fxM.drone,g,0,.1,0);a1.rotation.y=Math.PI/4;const a2=add(fxG.arm,fxM.drone,g,0,.1,0);a2.rotation.y=-Math.PI/4;S.add(g);return g}
function mkHammer(){const g=new T.Group();add(new T.CylinderGeometry(.06,.07,1.3,8),fxM.wood,g,0,.65,0);const h=add(new T.BoxGeometry(.75,.42,.42),fxM.ham,g,0,1.35,0);
  [[0,.22,.6,.03],[.2,.05,.03,.35],[-.2,-.05,.03,.35]].forEach(([x,y,w,hh])=>add(new T.BoxGeometry(w,hh,.44),fxM.hamGlow,g,x,1.35+y,0,false));g.visible=false;return g}
function mkComet(){const g=new T.Group();const b=add(new T.CapsuleGeometry(.95,2.4,12,24),fxM.cometW,g,0,1.25,0);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.95,1.3,24),fxM.cometR,g,0,1.25,2.35).rotation.x=Math.PI/2;
  add(new T.TorusGeometry(.97,.12,8,28),fxM.cometR,g,0,1.25,-.4);add(new T.SphereGeometry(.4,16,10),fxM.cometB,g,0,1.7,1.2).scale.set(1,.7,1.2);
  [0,1,2,3].forEach(k=>{const f=add(RB(.12,1,.9,.05,2),fxM.cometR,g,0,1.25,-1.4);f.rotation.z=k*Math.PI/2;f.position.x=Math.sin(k*Math.PI/2)*.9;f.position.y=1.25+Math.cos(k*Math.PI/2)*.9});
  const fl=add(new T.ConeGeometry(.8,2.6,16),fxM.flame,g,0,1.25,-3,false);fl.rotation.x=-Math.PI/2;g.userData.fl=fl;if(MSH.comet){g.children.forEach(o=>{if(o!==fl)o.visible=false});const m=mshFit('comet',5.2,false,Math.PI/2);m.position.y=1.25;g.add(m)}g.visible=false;S.add(g);return g}


// ---------- new item meshes: Turbo-Kapsel, balls; small hand models of every item ----------
const capT=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#1fc6b4';g.fillRect(0,0,w,h);g.strokeStyle='#ffd23a';g.lineWidth=12;g.lineJoin='round';g.beginPath();for(let x=-20;x<=w+20;x+=32)g.lineTo(x,h*.55+((x/32|0)%2?-16:16));g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(w*.3,h*.2,40,12,0,0,7);g.fill()});
const gT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#35c75a';g.fillRect(0,0,w,h);g.fillStyle='#2aa24a';for(let i=0;i<10;i++){g.beginPath();g.arc(rnd()*w,rnd()*h,4+rnd()*5,0,7);g.fill()}});
const rT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#ee3b3b';g.fillRect(0,0,w,h);g.strokeStyle='#fff3e0';g.lineWidth=7;g.lineJoin='round';for(let x=8;x<w;x+=32){g.beginPath();g.moveTo(x,10);g.lineTo(x+16,h/2);g.lineTo(x,h-10);g.stroke()}});
Object.assign(fxM,{cap:rim(phys('#fff',{map:capT,roughness:.3}),'#d8fff8',.3),stem:mat('#fff4dc',{roughness:.6}),eye:mat('#1b2a4a',{roughness:.4}),
  gball:phys('#fff',{map:gT,roughness:.18}),ring:glow('#f4fff0',1.3),rball:phys('#fff',{map:rT,roughness:.18}),rfin:mat('#fff3e0',{roughness:.4}),
  prism:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transmission:0,iridescence:1,iridescenceIOR:1.6,clearcoat:1,emissive:'#7fd8ff',emissiveIntensity:.35}),
  jar:mat('#e9e2ff',{roughness:.3,transparent:true,opacity:.85}),bolt:glow('#ffe14a',1.6),glove:mat('#ffffff',{roughness:.5})});
Object.assign(fxG,{ball:new T.SphereGeometry(.5,24,16),ring:new T.TorusGeometry(.62,.06,8,32),fin:new T.ConeGeometry(.16,.4,4)});
// Turbo-Kapsel: teal booster capsule with the gold zigzag band, a small nozzle and a flame
function mkCaps(s=1){const g=new T.Group(),q=new T.Group();g.add(q);if(MSH.turbo){q.add(mshFit('turbo',.85*s));q.rotation.z=-.45;return g}add(new T.CapsuleGeometry(.2*s,.34*s,6,16),fxM.cap,q,0,.44*s,0);
  add(new T.CylinderGeometry(.11*s,.16*s,.1*s,12),fxM.stem,q,0,.1*s,0);const f=add(new T.ConeGeometry(.09*s,.24*s,10),fxM.bolt,q,0,-.06*s,0,false);f.rotation.x=Math.PI;q.rotation.z=-.45;q.position.y=.02*s;return g}
function mkBall(type,s=1){const g=new T.Group();if(type==='rball'&&MSH.rball){const m=mshFit('rball',1.15*s,false);g.add(m);g.userData.ball=m;return g}if(type==='gball'&&MSH.gball){const m=mshFit('gball',1.25*s,false);g.add(m);g.userData.ball=m;return g}const b=add(fxG.ball,type==='gball'?fxM.gball:fxM.rball,g);b.scale.setScalar(s);
  if(type==='gball'){const r=add(fxG.ring,fxM.ring,g,0,0,0,false);r.rotation.x=Math.PI/2;r.scale.setScalar(s);g.userData.spin=r}
  else{[-1,1].forEach(k=>{const f=add(fxG.fin,fxM.rfin,g,k*.42*s,0,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)});const f=add(fxG.fin,fxM.rfin,g,0,.42*s,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)}
  g.userData.ball=b;return g}
function mkBolt(s=1){const sh=new T.Shape();[[.05,.5],[-.25,0],[0,0],[-.12,-.5],[.25,.08],[0,.08],[.18,.5]].forEach(([x,y],i)=>i?sh.lineTo(x*s,y*s):sh.moveTo(x*s,y*s));const geo=new T.ExtrudeGeometry(sh,{depth:.1*s,bevelEnabled:true,bevelSize:.02*s,bevelThickness:.02*s,bevelSegments:1});geo.center();const g=new T.Group();add(geo,fxM.bolt,g);return g}
// small 3D models in the rider's hand (about hand size); world-sized meshes are made separately
const HANDMK={
 turbo:()=>mkCaps(.7),
 shield:()=>{const g=new T.Group();const m=add(new T.OctahedronGeometry(.26,0),fxM.prism,g);m.scale.y=1.3;return g},
 oil:()=>{if(MSH.oil)return mshFit('oil',.5,false);const g=new T.Group();add(new T.CylinderGeometry(.13,.16,.34,14),fxM.jar,g,0,.05,0);add(new T.SphereGeometry(.11,12,8),fxM.oil,g,0,.02,0).scale.y=1.4;add(new T.CylinderGeometry(.06,.06,.08,10),fxM.wood,g,0,.26,0);return g},
 mine:()=>{if(MSH.mine)return mshFit('mine',.55,false);const g=new T.Group();add(fxG.mine,fxM.mine,g,0,0,0).scale.setScalar(.48);add(fxG.mineTop,fxM.mineTop,g,0,.08,0).scale.setScalar(.48);const l=add(fxG.led,fxM.mineLed,g,0,.08,0,false);l.rotation.x=Math.PI/2;l.scale.setScalar(.48);return g},
 drone:()=>{if(MSH.drone)return mshFit('drone',.62,false);const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(.38,.24,.46);[[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24]].forEach(([x,z])=>add(fxG.rotor,fxM.rotor,g,x,.08,z,false).scale.setScalar(.4));const a=add(fxG.arm,fxM.drone,g,0,.04,0);a.scale.set(.4,1,1);a.rotation.y=Math.PI/4;const b=add(fxG.arm,fxM.drone,g,0,.04,0);b.scale.set(.4,1,1);b.rotation.y=-Math.PI/4;return g},
 comet:()=>{const g=new T.Group();const b=add(new T.CapsuleGeometry(.13,.36,8,14),fxM.cometW,g);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.13,.2,14),fxM.cometR,g,0,0,.34).rotation.x=Math.PI/2;[0,1,2].forEach(k=>{const f=add(RB(.03,.16,.14,.01,1),fxM.cometR,g,Math.sin(k*2.1)*.13,Math.cos(k*2.1)*.13,-.2)});return g},
 zap:()=>mkBolt(.62),
 gball:()=>mkBall('gball',.42),
 rball:()=>mkBall('rball',.42)};
const balls=[];
