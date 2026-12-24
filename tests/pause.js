// node tests/pause.js [seite]   Pausenmenü in Handygröße: Grafikstufen durchschalten, Anzeige der Bildrate, Neustart aus der Pause.
// Soll: "errors 0". Zwei Bilder des Menüs liegen danach in /tmp/out.
(async () => {
  const { p, errors, close } = await require('./lib/spiel').open(process.argv[2], { size: [956, 440], touch: true });
  await p.evaluate(() => {
    document.getElementById('startBtn').click();
    const G = window.__G;
    G.RACE.cd = 0.05;
    for (let i = 0; i < 120; i++) G.step(1 / 60);
    window.__norender = false;
    G.render(1 / 60, 2);
    G.render(1 / 60, 2.02);
    window.__norender = true;
    document.getElementById('pauseBtn').click();
  });
  await p.screenshot({ path: '/tmp/out/pause_a.png' });
  const r = await p.evaluate(() => {
    const G = window.__G,
      o = [];
    const q = () =>
      document.getElementById('pGfx').textContent +
      ' | Stufe ' +
      G.QA.lvl +
      ' done ' +
      G.QA.done +
      ' PR ' +
      G.R.getPixelRatio().toFixed(2) +
      ' ls ' +
      localStorage.getItem('ta_gfx');
    o.push(q());
    for (let k = 0; k < 4; k++) {
      document.getElementById('pGfx').click();
      o.push(q());
    }
    document.getElementById('pFps').click();
    const c = document.querySelector('#pause .card').getBoundingClientRect();
    o.push(
      'card ' +
        Math.round(c.width) +
        'x' +
        Math.round(c.height) +
        ' scroll ' +
        document.querySelector('#pause .card').scrollHeight
    );
    return o;
  });
  console.log(r.join('\n'));
  await p.screenshot({ path: '/tmp/out/pause_b.png' });
  const r2 = await p.evaluate(() => {
    const G = window.__G;
    document.getElementById('pFps').click();
    document.getElementById('pRestart').click();
    return {
      paused: document.getElementById('pause').classList.contains('on'),
      cd: +G.RACE.cd.toFixed(2),
      go: G.RACE.go,
      lap: G.st.lap
    };
  });
  console.log(JSON.stringify(r2), 'errors', errors.length);
  await close();
  process.exit(errors.length ? 2 : 0);
})();
