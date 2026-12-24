// ---------- sound effects for items (own synthesis) ----------
function makeSfx(ctx, out) {
  const g0 = ctx.createGain();
  g0.gain.value = 0.9;
  g0.connect(out);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const tone = (t, f, d, v, type = 'triangle', f2) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    o.connect(g);
    g.connect(g0);
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const noise = (t, d, v, ftype, f, f2, q = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    const bf = ctx.createBiquadFilter();
    bf.type = ftype;
    bf.Q.value = q;
    bf.frequency.setValueAtTime(f, t);
    if (f2) bf.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    s.connect(bf);
    bf.connect(g);
    g.connect(g0);
    s.start(t);
    s.stop(t + d + 0.05);
  };
  let warnG = null;
  const SB = {};
  for (const k in SFXDATA) {
    try {
      const bin = atob(SFXDATA[k]);
      const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      ctx
        .decodeAudioData(u.buffer)
        .then(b => {
          if (!ELS[k]) SB[k] = b;
        })
        .catch(() => {});
    } catch (e) {}
  }
  const play = (k, t, v = 0.6, rate = 1) => {
    if (!SB[k]) return false;
    const s = ctx.createBufferSource();
    s.buffer = SB[k];
    s.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = v;
    s.connect(g);
    g.connect(g0);
    s.start(t);
    return true;
  };
  // tyre scrub while drifting: filtered noise, brighter with each drift-turbo stage
  const cr = ctx.createBufferSource();
  cr.buffer = nb;
  cr.loop = true;
  cr.playbackRate.value = 0.5;
  const crF = ctx.createBiquadFilter();
  crF.type = 'bandpass';
  crF.Q.value = 0.7;
  crF.frequency.value = 900;
  const crG = ctx.createGain();
  crG.gain.value = 0;
  cr.connect(crF);
  crF.connect(crG);
  crG.connect(g0);
  cr.start();
  const sk = ctx.createBufferSource();
  sk.buffer = nb;
  sk.loop = true;
  const skF = ctx.createBiquadFilter();
  skF.type = 'bandpass';
  skF.Q.value = 2.2;
  skF.frequency.value = 900;
  const skG = ctx.createGain();
  skG.gain.value = 0;
  sk.connect(skF);
  skF.connect(skG);
  skG.connect(g0);
  sk.start();
  return {
    SB,
    skid(t, on, lvl, mute, kn = 0, tone = 1) {
      if (on && !this.skOn) {
        this.skAcc = 0.35;
      }
      this.skOn = !!on;
      if (this.skAcc > 0) this.skAcc -= 0.016;
      const lvlUp = lvl !== this.skL;
      this.skL = lvl;
      if (on && lvlUp && lvl) this.skAcc = 0.25;
      skG.gain.setTargetAtTime(
        mute ? 0 : on * (0.008 + 0.004 * kn + (this.skAcc > 0 ? (0.03 * this.skAcc) / 0.35 : 0)),
        t,
        0.05
      );
      skF.frequency.setTargetAtTime((700 + lvl * 260 + kn * 200) * tone, t, 0.06);
    },
    crowd(t, v) {
      crG.gain.setTargetAtTime(v * 0.028, t, 0.6);
      crF.frequency.setTargetAtTime(900 + Math.sin(t * 0.7) * 120, t, 0.3);
    },
    bell(t, v) {
      [
        [1, 1],
        [2.0, 0.5],
        [2.38, 0.42],
        [3.0, 0.25],
        [4.16, 0.18],
        [5.43, 0.1]
      ].forEach(([m, a]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = 196 * m;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.07 * a * v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 2.6 / m + 0.4);
        o.connect(g);
        g.connect(g0);
        o.start(t);
        o.stop(t + 3.2);
      });
    },
    wbeep(t, type, tti, hw) {
      // own warning tone per incoming item: pitch, waveform and the interval of the second note
      const close = tti <= hw;
      const [f0, wv, iv] = {
        drone: [980, 'sawtooth', 1.33],
        rball: [1250, 'square', 1.5],
        beetle: [560, 'sawtooth', 1.26],
        hook: [700, 'triangle', 0.75],
        curse: [330, 'sine', 1.19]
      }[type] || [820, 'square', 1.5];
      const f = f0 * (close ? 1.35 : 1);
      tone(t, f, 0.07, close ? 0.11 : 0.08, wv);
      tone(t + 0.035, f * iv, 0.05, close ? 0.07 : 0.05, wv);
    },
    pad(t) {
      if (!play('pad', t, 0.4)) tone(t, 400, 0.3, 0.1, 'sawtooth', 1400);
    },
    land(t) {
      if (!play('land', t, 0.6)) tone(t, 120, 0.15, 0.15, 'sine', 60);
    },
    pop(t) {
      if (!play('pop', t, 0.55)) noise(t, 0.12, 0.2, 'bandpass', 1800);
    },
    bump(t) {
      if (!play('bump', t, 0.6)) tone(t, 300, 0.12, 0.1, 'sine', 180);
    },
    pickup(t) {
      if (!play('pickup', t, 0.55)) {
        [988, 1319, 1760, 2349].forEach((f, i) => tone(t + i * 0.045, f, 0.16, 0.09));
        noise(t, 0.18, 0.05, 'highpass', 5000);
      }
    },
    tick(t) {
      if (!play('tick', t, 0.35)) tone(t, 2400, 0.03, 0.05, 'square');
    },
    // v18: the bell mechanism clicks before every swing (two dry ratchet clicks, the second with a low knock)
    ratchet(t, v = 1) {
      tone(t, 1700, 0.016, 0.05 * v, 'square');
      noise(t, 0.03, 0.05 * v, 'highpass', 3500);
      tone(t + 0.13, 1250, 0.02, 0.06 * v, 'square');
      tone(t + 0.13, 170, 0.08, 0.1 * v, 'triangle');
      noise(t + 0.13, 0.04, 0.06 * v, 'bandpass', 2200);
    },
    lock(t) {
      play('lock', t, 0.6);
      tone(t, 1200, 0.05, 0.06, 'square');
      tone(t + 0.03, 1568, 0.25, 0.08);
      tone(t + 0.03, 2093, 0.3, 0.05);
    },
    // every boost has its own signature between 600 Hz and 3 kHz (where phone speakers play; the recorded whoosh below
    // is mostly bass): drift turbo = one, two or three rising notes by stage with a longer air rush each, landing boost
    // = short bright double chirp, rocket start = low rising sweep with a thump, item capsule = long jet with two
    // detuned voices
    turbo(t, kind = 'd1') {
      const [rate, v] = {
        d1: [1, 0.3],
        d2: [1.14, 0.34],
        d3: [1.3, 0.38],
        land: [1.55, 0.2],
        start: [0.84, 0.4],
        item: [0.92, 0.4]
      }[kind] || [1, 0.34];
      if (!play('turbo', t, v, rate)) {
        tone(t, 180 * rate, 0.45, 0.12, 'sawtooth', 520 * rate);
        noise(t, 0.5, 0.2, 'bandpass', 600, 3000, 1.5);
      }
      if (kind === 'd1') {
        tone(t, 659, 0.32, 0.12);
        noise(t, 0.3, 0.07, 'bandpass', 900, 2200, 1.2);
      } else if (kind === 'd2') {
        tone(t, 659, 0.18, 0.12);
        tone(t + 0.1, 880, 0.4, 0.13);
        noise(t, 0.45, 0.09, 'bandpass', 900, 2800, 1.2);
      } else if (kind === 'd3') {
        tone(t, 659, 0.16, 0.12);
        tone(t + 0.09, 880, 0.16, 0.13);
        tone(t + 0.18, 1319, 0.55, 0.14);
        noise(t + 0.03, 0.95, 0.13, 'bandpass', 700, 3200, 1.1);
      } else if (kind === 'land') {
        tone(t, 1568, 0.09, 0.1);
        tone(t + 0.07, 2093, 0.22, 0.1);
        noise(t, 0.16, 0.08, 'highpass', 3500);
      } else if (kind === 'start') {
        tone(t, 150, 0.6, 0.14, 'sawtooth', 900);
        noise(t, 0.4, 0.18, 'lowpass', 1400, 300, 0.8);
        noise(t + 0.05, 0.5, 0.08, 'bandpass', 800, 2400, 1.3);
      } else if (kind === 'item') {
        tone(t, 440, 1.1, 0.07, 'sawtooth', 1320);
        tone(t, 443, 1.1, 0.07, 'sawtooth', 1333);
        noise(t + 0.04, 1.25, 0.14, 'bandpass', 500, 3000, 1.1);
      }
    },
    // coasting: air and tyre roll when the throttle is lifted at speed (this game has no brake pedal: lifting is the
    // braking)
    coast(t, v, sp) {
      if (!this.coN) {
        const s = ctx.createBufferSource();
        s.buffer = nb;
        s.loop = true;
        s.playbackRate.value = 0.7;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 0.6;
        f.frequency.value = 500;
        const g = ctx.createGain();
        g.gain.value = 0;
        s.connect(f);
        f.connect(g);
        g.connect(g0);
        s.start();
        this.coN = { f, g };
      }
      this.coN.g.gain.setTargetAtTime(v * 0.03, t, 0.12);
      this.coN.f.frequency.setTargetAtTime(300 + 700 * sp, t, 0.1);
    },
    shield(t) {
      if (play('shield', t, 0.5)) return;
      [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.03, f, 0.9, 0.05, 'sine'));
    },
    throwIt(t) {
      if (!play('throw', t, 0.55)) tone(t, 700, 0.18, 0.06, 'triangle', 300);
    },
    splat(t) {
      if (!play('splat', t, 0.6)) noise(t, 0.25, 0.25, 'lowpass', 900, 200);
    },
    boom(t) {
      if (!play('boom', t, 0.75)) {
        noise(t, 0.7, 0.6, 'lowpass', 1400, 90);
        tone(t, 90, 0.5, 0.25, 'sine', 40);
      }
    },
    fw(t, v = 1) {
      noise(t, 0.5, 0.16 * v, 'lowpass', 380, 70);
      tone(t, 64, 0.4, 0.09 * v, 'sine', 36);
      for (let k = 0; k < 6; k++)
        noise(t + 0.14 + k * 0.075 + (k % 3) * 0.02, 0.07, 0.022 * v, 'bandpass', 3200 + k * 260, 5200, 2);
    }, // far firework: soft thud, then a little crackle
    clang(t) {
      if (!play('clang', t, 0.7)) {
        [523, 1347, 2213, 3191, 4410].forEach((f, i) => tone(t, f, 0.9 - i * 0.12, 0.09 / (1 + i * 0.3), 'sine'));
        noise(t, 0.12, 0.25, 'highpass', 3000);
      }
    },
    zap(t) {
      if (play('zap', t, 0.6)) return;
      noise(t, 0.35, 0.35, 'highpass', 2500);
      [0, 0.06, 0.13].forEach(d => tone(t + d, 1800, 0.08, 0.07, 'sawtooth', 400));
    },
    launch(t) {
      if (play('launch', t, 0.55)) return;
      tone(t, 300, 0.6, 0.07, 'sawtooth', 1200);
      noise(t, 0.6, 0.12, 'bandpass', 800, 2400);
    },
    hit(t) {
      if (!play('hit', t, 0.7)) {
        tone(t, 160, 0.25, 0.2, 'square', 60);
        noise(t, 0.2, 0.2, 'lowpass', 700);
      }
    },
    swing(t) {
      noise(t, 0.25, 0.18, 'bandpass', 500, 2500, 2);
    },
    // v21.2: own sound per item use and per hit type (synth)
    use_gball(t) {
      tone(t, 500, 0.14, 0.1, 'triangle', 900);
      noise(t, 0.1, 0.12, 'bandpass', 1200, 2500, 2);
    },
    use_rball(t) {
      tone(t, 900, 0.3, 0.09, 'sawtooth', 300);
      tone(t + 0.05, 1300, 0.2, 0.05, 'square', 600);
    },
    use_oil(t) {
      noise(t, 0.3, 0.2, 'lowpass', 700, 200);
      tone(t, 200, 0.25, 0.12, 'sine', 90);
    },
    use_mine(t) {
      tone(t, 300, 0.08, 0.12, 'square');
      tone(t + 0.12, 300, 0.08, 0.12, 'square');
      tone(t + 0.12, 150, 0.1, 0.1, 'triangle');
    },
    use_fakebox(t) {
      [784, 988, 1175].forEach((f, i) => tone(t + i * 0.06, f, 0.18, 0.07, 'triangle'));
    },
    use_drone(t) {
      tone(t, 180, 0.7, 0.07, 'sawtooth', 520);
      tone(t, 184, 0.7, 0.07, 'sawtooth', 530);
      noise(t, 0.5, 0.1, 'bandpass', 900, 2200, 3);
    },
    use_beetle(t) {
      for (let k = 0; k < 6; k++) tone(t + k * 0.035, 1500 + k * 80, 0.03, 0.05, 'square');
    },
    use_hook(t) {
      noise(t, 0.18, 0.2, 'highpass', 2500);
      tone(t, 1200, 0.15, 0.08, 'triangle', 400);
    },
    use_curse(t) {
      tone(t, 110, 1, 0.12, 'sawtooth', 55);
      tone(t, 116, 1, 0.1, 'square', 58);
      noise(t, 0.8, 0.1, 'lowpass', 500, 100);
    },
    use_weather(t) {
      noise(t, 0.9, 0.18, 'bandpass', 600, 3000, 0.7);
      tone(t, 80, 0.8, 0.1, 'sine', 50);
    },
    use_comet(t) {
      tone(t, 150, 0.8, 0.14, 'sawtooth', 1100);
      noise(t, 0.8, 0.2, 'lowpass', 2000, 300);
    },
    bounce(t) {
      tone(t, 700, 0.07, 0.1, 'triangle', 1100);
    },
    hit_ball(t) {
      tone(t, 500, 0.1, 0.2, 'square', 150);
      noise(t, 0.15, 0.2, 'bandpass', 900, 300);
    },
    hit_slip(t) {
      tone(t, 900, 0.5, 0.1, 'sine', 200);
      noise(t, 0.3, 0.15, 'lowpass', 800, 200);
    },
    hit_tumble(t) {
      noise(t, 0.1, 0.2, 'highpass', 3000);
      [1047, 1319, 1568, 2093].forEach((f, i) => tone(t + i * 0.05, f, 0.2, 0.08));
    },
    hit_mine(t) {
      noise(t, 0.7, 0.5, 'lowpass', 1400, 90);
      tone(t, 90, 0.5, 0.25, 'sine', 40);
      noise(t, 0.15, 0.2, 'highpass', 3000);
    },
    hit_drone(t) {
      noise(t, 0.35, 0.35, 'highpass', 2500);
      tone(t, 260, 0.4, 0.18, 'sawtooth', 60);
    },
    warnStart(t, d) {
      this.warnStop(t);
      const o = ctx.createOscillator();
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(500, t);
      o.frequency.exponentialRampToValueAtTime(1500, t + d);
      l.frequency.setValueAtTime(6, t);
      l.frequency.linearRampToValueAtTime(18, t + d);
      lg.gain.value = 0.035;
      l.connect(lg);
      lg.connect(g.gain);
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.045, t + d);
      o.connect(g);
      g.connect(g0);
      o.start(t);
      l.start(t);
      o.stop(t + d + 0.1);
      l.stop(t + d + 0.1);
      warnG = { o, l, g };
    },
    warnStop(t) {
      if (warnG) {
        try {
          warnG.g.gain.cancelScheduledValues(t);
          warnG.g.gain.setTargetAtTime(0, t, 0.02);
          warnG.o.stop(t + 0.1);
          warnG.l.stop(t + 0.1);
        } catch (e) {}
        warnG = null;
      }
    }
  };
}
let SFX = null;
// CC0 sound effects (SFX Kit by Wyzowl via @fastmotion/sfx 0.6.0), trimmed + normalised; see AUDIO_QUELLEN.md
const SFXDATA = {
  boom: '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',
  bump: 'SUQzBAAAAAABDlRJVDIAAAATAAADcG9wLW1lZGl1bS1idWJibGUAVFhYWAAAAEQAAANjb21tZW50AE9yaWdpbmFsIHByb2dyYW1tYXRpYyBzeW50aGVzaXM6IG5vIHJlY29yZGluZ3Mgb3Igc2FtcGxlcy4AVFNTRQAAAA8AAANMYXZmNjAuMTYuMTAwAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYwLjMxAAAAAAAAAAAAAAAAJAMqAAAAAAAABP/Y3ZcfAAAAAAAAAAAAAAAAAP/zYMQAHpkKRAlb2AAK6Iij2XLUvgplgyAmLj5nyEaMhGcEhgQOZyxnE0Z2dmc2ymCmBx82cOrmKgxlRkBkgxE/NfbTZUEQkxusCb2wmejJfYxAaMeGjFApCBAWYcHGGAiXDI0V1N37qRiNy+3UpKSk5XjEYpMN09Pb1G5fbeGNQIOKOL//8uoQCANDLYVgSHxiCEzInGNE0LNUTv/zYsQUJPlyVAmd8ABhAIKdNtTM36tk5Vh4ZJk1qrYiDAGhMehqXZklCFmLKJcbThvBlOgxmEABQZL7VRvOnZmK2DGYa4mBhPgwiQmi8VqpHR91+mC4DOQAWGAqASXyYE987Kf//g5mb3KasisXcf3///tygecmJ+TP7///6/////7lvus+2dM/0ihoJf26aJ4FAEwBAMwDAMwDAMv/82LEECMA/lAB3eABjq8Z+CQHMDQRMGQZMIQZMJQHBwvBApGCYLGP4ZGWYIGX4GGnq1Hl/WHu6qnHzCGcbUn/t4eOsB0aLG2CEZNOocgwaNzKI/MRhsxcGkzHhAoJMGg8weDzBoJBQHV3AKX5d8vGkWxORxB3GvuW/8v7UpKSw/44eeHh4/APD/joWCCiqlR5AgzQ85bOfj/4/6Oa//NixBQkQSZAAMa6hZLIERNE3OFPOxpOXWOrANOWBqkxsIEyIM81Oac2AN0wyKc1Dew3DPgzLW4xYz01+gQ4lZA3eO021I412KYyaToyaEYyXG0zFG8yXFkxnEcwnB8SCwwwAsLg8HAUHANPrRLulyS8KYrvT8MuS5L+xnH//9ZfvGZyCugoKdiKxmpLDuW9f/////5YxmGnZYEIgv/zYMQTItD98ADfuunMSAjXVY1SXNPhDCzCiMUIVcxzzfjGRRxOFSd85IHdTdklPOF4cI4Cz6jOSJRN1tj44GWADQ9H2MG8NwyEzmDUlYcNbk1AyAk/zMFG9M8gCczQQOTsBeDWmCzTMRjRhOjRI1jKYdjIcbTGETzC8AwYBA0Ai749O9qV//z2wGXMqGCI63qNYQCgGD8BDoNGkf/zYsQWHNEZ2AAPdNGXBHmUZ+GTl3nofMHgc4HRtyHLZSGdxNmKYhGJQhmIIuGFAsmHAxmJJLGHx+mNyNGxZAGr0Em2RnmFJdGeqOGXxJmBw3GaZ7GX4RHq7gB8ZsiCjBfNnbsTda9bwqWVHWn1y/WZho8zA2iJw4kEkFssiUPJgHwEVyrSUVUURnBgQmdnCbnH0G3/AzqAMxma5rL/82LEMhzROXwIZrDoAbdKbQIDnYiHBVMATZMwN5BENShe7a4NZXkvNXChYYEwkCjxhiARJqMtZbE772uM6MlilHZpqoZCYjAQSRaaWzqVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  clang:
    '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',
  hit: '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',
  land: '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',
  lock: 'SUQzBAAAAAABE1RJVDIAAAAYAAADbWVjaGFuaWNhbC1sYXRjaC1saWdodABUWFhYAAAARAAAA2NvbW1lbnQAT3JpZ2luYWwgcHJvZ3JhbW1hdGljIHN5bnRoZXNpczogbm8gcmVjb3JkaW5ncyBvciBzYW1wbGVzLgBUU1NFAAAADwAAA0xhdmY2MC4xNi4xMDAAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAAAcAAAT/AENDQ0NDQ0NDQ0NDQ0NDY2NjY2NjY2NjY2NjY2OCgoKCgoKCgoKCgoKCgqGhoaGhoaGhoaGhoaGhocHBwcHBwcHBwcHBwcHB4ODg4ODg4ODg4ODg4OD//////////////////wAAAABMYXZjNjAuMzEAAAAAAAAAAAAAAAAkBAYAAAAAAAAE/09fPlwAAAAAAAAAAAAAAAAA//NgxAAdwuJoIUEwAof//xjHzHERERGeIiI/c8ghl3f7xEREZ7IEIiDCCEXe///97JkwGTJkyBCM/aP+55MBgMLT/iIiP/dkyZO/7uzyZNO7iIiIiIu98Z/4iP7u7iIiIiMuyZMnrRG3aYfEDuXBD/BAMaFg+D7ygIAgcTBAEAQB8HwfCqqYpj9bxKOiiqoEn/EKSDoxWA7IqRvK//NixBgkKl7S9YlIAAYTxGRk6JNpFIjYuYFgmADuM5PoxuWh7CGK2zvcUQCi+aOShc6zz1hz0D00bolPcDl58/zwmjc5PoUabk00u56NJBP/7P//74Jzns9+R2O9/6aSJAj73v4Yxi359LTNw8iG0PRFIHyjilAHHvSIXgCkg+yEEARK7kq6liPQAytCeYiSmPh4wWGwRRtjUaobD//zYsQXJLEexsPbeAEUJyM4emN2oxOS+fldqWSmn1SXbct4FH+2zTnpXtSsb1GnDIJGAAAJRQnXhWNd7ObZbPxnuW8uOa1pPi0mq7Ft8vwpYQUS67k7oqGaF5RGGPxN93XHWS4wuOt3wbJ/jfONNv5pr+Df/R2WNOLjf653DvlO4//N/hXH/+FqEK3watEwRMyRMOCiEEZMkZMEj6//82LEFCMaBpAM0FmIgzqhZy+T7Ub60cZoI1BrkwZB8GwfBsHOVB7kwc5XuVBrkwYtZaK1QCaM2ILEEakGJENXVK1RU3ql9q3/GaKNUcZ+M/R/RUDCIKFNCNhvsJ/hF/hNZoRo1nsxFYSgJRPaMHjOVpbiss2K/RFCT/oCnVxn/xhoRKBpFa03FU5ltl9DFFP7sQ6GEoNXiwrJodl1//NgxBcjM94AAM+pIC5f/////////6lb6Rt3C25mFG+6YHgGxg3gymGoFoY8YT5o3HImgEu+aUBXJgNhnAnTAomBMiCQIMhiAg4B3lp//////////SSRLxdIsK6CEMAK1A/X0DNjwFIIX2FwkWJ02R/////////////////+ktEyNkV0lbUABXQXdHFCsJqeEr/X56r6vxRx1cID//NixBkZ8gHmXg8VCMMDAQSwhem5XsZ/ux0kdGbhqYRAwKAqKTEX6s5Uvff/7qdNo82u82m////+meYNgJRCFiEMnfkkFl/9rErvY3X5Eqp7jpEqpTzpFpVQ/6kMFYAgoYGCDo6RyNWstlIyayWUjrZk5OjkrEETiGQBNFIqGkaB7JBmYH77toZUdCMjWWWzIylks//5f//////ssv/zYsRBGxIo8CwbBwlZY6GRGrKGBggYMFQNVEVplV+mmn/+mm3/TTV7+0VX/6qr//Kqr/9VVfqklUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  pad: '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',
  pickup:
    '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zc4dFCrekS6O3vc60adLruXfxPx3UXHM1t/dPHVTUfFTW1oYljWspz31TWzPUptdXT6IG5apocrJduz2lSrHIzM0sLq4+yDrOWns1kA52RGhrW2MakFx1rmIqPUMaISn6kyweMlCIrG0eohjg+KEJy5JOcQj7Q4biAjGCCaaco+qvhFe26iEM9mMEOY7tVUXLQr/82DEjR7kFowYAtFQ236vRC+3bt6FjwyO22tFzDS05/6iPURTbMRL5NVsInUzs91em+U4yI053t+8acQmBQ4BR5i6iZrKsRq9vZONlA+vDbCEztyjFHLkw2LQqMO2QzWk8GJezruScokpahqlB+9WK6G6KlDuyof22Zi05esRLFBMRZWLNdjocrqaVjKVTsEDh0V0zfbeyCT6Wfj/82LEoBuUBogYAI1N0Pl32phIOCrCxEyh5990AnEtC3gjAksFDHYYUt3Bo8xZUzOMg6g75WxgIHwT1X7GRMaU35P/Mrp3bpm8rySeWd7N5S4yQ3r97M+8nlevnx/ML2TtbpWsLLNK9m6unZppH71qZp/O1Tol5JOiTZdMSudq50xmyhZ9j4DAF6PtLpouA/Va/7U/YXkjCjWF7Mze//NixMEXjBaEGgFFeEa2JXK5+rXr17z+QtCeYR9sqtVrEW52yq5Eq1XMTIrnfVrCfrpmfP5nr2ad8+lan75ifzPp1f//Ly1PP87/XzXRNje+Habss6JJJyLo/9iW9wVElcEt9Fo1stYBPAKiSTts6aokeAalqU24zeps5a+0XXLA5e0vincZ0BxmQs1ZVEHer0uFqrLcMa1rH6tnVP/zYMTyJdQWTAAAX6Day/WXcu/lVpaXC7Ldd3ytaypq8ZuXLVW9TWt449paXn5d3Z3haq2cVQZ5Zf//7ZZZY5//8ZWssdCP/4qhgoYGCDhBY6tZUdJ//+6lFZNJOE3IURUsdOF0COef/+5IlVlUk1F0EN//9RQoipY6cLlC6aSqyaS7BoEgCgMCoHA+CgXDA4TEJY6oucKgKAwKgv/zYsTpIJQGKAABsa3AeDgLggBYNAiIhkPDYgIyBBOrq6upRlGrhNyEiKljpQugRtuyykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/82LE9iLb9PAEANNQqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
  pop: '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',
  splat:
    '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d22avPjvjdv37WjTxs4z5SToyckxJLvLScnJooPBgEzvEw4mRO36d60pPTtYC1QkVjisiCvaT9QsaCLPa//9dQJKmBAIixfiJApB5F0cAJhSjnVxOTgnkk8jx2cJwzPZ02iOhR+F5QxWujedymwMQdDan06Zx0m8rO7J11AhCfbz6q5ragV8dyX/82DESTE0ElzRingAc4OaGOk+zqRQQHG+csDU/YzpQpKODftz3n3amqV7vGK3eLflXpVXK0vJ5v5VZdYc7ue3BX404XbN2bttCdX2u/bLeeZ//5v/J5v/5fP/5//3nnfS+ZETTzSyvHn76T//////////uv///+r+7////7p07///a2tXu//+6QAE5AgAAAhbIABe12MopQgHPDz/82LEEySBmnm1hdAAHmcoB2ARZ8Wc75il2DAheiOxhc3PrAAAMCTVmQdZX0r4AFzEsP+reNSxNGDFQKZ7ODm6j4iwW7LiNrCgYJAB81TUrYLeYhuQV8+oiUsa/K901AszI8SDxvPH/z33Dtmr+HL9JYv1LFODRIVBVR4sDTQVBp46Uf/y2+z//9YK6/2v0K5opyONy8BjTgZjfbm9//NixBEfubZYAcbAAbspvVqa1lq1TVuUtnLLPLdnmWfLX6tVaWW1HCROQWhgtUYxAYSPzElMgCY24OVQyoXQbRFQoZEEkQnoGIQoVI4p9K0K7YA/rE3rceaciHJztfuGde3bsaxtdd2GrjT23OVVX/0pXLyVVVv+oeqqnLiSUgbIIggdfEE1K0ZVNQmA8QgAhkEoHXBKXLlrAhFpkv/zYMQiH3HiMABiH0jMAhGw9ASEYpiSWce1daoqbTM0M1yqqtqKr9bfK9CwShMUSDx2mwSsaoOYO8OoWUCCbQcQC0AtAZgHYFKBlDlUgtw/ielhJUqDyOk5lyulLOsPIMMEAOH57kv+SnnK5xYSdmmwS1yJWU6JSREq9/30aiDY4EOAJg4FGgo05JqNIlI41PjaiJQAVgqIoKN05P/zYsQzHbJ56AAzxamNIsDJgEsJBt4li2ztSuBzLR+qliZvCjeVWrpaTs7Li0NYMoboixKA5iYhymcIcWJfG6TpDlcrma261tLNb///oYGMNhoURUsdOLoDZpCWKnC5QucLFSxU4XKIzBKREJY6ULlC5UsVLHShdAbEwpEQyHhsYEZAcOlipw6o2eDIWEI0HxgRiAjXUTSTqbiYEgr/82LETB5Z4MAISwOlgsKRMGsOBDEQ0PlrUMDaElJI5DyPQnkAexIH8dhJHIeROIY8EskHkapppBiVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  throw:
    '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',
  tick: 'SUQzBAAAAAABDFRJVDIAAAARAAADY2xpY2stY2xpcC1zb2Z0AFRYWFgAAABEAAADY29tbWVudABPcmlnaW5hbCBwcm9ncmFtbWF0aWMgc3ludGhlc2lzOiBubyByZWNvcmRpbmdzIG9yIHNhbXBsZXMuAFRTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABAAAAykAampqampqampqampqampqampqampqampqnJycnJycnJycnJycnJycnJycnJycnJycnM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7/////////////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDTgAAAAAAAAMppjMwQwAAAAAAAAAAAAAAAAD/82DEABeA5qgXSWAACwIye5z8EGLhQMEjlwuCZOoAcNt1CH9Nr16+85Sl5YOCQJBMcOwICJEdmZ/7CxevuUBAaCAIS63rD8H+sHz//wQcXPiMH1Ag4EDmUcJ//h//8uf+CDv4gOFP8Rh+IGAAAQAAohAAFQRC/hgHxYGdh5ybJnA4UBei1wARwbKJ4JkuH+LlEdCC9JnqDohAwAj/82LEMSxbIq1/kqABHA2xvC8QAiWRUtAYMAI/EJh3Dki3Huav5ASGMsyMEmebIJIqMFJskQccwqmyZ0QgFrNe7SkH2SRd1uoZ8cozl06TIrggoQpMzp4mTmtRNJPdn2//N6peMSYLhPlw8bs6KS00NSSjdBKiy6LVLpJLZakknRLyJAuS43ETEgqcTv+KgAgA3+tVVXaqSqqo5EFC//NixA8h2b5JZcbIAE3P/WNLS0tLS0tLS5fvHkSZUkMhKBgpkCpqxWal1NvHLKmlUajUajUapaXHHHmqams/+8atnHmX//cd0sptazwzwq8lOUa3NqAhYc4KzaBQSq6hqfCIqVSZMkVKLA0IiRIkqFAoDQNHa+saNf5Ik1tZX/+3fQ1f/TVwpgKEAFwy2siOfkR6aI16pRV9ymBg0P/zYsQXE7HeBkYIjPT9UVf0Vf1RF//cqTjSzLi8qclrypa1ERR6C0aNKKsEyPrFRb+LM/rbrFG/qF2fxTireLkXRZn8VUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  turbo:
    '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ZBX1SjdJtvrNVX/UoBOJJj22NVLlVSNYBRv/82LE+CXCDjASwwzY1hqVWcNS/pfqSqX7NW/hqSqR9WN/GZQFE6W8WD8JK7//K+TwVE7/hJnjQVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NixPEjEzX0BHmG7VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zYMRwAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  zap: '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'
};
const sfx = (n, ...a) => {
  if (AC && SFX && !muted) SFX[n](AC.currentTime, ...a);
};
