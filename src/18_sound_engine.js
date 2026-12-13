// ---------- sound: a small single-cylinder engine built from firing pulses (no steady oscillator tone) ----------
// Two seamless loops are rendered once at start (low and high base speed). Each loop is a train of short combustion pops
// through exhaust resonances; pulse strength and timing vary slightly, so it never sounds like a pure tone.
// Playback speed follows the rpm, the two loops crossfade (so the exhaust colour never chipmunks), a low-pass follows the load.
function makeEngine(ctx,out){
  const sr=ctx.sampleRate;
  function bake(f0,seed,res){const P=48,n=Math.round(sr*P/f0),per=n/P,buf=ctx.createBuffer(1,n,sr),d=buf.getChannelData(0),x=new Float32Array(n*2);let s=seed;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
    const len=Math.round(sr*.014);
    for(let k=0;k<P;k++){const off=Math.round(k*per+(rn()-.5)*per*.07),a=.78+rn()*.4,tau=sr*(.0018+rn()*.0012),pulse=new Float32Array(len);for(let j=0;j<len;j++)pulse[j]=a*Math.exp(-j/tau)*((rn()*2-1)*.6+(j<sr*.0007?1.2:0));
      for(const base of[0,n])for(let j=0;j<len;j++){const i=(base+off+j)%(2*n);x[i]+=pulse[j]}}
    const bq=(f,q)=>{const w=2*Math.PI*f/sr,al=Math.sin(w)/(2*q),c=Math.cos(w),a0=1+al;return{b0:al/a0,b2:-al/a0,a1:-2*c/a0,a2:(1-al)/a0,x1:0,x2:0,y1:0,y2:0}};
    const run=(F,v)=>{const y=F.b0*v+F.b2*F.x2-F.a1*F.y1-F.a2*F.y2;F.x2=F.x1;F.x1=v;F.y2=F.y1;F.y1=y;return y};
    const fs=res.map(([f,q,g])=>[bq(f,q),g]);let hp=0,prev=0;
    for(let pass=0;pass<2;pass++)for(let i=0;i<2*n;i++){const v=x[i];let y=0;for(const [F,g] of fs)y+=run(F,v)*g;hp=.994*(hp+y-prev);prev=y;if(pass===1&&i>=n)d[i-n]=hp}
    let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));for(let i=0;i<n;i++)d[i]/=m||1;return buf}
  const LOW=bake(22,7,[[210,2.4,1],[640,3.2,.55],[1550,4,.16]]),HIGH=bake(46,11,[[250,2.2,1],[760,3,.6],[1900,4,.2]]);
  const master=ctx.createGain();master.gain.value=0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=2.5;comp.attack.value=.01;comp.release.value=.2;
  // low cut removes the boom on phone speakers and in headphones; a gentle dip at the harsh 2.5 kHz region
  const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=105;hp.Q.value=.6;const dip=ctx.createBiquadFilter();dip.type='peaking';dip.frequency.value=2600;dip.Q.value=1.2;dip.gain.value=-5;
  master.connect(hp);hp.connect(dip);dip.connect(comp);comp.connect(out);
  // tunnel: a short slap-back from the workshop walls
  const dl=ctx.createDelay(.3);dl.delayTime.value=.075;const fb=ctx.createGain();fb.gain.value=.28;const wet=ctx.createGain();wet.gain.value=0;dip.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(comp);
  function voice(dest){const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.Q.value=.5;lp.frequency.value=1200;const gl=ctx.createGain(),gh=ctx.createGain(),vg=ctx.createGain();vg.gain.value=0;
    const a=ctx.createBufferSource(),b=ctx.createBufferSource();a.buffer=LOW;b.buffer=HIGH;a.loop=b.loop=true;b.loopStart=0;a.connect(gl);b.connect(gh);gl.connect(lp);gh.connect(lp);lp.connect(vg);vg.connect(dest);a.start();b.start(ctx.currentTime+.37);
    return{stop(t){vg.gain.setTargetAtTime(0,t,.05);a.stop(t+.4);b.stop(t+.4)},set(t,f,load,gain,tc=.06){const x=Math.max(0,Math.min(1,(f-22)/(46-22)));a.playbackRate.setTargetAtTime(f/22,t,tc);b.playbackRate.setTargetAtTime(f/46,t,tc);gl.gain.setTargetAtTime(Math.cos(x*Math.PI/2),t,tc);gh.gain.setTargetAtTime(Math.sin(x*Math.PI/2),t,tc);
      lp.frequency.setTargetAtTime(700+2300*load+f*12,t,.05);vg.gain.setTargetAtTime(gain,t,.07)}}}
  // recorded engine (ElevenLabs, three seamless loops: idle / mid / high rpm): crossfaded by rpm, gently pitched, same filters as above
  function voiceS(dest,L){const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.Q.value=.5;lp.frequency.value=1500;const vg=ctx.createGain();vg.gain.value=0;lp.connect(vg);vg.connect(dest);
    const src=[L.idle,L.mid,L.high].map((b,i)=>{const s=ctx.createBufferSource(),g=ctx.createGain();g.gain.value=0;s.buffer=b;s.loop=true;s.connect(g);g.connect(lp);s.start(ctx.currentTime+i*.61);return{s,g}});
    const cl=v=>Math.max(0,Math.min(1,v));
    return{stop(t){vg.gain.setTargetAtTime(0,t,.05);src.forEach(o=>o.s.stop(t+.4))},
      set(t,f,load,gain,tc=.06){const r=(f-15)/40;
        const w=[cl(1-(r-.12)/.3),cl(Math.min((r-.1)/.3,1-(r-.62)/.3)),cl((r-.55)/.35)],n=Math.hypot(...w)||1;
        const rate=[.9+r*.8,.78+r*.5,.72+r*.38];
        src.forEach((o,i)=>{o.s.playbackRate.setTargetAtTime(rate[i],t,tc);o.g.gain.setTargetAtTime(w[i]/n,t,tc)});
        lp.frequency.setTargetAtTime(900+2600*load+f*14,t,.05);vg.gain.setTargetAtTime(gain*.8*VOL.eng,t,.07)}}}
  let me=voice(master);
  const rp=ctx.createStereoPanner?ctx.createStereoPanner():null,rg=ctx.createGain();rg.gain.value=1;if(rp){rg.connect(rp);rp.connect(master)}else rg.connect(master);let riv=voice(rg);
  // one-shot whoosh source buffer (made once)
  const nb=ctx.createBuffer(1,ctx.sampleRate*1.2,ctx.sampleRate),nd=nb.getChannelData(0);let b0=0;for(let i=0;i<nd.length;i++){b0=.97*b0+.03*(Math.random()*2-1);nd[i]=(Math.random()*2-1)*.5+b0*3}
  let rpm=.12,load=0,wob=0,cru=0;
  return{rpm:()=>rpm,
    useSamples(L){const t=ctx.currentTime;me.stop(t);riv.stop(t);me=voiceS(master,L);riv=voiceS(rg,L)},
    // throttle: gas held; spdF: speed / top speed; rpm follows the bike (it never jumps), load answers the throttle at once
    update(t,dt,throttle,spdF,boosting,on,duck=1,echo=0){
      const target=throttle?Math.min(1.06,.2+.8*spdF+(boosting?.06:0)):Math.max(.12,spdF*.86);
      rpm+=(target-rpm)*Math.min(1,dt*(target>rpm?(throttle?4.2:2.2):1.6));
      load+=((throttle?(boosting?1.15:1):.12)-load)*Math.min(1,dt*(throttle?11:9));
      // steady cruising: after ~1.5 s at constant speed the engine settles back (quieter, softer), so it never drones; any change of throttle or a boost brings it straight back
      cru=throttle&&!boosting&&Math.abs(target-rpm)<.035?Math.min(1,cru+dt/1.6):Math.max(0,cru-dt*5);
      wob+=dt;const f=(15+rpm*40)*(1+Math.sin(wob*1.7)*.011+Math.sin(wob*.43)*.013+Math.sin(wob*.19)*.008);
      const g=on?(.36+.5*load)*(.6+.4*Math.min(1,rpm*1.4))*duck*(1-.34*cru):0;me.set(t,f,load*(1-.3*cru),g);
      master.gain.setTargetAtTime(on?.34:0,t,.1);wet.gain.setTargetAtTime(echo*.32,t,.25)},
    // the nearest rival: heard only when close, panned to its side, quieter than your own engine
    rival(t,on,v,pan,spdF,boosting,pitch=1.03){const f=15+(.2+.8*Math.min(1.1,spdF))*40;riv.set(t,f*pitch,.7,on?v*v*.32:0,.1);if(rp)rp.pan.setTargetAtTime(pan*.8,t,.1)},
    whoosh(t){const s=ctx.createBufferSource();s.buffer=nb;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.1;bp.frequency.setValueAtTime(320,t);bp.frequency.exponentialRampToValueAtTime(1800,t+.25);bp.frequency.exponentialRampToValueAtTime(600,t+.8);
      const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.28,t+.06);g.gain.setTargetAtTime(0,t+.25,.16);s.connect(bp);bp.connect(g);g.connect(out);s.start(t);s.stop(t+1.2)},
    beep(t,f,d=.12,v=.05){const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.setTargetAtTime(0,t+d*.5,d*.3);o.connect(g);g.connect(out);o.start(t);o.stop(t+d*3)}}}

