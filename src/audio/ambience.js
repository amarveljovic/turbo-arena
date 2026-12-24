// ---------- the sound of a place: wind on open heights, little crystal bells in a cave (own synthesis, no files) ----------
// TRACK.wind(i) and TRACK.chimes(i) say how much of it there is at point i (0..1).
const AMBIENCE = { wind: null, echo: null, next: 0 };
// C major without the half tones: any two of them sound good together
const CHIME_NOTES = [1047, 1175, 1319, 1568, 1760, 2093, 2349];

function windVoice(ctx, out) {
  const seconds = 3;
  const noise = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = noise.getChannelData(0);
  let slow = 0;
  for (let i = 0; i < data.length; i++) {
    slow += (Math.random() * 2 - 1 - slow) * 0.06;
    data[i] = slow * 3 * Math.min(1, i / 2000, (data.length - i) / 2000);
  }
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'bandpass';
  f.Q.value = 1.6;
  f.frequency.value = 420;
  g.gain.value = 0;
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start();
  return { f, g };
}
function echoRoom(ctx, out) {
  const d = ctx.createDelay(1);
  const back = ctx.createGain();
  d.delayTime.value = 0.27;
  back.gain.value = 0.42;
  d.connect(back);
  back.connect(d);
  d.connect(out);
  return d;
}

function chime(ctx, t, loud) {
  const f = CHIME_NOTES[(dice() * CHIME_NOTES.length) | 0];
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(loud, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0004, t + 1.5);
  for (const [times, share] of [
    [1, 1],
    [2.76, 0.28]
  ]) {
    const o = ctx.createOscillator();
    const part = ctx.createGain();
    part.gain.value = share;
    o.frequency.value = f * times;
    o.connect(part);
    part.connect(g);
    o.start(t);
    o.stop(t + 1.6);
  }
  if (pan) {
    pan.pan.value = dice() * 1.6 - 0.8;
    g.connect(pan);
    pan.connect(ctx.destination);
  } else {
    g.connect(ctx.destination);
  }
  g.connect(AMBIENCE.echo);
}

function ambience(t) {
  const quiet = muted || PAUSED;
  const A = AMBIENCE;
  if (!A.wind) {
    A.wind = windVoice(AC, AC.destination);
    A.echo = echoRoom(AC, AC.destination);
  }
  const gust = 0.75 + 0.25 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
  A.wind.g.gain.setTargetAtTime(
    quiet ? 0 : TRACK.wind(st.idx) * (0.1 + 0.14 * Math.min(1, st.spd / MAX)) * gust,
    t,
    0.5
  );
  A.wind.f.frequency.setTargetAtTime(320 + 260 * gust, t, 0.4);
  const share = quiet ? 0 : TRACK.chimes(st.idx);
  if (share > 0 && t >= A.next) {
    chime(AC, t + 0.02, 0.035 * share);
    A.next = t + (0.25 + dice() * 0.9) / share;
  }
}
