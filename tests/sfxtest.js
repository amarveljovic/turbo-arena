// renders the six turbo cues and the coasting sound through the game's own sound code (offline) and
// runs a short autopilot drive with a real AudioContext to catch runtime errors in sound()
//   node sfxtest.js <outDir> [page]
const {chromium}=require('playwright');const fs=require('fs');const out=process.argv[2]||'/tmp/out/sfx';fs.mkdirSync(out,{recursive:true});
const wav=(data,file)=>{const n=data.length,w=Buffer.alloc(44+n*2);w.write('RIFF',0);w.writeUInt32LE(36+n*2,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(44100,24);w.writeUInt32LE(88200,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)w.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(data[i]*32767))),44+i*2);fs.writeFileSync(file,w)};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await (await b.newContext({viewport:{width:640,height:295}})).newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__auto=true});
await p.goto('http://localhost:8765/'+(process.argv[3]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
// 1) six turbo cues, 2 s apart
const kinds=['d1','d2','d3','land','start','item'];
const a=await p.evaluate(async kinds=>{const G=window.__G,sr=44100,T=kinds.length*2+.5,ctx=new OfflineAudioContext(1,sr*T,sr);const X=G.makeSfx(ctx,ctx.destination);
 await new Promise(r=>setTimeout(r,600));X.SB.turbo=await ctx.decodeAudioData(await (await fetch('assets/sfx/turbo.mp3')).arrayBuffer());
 kinds.forEach((k,i)=>X.turbo(.1+i*2,k));const buf=await ctx.startRendering();return Array.from(buf.getChannelData(0))},kinds);
wav(a,out+'/turbo_arten.wav');
// 2) coasting: 3 s full speed with gas (silent), lift for 4 s while the speed drops, gas again
const c=await p.evaluate(async()=>{const G=window.__G,sr=44100,T=9,ctx=new OfflineAudioContext(1,sr*T,sr);const X=G.makeSfx(ctx,ctx.destination);
 let sp=1;for(let t=0;t<T;t+=.05){const gas=t<2||t>6;if(!gas)sp=Math.max(0,sp-.16*.05);else sp=Math.min(1,sp+.3*.05);X.coast(t,gas?0:sp,sp)}
 const buf=await ctx.startRendering();return Array.from(buf.getChannelData(0))});
wav(c,out+'/ausrollen.wav');
// 3) live context: start audio like the game does, drive 20 s on autopilot with sound() every 3rd step, fire every turbo cue once
const live=await p.evaluate(async kinds=>{const G=window.__G;G.audio();await new Promise(r=>setTimeout(r,2500));const AC=G.AC;if(!AC)return{err:'no AudioContext'};
 G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);let acc=0,n=0,calls=0;for(let i=0;i<1500;i++){G.step(1/60);acc+=1/60;if(++n%3===0){G.sound(acc);acc=0;calls++}if(i%150===149)G.sfx('turbo',kinds[(i/150|0)%6])}
 return{state:AC.state,calls,els:Object.keys(G.ELS).length,sb:Object.keys(G.SFX.SB).length,coast:!!G.SFX.coN,idx:G.st.idx,go:G.RACE.go}},kinds);
console.log(JSON.stringify(live),'errors',errs.length);await b.close();process.exit(errs.length?2:0)})();