let AC=null,ENG=null,muted=false;
// v21.6: separate volume for music and engine (pause menu sliders), saved
const VOL={mus:1,eng:1};try{Object.assign(VOL,JSON.parse(localStorage.getItem('turboArenaVol')||'{}'))}catch(e){}
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});ENG=makeEngine(AC,AC.destination);SFX=makeSfx(AC,AC.destination);loadEL()}catch(e){AC=null}}
// ---------- recorded sounds made with ElevenLabs (files in assets/sfx, see AUDIO_QUELLEN.md); the synth above stays as fallback ----------
const ELS={},MUS={g:null,s:null,mg:null,ms:null};
const elGet=(n,ext='mp3')=>fetch('assets/sfx/'+n+'.'+ext+'?v='+BUILD).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no)));
function loadEL(){
  Promise.all(['idle','mid','high'].map(n=>elGet('engine_'+n))).then(([idle,mid,high])=>ENG.useSamples({idle,mid,high})).catch(()=>{});
  ['turbo','pickup','lock','tick','pad','boom','hit','throw','splat','zap','clang','land','shield','launch','pop','bump','finish','cd3','cd2','cd1','cdgo'].forEach(n=>elGet(n).then(b=>{ELS[n]=b;if(SFX)SFX.SB[n]=b}).catch(()=>{}));
  const loop=(n,k)=>elGet(n).then(b=>{const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=0;s.buffer=b;s.loop=true;s.connect(g);g.connect(AC.destination);s.start();MUS[k+'g']=g;MUS[k+'s']=s}).catch(()=>{});
  loop('music_race','');loop('music_menu','m')}
// plays a recorded one-shot; false if it is not loaded (yet)
function elPlay(n,v=.7){if(!AC||muted||!ELS[n])return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=ELS[n];g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();return true}
const beep=(f,d,v)=>{if(AC&&!muted)ENG.beep(AC.currentTime,f,d,v)};
$('mute').addEventListener('click',()=>{muted=!muted;$('mute').textContent=muted?'AUS':'TON';audio()});
