// node tests/sfxtest.js [ordner=/tmp/out/sfx] [seite]   Klang: rechnet die sechs Turbo-Klänge und das Rollgeräusch mit dem Klangcode des Spiels
// als WAV-Dateien in den Ordner und fährt kurz mit eingeschaltetem Ton, um Laufzeitfehler zu finden. Soll: "errors 0".
const fs = require('fs');
const out = process.argv[2] || '/tmp/out/sfx';
fs.mkdirSync(out, { recursive: true });
const wav = (data, file) => {
  const n = data.length,
    w = Buffer.alloc(44 + n * 2);
  w.write('RIFF', 0);
  w.writeUInt32LE(36 + n * 2, 4);
  w.write('WAVEfmt ', 8);
  w.writeUInt32LE(16, 16);
  w.writeUInt16LE(1, 20);
  w.writeUInt16LE(1, 22);
  w.writeUInt32LE(44100, 24);
  w.writeUInt32LE(88200, 28);
  w.writeUInt16LE(2, 32);
  w.writeUInt16LE(16, 34);
  w.write('data', 36);
  w.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    w.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(data[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, w);
};
(async () => {
  const { p, errors, close } = await require('./lib/spiel').open(process.argv[3], { size: [640, 295] });
  await p.evaluate(() => (window.__auto = true)); // die KI fährt auch den Spieler
  // 1) six turbo cues, 2 s apart
  const kinds = ['d1', 'd2', 'd3', 'land', 'start', 'item'];
  const a = await p.evaluate(async kinds => {
    const G = window.__G,
      sr = 44100,
      T = kinds.length * 2 + 0.5,
      ctx = new OfflineAudioContext(1, sr * T, sr);
    const X = G.makeSfx(ctx, ctx.destination);
    await new Promise(r => setTimeout(r, 600));
    X.SB.turbo = await ctx.decodeAudioData(await (await fetch('assets/sfx/turbo.mp3')).arrayBuffer());
    kinds.forEach((k, i) => X.turbo(0.1 + i * 2, k));
    const buf = await ctx.startRendering();
    return Array.from(buf.getChannelData(0));
  }, kinds);
  wav(a, out + '/turbo_arten.wav');
  // 2) coasting: 3 s full speed with gas (silent), lift for 4 s while the speed drops, gas again
  const c = await p.evaluate(async () => {
    const G = window.__G,
      sr = 44100,
      T = 9,
      ctx = new OfflineAudioContext(1, sr * T, sr);
    const X = G.makeSfx(ctx, ctx.destination);
    let sp = 1;
    for (let t = 0; t < T; t += 0.05) {
      const gas = t < 2 || t > 6;
      if (!gas) sp = Math.max(0, sp - 0.16 * 0.05);
      else sp = Math.min(1, sp + 0.3 * 0.05);
      X.coast(t, gas ? 0 : sp, sp);
    }
    const buf = await ctx.startRendering();
    return Array.from(buf.getChannelData(0));
  });
  wav(c, out + '/ausrollen.wav');
  // 3) live context: start audio like the game does, drive 20 s on autopilot with sound() every 3rd step, fire every turbo cue once
  const live = await p.evaluate(async kinds => {
    const G = window.__G;
    G.audio();
    await new Promise(r => setTimeout(r, 2500));
    const AC = G.AC;
    if (!AC) return { err: 'no AudioContext' };
    G.reset();
    G.RACE.wait = false;
    G.RACE.cd = 0.05;
    G.st.ai = Object.assign({}, G.racers.find(r => !r.me).ai);
    let acc = 0,
      n = 0,
      calls = 0;
    for (let i = 0; i < 1500; i++) {
      G.step(1 / 60);
      acc += 1 / 60;
      if (++n % 3 === 0) {
        G.sound(acc);
        acc = 0;
        calls++;
      }
      if (i % 150 === 149) G.sfx('turbo', kinds[((i / 150) | 0) % 6]);
    }
    return {
      state: AC.state,
      calls,
      els: Object.keys(G.ELS).length,
      sb: Object.keys(G.SFX.SB).length,
      coast: !!G.SFX.coN,
      idx: G.st.idx,
      go: G.RACE.go
    };
  }, kinds);
  console.log(JSON.stringify(live), 'errors', errors.length);
  // 4) the sound of a place: level (dB) of wind and little bells at every tenth of the lap, and which music runs
  const places = await p.evaluate(async () => {
    const G = window.__G,
      A = G.AMBIENCE,
      db = async node => {
        const an = G.AC.createAnalyser();
        an.fftSize = 32768;
        node.connect(an);
        await new Promise(r => setTimeout(r, 900));
        const d = new Float32Array(an.fftSize);
        an.getFloatTimeDomainData(d);
        node.disconnect(an);
        return Math.round(10 * Math.log10(d.reduce((s, v) => s + v * v, 0) / d.length + 1e-9));
      };
    const rows = [];
    for (let k = 0; k < 10; k++) {
      G.st.idx = Math.round((G.N * (k + 0.5)) / 10);
      G.st.spd = G.MAX;
      const id = setInterval(() => G.sound(1 / 60), 16);
      await new Promise(r => setTimeout(r, 1300));
      const [wind, bells] = await Promise.all([db(A.wind.g), db(A.echo)]);
      clearInterval(id);
      rows.push((G.TRACK.section(G.st.idx) || G.st.idx) + ' Wind ' + wind + ' Glöckchen ' + bells);
    }
    return {
      rows,
      musik: G.TRACK.music.file,
      von: G.MUS.s && G.MUS.s.loopStart,
      bis: G.MUS.s && G.MUS.s.loopEnd,
      laenge: G.MUS.s && +G.MUS.s.buffer.duration.toFixed(2)
    };
  });
  console.log(places.rows.join('\n'));
  console.log(JSON.stringify({ ...places, rows: undefined }));
  await close();
  process.exit(errors.length ? 2 : 0);
})();
