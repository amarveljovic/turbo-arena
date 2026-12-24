// node tests/save.js   Spielstand: Edelsteine werden je Rennen genau einmal gutgeschrieben und bleiben vom Rennzähler getrennt. Guthaben, Grafikwahl
// und Fortschritt überstehen das Schließen des Browsers. Soll: "ALLE BESTANDEN".
const fs = require('fs');
const dir = '/tmp/res/profile_save';
fs.rmSync(dir, { recursive: true, force: true });
const start = () => require('./lib/spiel').open('', { size: [956, 440], touch: true, profile: dir });
const out = [];
const ok = (n, c, i) => out.push([c ? 'OK  ' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
(async () => {
  let { p, close } = await start();
  let r = await p.evaluate(() => ({ bank: document.getElementById('bank').textContent, save: window.__G.SAVE.d }));
  ok('Neues Profil: Guthaben 0', r.bank === '0' && r.save.gems === 0, r);
  // race 1: finish with 7 race gems; result card shown twice; finish called again -> one credit
  r = await p.evaluate(() => {
    const G = window.__G,
      st = G.st;
    G.restart();
    G.RACE.wait = false;
    G.RACE.go = true;
    st.gems = 7;
    st.laps = [40, 41, 42];
    st.place = 3;
    G.finish(st);
    G.fillResults();
    G.fillResults();
    const a = G.SAVE.d.gems;
    st.fin = false;
    G.finish(st);
    G.fillResults();
    return {
      after1: a,
      after2: G.SAVE.d.gems,
      races: G.SAVE.d.races,
      podiums: G.SAVE.d.podiums,
      line: document.getElementById('rGems').textContent,
      raceCounter: st.gems
    };
  });
  ok('Rennen 1: 7 Edelsteine genau einmal gutgeschrieben', r.after1 === 7 && r.after2 === 7 && r.races === 1, r);
  ok('Rennzähler bleibt getrennt (7 im Rennen, Guthaben 7)', r.raceCounter === 7);
  // restart without finishing: nothing credited, race counter back to 0
  r = await p.evaluate(() => {
    const G = window.__G;
    G.restart();
    G.st.gems = 9;
    G.restart();
    return { bank: G.SAVE.d.gems, counter: G.st.gems };
  });
  ok('Neustart ohne Zieleinlauf: keine Gutschrift, Zähler 0', r.bank === 7 && r.counter === 0, r);
  // graphics: choose "Niedrig"
  r = await p.evaluate(() => {
    const G = window.__G;
    G.GFX.v = 3;
    G.gfxApply(true);
    return { gfx: G.SAVE.d.gfx, lvl: G.QA.lvl, btn: document.getElementById('sGfx').textContent };
  });
  ok('Grafik Niedrig gewählt', r.gfx === 3 && r.lvl === 2, r);
  await close();
  // completely closed -> open again
  ({ p, close } = await start());
  r = await p.evaluate(() => {
    const G = window.__G;
    return {
      bank: document.getElementById('bank').textContent,
      gems: G.SAVE.d.gems,
      races: G.SAVE.d.races,
      gfx: G.GFX.v,
      lvl: G.QA.lvl,
      btn: document.getElementById('sGfx').textContent,
      best: G.SAVE.d.best
    };
  });
  ok(
    'Nach Schließen/Öffnen: Guthaben 7, Rennen 1, Grafik Niedrig',
    r.bank === '7' && r.gems === 7 && r.races === 1 && r.gfx === 3 && r.lvl === 2 && r.btn === 'Grafik: Niedrig',
    r
  );
  r = await p.evaluate(() => {
    const G = window.__G,
      st = G.st;
    G.restart();
    G.RACE.wait = false;
    G.RACE.go = true;
    st.gems = 10;
    st.laps = [39, 39, 39];
    st.place = 1;
    G.finish(st);
    G.fillResults();
    return { bank: G.SAVE.d.gems, wins: G.SAVE.d.wins, line: document.getElementById('rGems').textContent };
  });
  ok('Rennen 2 nach Neustart der App: +10 -> 17', r.bank === 17 && r.wins === 1, r);
  r = await p.evaluate(() => {
    const G = window.__G;
    return {
      free: G.SAVE.unlock('test_skin', 0),
      has: G.SAVE.has('test_skin'),
      tooDear: G.SAVE.unlock('teuer', 999),
      bank: G.SAVE.d.gems
    };
  });
  ok('Freischalt-System vorbereitet (ohne Shop)', r.free && r.has && !r.tooDear && r.bank === 17, r);
  await close();
  for (const x of out) console.log(x.join(' '));
  const f = out.filter(x => x[0].startsWith('FAIL')).length;
  console.log(f ? f + ' FEHLER' : 'ALLE BESTANDEN');
  process.exit(f ? 1 : 0);
})();
