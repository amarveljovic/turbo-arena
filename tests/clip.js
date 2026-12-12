// node tests/clip.js <outDir> <options.json | '{json}'> ['{json overrides}']
//   -> frames f_00001.jpg ... + audio.wav + events.txt   (then: sh tests/mkclip.sh <outDir> <out.mp4>)
// Frame-exact gameplay clip with the game's own sound: the game is stepped at 60 Hz, every 2nd step is drawn and saved (30 fps),
// and the sound of exactly this drive is rendered offline through the game's own engine/effects code (OfflineAudioContext).
// The drive is repeatable: with "seed" the random numbers of the SIMULATION come from a fixed sequence (drawing and sound use
// the browser's own), the grid is drawn again with that seed, and '{"dry":true}' runs the very same drive without drawing or
// sound and only prints the event list (wall contacts, hits, drifts, boosts, landings) - used to pick a seed before recording.
// options: w,h, secs, fps(30), seed, cd, warm{lap,idx}: the AI drives the player without drawing until lap/idx is reached,
//          (the lap banner of that lap counts as already shown),
//          skip(secs driven by "each" before recording), pre(js, G), each(js: G,f,t - sets G.inp or window.__auto) or eachFile,
//          post(js), audio(bool, default true), music(gain), q(jpeg quality), dry(bool)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const out=process.argv[2];
const rd=a=>JSON.parse(a.trim()[0]==='{'?a:fs.readFileSync(a,'utf8'));const o=rd(process.argv[3]||'{}');if(process.argv[4])Object.assign(o,rd(process.argv[4]));
if(o.eachFile)o.each=fs.readFileSync(path.join(__dirname,o.eachFile),'utf8');if(o.dry)o.audio=false;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:o.w||854,height:o.h||394},deviceScaleFactor:1,hasTouch:!!o.touch,isMobile:!!o.touch});const p=await ctx.newPage();
p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(2)});p.on('console',m=>{if(m.type()==='log')console.log(m.text());if(m.type()==='error')console.log('CERR',m.text().slice(0,300))});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+(o.page||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
const fps=o.fps||30,sub=Math.round(60/fps),total=Math.round((o.secs||5)*fps);
const info=await p.evaluate(async o=>{const G=window.__G,nat=Math.random,natST=window.setTimeout.bind(window);let rs=nat;
  if(o.seed){let s=o.seed>>>0;rs=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  const sim=window.__sim=fn=>{Math.random=rs;try{return fn()}finally{Math.random=nat}},own=fn=>{const m=Math.random;Math.random=nat;try{return fn()}finally{Math.random=m}};
  sim(()=>{if(o.seed)G.reset();document.getElementById('start').classList.remove('on');G.RACE.wait=false;if(o.cd!=null)G.RACE.cd=o.cd;
    const rv=G.racers.find(r=>!r.me);G.st.ai=Object.assign({},rv.ai);
    if(o.warm){window.__auto=true;let k=0;while(!(G.st.lap===o.warm.lap&&G.st.idx>=o.warm.idx&&G.st.idx<o.warm.idx+200)&&k<60*200){G.step(1/60);k++}window.__auto=false;G.RACE.shownLap=G.st.lap}});
  const AF=Object.getPrototypeOf(async function(){}).constructor;window.__each=o.each?new Function('G','f','t',o.each):null;if(o.pre)await (new AF('G',o.pre))(G);
  window.__f=0;window.__f0=0;window.__sa=0;window.__ev=[];let pv={hit:0,air:false,boost:0,dDir:0,stun:0,lvl:0},airT=0;
  window.__lg=()=>{const st=G.st,f=window.__f-window.__f0,L=(k,x)=>window.__ev.push((f/60).toFixed(2)+'s i'+st.idx+' '+k+(x?' '+x:''));
    if(st.hit>.28&&pv.hit<=.28)L('WALL','lat'+G.latOf(st).toFixed(1));if(st.stun>0&&pv.stun<=0)L('STUN',st.stunType);
    if(st.dDir&&!pv.dDir)L('drift on','dir'+st.dDir+' lat'+G.latOf(st).toFixed(1)+' v'+st.spd.toFixed(0));if(!st.dDir&&pv.dDir)L('drift off','lvl'+pv.lvl+' lat'+G.latOf(st).toFixed(1));
    if(st.boost>0&&pv.boost<=0)L('boost',st.boost.toFixed(2)+' '+st.bCol);if(st.air&&!pv.air)airT=0;if(st.air)airT+=1/60;if(!st.air&&pv.air&&airT>.15)L('land','air'+airT.toFixed(2)+' boost'+st.boost.toFixed(2));
    if(st.fin&&!pv.fin)L('FINISH','P'+st.place);if(f%(o.lg||60)===0)L('.','lat'+G.latOf(st).toFixed(1)+' v'+st.spd.toFixed(0)+' y'+st.y.toFixed(1)+' P'+st.place+(st.item?' item:'+st.item:'')+(st.roll>0?' rolling':''));
    pv={hit:st.hit||0,air:st.air,boost:st.boost,dDir:st.dDir,stun:st.stun,lvl:st.lvl||0,fin:st.fin}};
  // timers follow game time from here on (result card, fireworks, 'LOS!' fade), so the clip shows them when the game would
  {const Q=[];window.setTimeout=(fn,ms,...a)=>{Q.push([window.__f/60+(ms||0)/1000,fn,a]);return 0};window.__vt=()=>{const now=window.__f/60;for(let i=0;i<Q.length;i++){if(Q[i][0]<=now){const q=Q.splice(i,1)[0];i--;try{q[1](...q[2])}catch(e){}}}}}
  window.__one=()=>sim(()=>{window.__vt();if(window.__each)window.__each(G,window.__f,window.__f/60);G.step(1/60);window.__f++;window.__lg()});
  if(o.skip){for(let k=0;k<o.skip*60;k++)window.__one();window.__f0=window.__f;window.__ev.push('--- recording starts ---')}
  if(o.audio!==false){const sr=44100,ac=new OfflineAudioContext(2,Math.ceil(sr*((o.secs||5)+.5)),sr);const E=G.makeEngine(ac,ac.destination),X=G.makeSfx(ac,ac.destination);await new Promise(r=>natST(r,500));
    const get=async(n,ext)=>ac.decodeAudioData(await (await fetch('assets/sfx/'+n+'.'+ext)).arrayBuffer());
    try{const [idle,mid,high]=await Promise.all(['idle2','mid2','high2'].map(n=>get('engine_'+n,'wav')));E.useSamples({idle,mid,high})}catch(e){console.log('engine samples missing')}
    const EL={};for(const n of ['turbo','pickup','lock','tick','pad','boom','hit','throw','splat','zap','clang','land','shield','launch','pop','bump','finish','cd3','cd2','cd1','cdgo']){try{EL[n]=await get(n,'mp3');X.SB[n]=EL[n]}catch(e){}}
    try{const mb=await get('music_race','mp3'),s=ac.createBufferSource(),g=ac.createGain();g.gain.value=o.music==null?.13:o.music;s.buffer=mb;s.loop=true;s.connect(g);g.connect(ac.destination);s.start(0,(G.RACE.t||0)%mb.duration)}catch(e){}
    const T=()=>(window.__f-window.__f0)/60;window.__ac=ac;window.__E=E;window.__X=X;
    window.__sfxTap=(n,a)=>own(()=>{try{X[n](T(),...a)}catch(e){}});window.__elTap=(n,v)=>own(()=>{if(!EL[n])return false;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=EL[n];g.gain.value=v;s.connect(g);g.connect(ac.destination);s.start(T());return true});
    window.__beepTap=(f,d,v)=>own(()=>E.beep(T(),f,d,v))}
  window.__norender=!!o.dry;return{lap:G.st.lap,idx:G.st.idx,t:+G.RACE.t.toFixed(1),place:G.st.place}},o);
console.log('start',JSON.stringify(info));const t0=Date.now();
if(o.dry){await p.evaluate(n=>{for(let k=0;k<n;k++)window.__one()},total*sub)}
else for(let f=1;f<=total;f++){
  await p.evaluate(({sub})=>{const G=window.__G;for(let k=0;k<sub;k++){window.__one();window.__sa+=1/60;if(window.__ac&&window.__f%3===0){G.sound(window.__sa,(window.__f-window.__f0)/60,window.__E,window.__X);window.__sa=0}}G.render(sub/60,G.RACE.t)},{sub});
  await p.screenshot({path:out+'/f_'+String(f).padStart(5,'0')+'.jpg',type:'jpeg',quality:o.q||90});
  if(f%150===0)console.log('frame',f,'/',total,Math.round((Date.now()-t0)/1000)+'s')}
const ev=await p.evaluate(()=>{const st=window.__G.st;return{end:{lap:st.lap,idx:st.idx,place:st.place,fin:!!st.fin},ev:window.__ev}});
fs.writeFileSync(out+'/events.txt',JSON.stringify(ev.end)+'\n'+ev.ev.join('\n')+'\n');console.log('end',JSON.stringify(ev.end));if(o.dry||o.showEv)console.log(ev.ev.join('\n'));
if(o.post){const r=await p.evaluate(async o=>{const AF=Object.getPrototypeOf(async function(){}).constructor;return await (new AF('G',o.post))(window.__G)},o);if(r!==undefined)console.log(typeof r==='string'?r:JSON.stringify(r))}
if(o.audio!==false){const b64=await p.evaluate(async()=>{const buf=await window.__ac.startRendering();const L=buf.getChannelData(0),R=buf.getChannelData(1),n=L.length,i16=new Int16Array(n*2);let pk=0;for(let i=0;i<n;i++){pk=Math.max(pk,Math.abs(L[i]),Math.abs(R[i]))}const g=pk>.98?.98/pk:1;
   for(let i=0;i<n;i++){i16[i*2]=Math.max(-32767,Math.min(32767,Math.round(L[i]*g*32767)));i16[i*2+1]=Math.max(-32767,Math.min(32767,Math.round(R[i]*g*32767)))}
   const u8=new Uint8Array(i16.buffer);let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return JSON.stringify({pk,b:btoa(s)})});
  const {pk,b:data}=JSON.parse(b64);const pcm=Buffer.from(data,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(176400,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
  fs.writeFileSync(out+'/audio.wav',Buffer.concat([h,pcm]));console.log('audio peak',pk.toFixed(2))}
console.log('frames',total,'in',Math.round((Date.now()-t0)/1000)+'s');await b.close()})();
