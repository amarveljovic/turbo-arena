// ---------- sound: arcade kart engine (synth, see voice() below), whoosh and beeps ----------
function makeEngine(ctx, out) {
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 2.5;
  comp.attack.value = 0.01;
  comp.release.value = 0.2;
  // low cut removes the boom on phone speakers and in headphones; a gentle dip at the harsh 2.5 kHz region
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 105;
  hp.Q.value = 0.6;
  const dip = ctx.createBiquadFilter();
  dip.type = 'peaking';
  dip.frequency.value = 2600;
  dip.Q.value = 1.2;
  dip.gain.value = -5;
  master.connect(hp);
  hp.connect(dip);
  dip.connect(comp);
  comp.connect(out);
  // tunnel: a short slap-back from the workshop walls
  const dl = ctx.createDelay(0.3);
  dl.delayTime.value = 0.075;
  const fb = ctx.createGain();
  fb.gain.value = 0.28;
  const wet = ctx.createGain();
  wet.gain.value = 0;
  dip.connect(dl);
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(comp);
  // v21.7: bright arcade kart engine: two slightly detuned saw waves + a triangle one octave down, through a lowpass
  // that opens with load. pitch follows rpm (110 .. 420 Hz), the detune gives the typical buzz; no bass, so it never
  // drones.
  function voice(dest) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2.2;
    lp.frequency.value = 1500;
    const vg = ctx.createGain();
    vg.gain.value = 0;
    lp.connect(vg);
    vg.connect(dest);
    const mk = (type, g) => {
      const o = ctx.createOscillator();
      const n = ctx.createGain();
      o.type = type;
      n.gain.value = g;
      o.connect(n);
      n.connect(lp);
      o.start();
      return o;
    };
    const o1 = mk('sawtooth', 0.5);
    const o2 = mk('sawtooth', 0.4);
    const o3 = mk('triangle', 0.35);
    return {
      stop(t) {
        vg.gain.setTargetAtTime(0, t, 0.05);
        [o1, o2, o3].forEach(o => o.stop(t + 0.4));
      },
      set(t, f, load, gain, tc = 0.06) {
        const b = 110 + (f - 15) * 7.7;
        o1.frequency.setTargetAtTime(b, t, tc);
        o2.frequency.setTargetAtTime(b * 1.011, t, tc);
        o3.frequency.setTargetAtTime(b / 2, t, tc);
        lp.frequency.setTargetAtTime(900 + 2400 * load + f * 30, t, 0.05);
        vg.gain.setTargetAtTime(gain * 0.5 * VOL.eng, t, 0.07);
      }
    };
  }
  let me = voice(master);
  const rp = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const rg = ctx.createGain();
  rg.gain.value = 1;
  if (rp) {
    rg.connect(rp);
    rp.connect(master);
  } else {
    rg.connect(master);
  }
  let riv = voice(rg);
  // one-shot whoosh source buffer (made once)
  const nb = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  let b0 = 0;
  for (let i = 0; i < nd.length; i++) {
    b0 = 0.97 * b0 + 0.03 * (Math.random() * 2 - 1);
    nd[i] = (Math.random() * 2 - 1) * 0.5 + b0 * 3;
  }
  let rpm = 0.12;
  let load = 0;
  let wob = 0;
  let cru = 0;
  return {
    rpm: () => rpm,
    // throttle: gas held; spdF: speed / top speed; rpm follows the bike (it never jumps), load answers the throttle at
    // once
    update(t, dt, throttle, spdF, boosting, on, duck = 1, echo = 0) {
      const target = throttle ? Math.min(1.06, 0.2 + 0.8 * spdF + (boosting ? 0.06 : 0)) : Math.max(0.12, spdF * 0.86);
      rpm += (target - rpm) * Math.min(1, dt * (target > rpm ? (throttle ? 4.2 : 2.2) : 1.6));
      load += ((throttle ? (boosting ? 1.15 : 1) : 0.12) - load) * Math.min(1, dt * (throttle ? 11 : 9));
      // steady cruising: after ~1.5 s at constant speed the engine settles back (quieter, softer), so it never drones;
      // any change of throttle or a boost brings it straight back
      cru =
        throttle && !boosting && Math.abs(target - rpm) < 0.035
          ? Math.min(1, cru + dt / 1.6)
          : Math.max(0, cru - dt * 5);
      wob += dt;
      const f =
        (15 + rpm * 40) *
        (1 + Math.sin(wob * 1.7) * 0.011 + Math.sin(wob * 0.43) * 0.013 + Math.sin(wob * 0.19) * 0.008);
      const g = on ? (0.36 + 0.5 * load) * (0.6 + 0.4 * Math.min(1, rpm * 1.4)) * duck * (1 - 0.34 * cru) : 0;
      me.set(t, f, load * (1 - 0.3 * cru), g);
      master.gain.setTargetAtTime(on ? 0.34 : 0, t, 0.1);
      wet.gain.setTargetAtTime(echo * 0.32, t, 0.25);
    },
    // the nearest rival: heard only when close, panned to its side, quieter than your own engine
    rival(t, on, v, pan, spdF, boosting, pitch = 1.03) {
      const f = 15 + (0.2 + 0.8 * Math.min(1.1, spdF)) * 40;
      riv.set(t, f * pitch, 0.7, on ? v * v * 0.32 : 0, 0.1);
      if (rp) rp.pan.setTargetAtTime(pan * 0.8, t, 0.1);
    },
    whoosh(t) {
      const s = ctx.createBufferSource();
      s.buffer = nb;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(320, t);
      bp.frequency.exponentialRampToValueAtTime(1800, t + 0.25);
      bp.frequency.exponentialRampToValueAtTime(600, t + 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.06);
      g.gain.setTargetAtTime(0, t + 0.25, 0.16);
      s.connect(bp);
      bp.connect(g);
      g.connect(out);
      s.start(t);
      s.stop(t + 1.2);
    },
    beep(t, f, d = 0.12, v = 0.05) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.01);
      g.gain.setTargetAtTime(0, t + d * 0.5, d * 0.3);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + d * 3);
    }
  };
}

let AC = null;
let ENG = null;
let muted = false;
// v21.6: separate volume for music and engine (pause menu sliders), saved
const VOL = { mus: 1, eng: 1 };
try {
  Object.assign(VOL, JSON.parse(localStorage.getItem('turboArenaVol') || '{}'));
} catch (e) {}
function audio() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    ENG = makeEngine(AC, AC.destination);
    SFX = makeSfx(AC, AC.destination);
    loadEL();
  } catch (e) {
    AC = null;
  }
}
// ---------- recorded sounds made with ElevenLabs (files in assets/sfx, see AUDIO_QUELLEN.md); the synth above stays as
// fallback ----------
const ELS = {};
const MUS = { g: null, s: null, mg: null, ms: null };
const elGet = (n, ext = 'mp3') =>
  fetch('assets/sfx/' + n + '.' + ext + '?v=' + BUILD)
    .then(r => {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    })
    .then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no)));
function loadEL() {
  [
    'turbo',
    'pickup',
    'lock',
    'tick',
    'pad',
    'boom',
    'hit',
    'throw',
    'splat',
    'zap',
    'clang',
    'land',
    'shield',
    'launch',
    'pop',
    'bump',
    'finish',
    'cd3',
    'cd2',
    'cd1',
    'cdgo'
  ].forEach(n =>
    elGet(n)
      .then(b => {
        ELS[n] = b;
        if (SFX) SFX.SB[n] = b;
      })
      .catch(() => {})
  );
  const loop = (n, k, part) =>
    elGet(n)
      .then(b => {
        const s = AC.createBufferSource();
        const g = AC.createGain();
        g.gain.value = 0;
        s.buffer = b;
        s.loop = true;
        if (part) [s.loopStart, s.loopEnd] = part;
        s.connect(g);
        g.connect(AC.destination);
        s.start(0, part ? part[0] : 0);
        MUS[k + 'g'] = g;
        MUS[k + 's'] = s;
      })
      .catch(() => {});
  loop(TRACK.music.file, '', TRACK.music.loop);
  loop('music_menu', 'm');
}
// plays a recorded one-shot; false if it is not loaded (yet)
function elPlay(n, v = 0.7) {
  if (!AC || muted || !ELS[n]) return false;
  const s = AC.createBufferSource();
  const g = AC.createGain();
  s.buffer = ELS[n];
  g.gain.value = v;
  s.connect(g);
  g.connect(AC.destination);
  s.start();
  return true;
}
const beep = (f, d, v) => {
  if (AC && !muted) ENG.beep(AC.currentTime, f, d, v);
};
function setMuted(on) {
  muted = on;
  $('mute').classList.toggle('off', on);
  $('pSound').textContent = on ? 'Ton: aus' : 'Ton: an';
  audio();
}
for (const id of ['mute', 'pSound']) $(id).addEventListener('click', () => setMuted(!muted));
