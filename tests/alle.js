// node tests/alle.js [name ...]   Alle Prüfungen mit einem Befehl: baut Spiel und Testseiten, startet dafür einen eigenen Server, lässt vier Tests
// gleichzeitig laufen und schreibt eine Zeile je Test. Ohne Namen laufen alle (rund 4 Minuten), mit Namen nur die passenden:
//   node tests/alle.js touch rennen
// Die ganze Ausgabe eines Tests liegt danach in /tmp/turbo-tests/<name>.txt.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = '/tmp/harness/site'; // dorthin baut tests/mk.py
const OUT = '/tmp/turbo-tests';
const PORT = process.env.TA_PORT || 8770;
const AT_ONCE = 4;
const LIMIT = 280000; // ms je Test

const KRONENRING = '';
const TRAUMGIPFEL = 'traumgipfel.html';
const noWallHoles = text => /"durchDieWand": 0\b/.test(text) && /"verschwunden": 0\b/.test(text);
const allFinished = text => /"finished": 12\b/.test(text) && !/"feuerwerk": [02-9]/.test(text);
const says = words => text => text.includes(words);

// Name, Testdatei, Argumente, woran man "bestanden" erkennt. Lange Tests zuerst, dann sind am Ende nicht alle auf einen wartend.
const TESTS = [
  ['waende-traumgipfel', 'track_walls.js', [TRAUMGIPFEL, 24], noWallHoles],
  ['waende-kronenring', 'track_walls.js', [KRONENRING, 24], noWallHoles],
  ['kante-kronenring', 'edge_fall.js', [6], says('KANTE DICHT')],
  ['rennen-traumgipfel', 'track_race.js', [TRAUMGIPFEL, 5], allFinished],
  ['rennen-kronenring', 'track_race.js', [KRONENRING, 5], allFinished],
  ['neustart-kronenring', 'neustart.js', [KRONENRING], says('NICHTS BLEIBT LIEGEN')],
  ['neustart-traumgipfel', 'neustart.js', [TRAUMGIPFEL], says('NICHTS BLEIBT LIEGEN')],
  ['leistung-traumgipfel', 'leistung.js', [TRAUMGIPFEL], says('SHADER OK')],
  ['leistung-kronenring', 'leistung.js', [KRONENRING], says('SHADER OK')],
  ['regeln-kronenring', 'regeln.js', [KRONENRING], says('ALLE BESTANDEN')],
  ['regeln-traumgipfel', 'regeln.js', [TRAUMGIPFEL], says('ALLE BESTANDEN')],
  ['items-kronenring', 'items14.js', [KRONENRING], says('ALLES OK')],
  ['items-traumgipfel', 'items14.js', [TRAUMGIPFEL], says('ALLES OK')],
  ['bergung-kronenring', 'respawn.js', [], says('ALLE BESTANDEN')],
  ['touch', 'touch.js', [], says('23/23 checks ok')],
  ['auto-gas', 'auto.js', [], says('ALLE BESTANDEN')],
  ['pause', 'pause.js', [], says('errors 0')],
  ['laden', 'laden.js', [], says('ALLE BESTANDEN')],
  ['speichern', 'save.js', [], says('ALLE BESTANDEN')],
  ['klang-traumgipfel', 'sfxtest.js', [OUT + '/klang', TRAUMGIPFEL], says('errors 0')],
  ['klang-kronenring', 'sfxtest.js', [OUT + '/klang', KRONENRING], says('errors 0')]
];

function runTest([name, file, args, passed]) {
  return new Promise(done => {
    const start = Date.now();
    let text = '';
    const child = spawn('node', [path.join(__dirname, file), ...args.map(String)], {
      cwd: ROOT,
      env: { ...process.env, TA_PORT: PORT },
      timeout: LIMIT
    });
    child.stdout.on('data', data => (text += data));
    child.stderr.on('data', data => (text += data));
    child.on('close', code => {
      fs.writeFileSync(`${OUT}/${name}.txt`, text);
      const good = code === 0 && passed(text) && !text.includes('FEHLER im Spiel');
      console.log(`${good ? 'OK    ' : 'FEHLER'} ${name} (${Math.round((Date.now() - start) / 1000)} s)`);
      done(good);
    });
  });
}

(async () => {
  const wanted = process.argv.slice(2);
  const queue = TESTS.filter(([name]) => !wanted.length || wanted.some(word => name.includes(word)));
  fs.mkdirSync(OUT, { recursive: true });
  execFileSync('python3', [path.join(__dirname, 'mk.py'), path.join(ROOT, 'index.html')], { cwd: ROOT });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', SITE], { stdio: 'ignore' });
  await new Promise(done => setTimeout(done, 800));

  let failed = 0;
  const worker = async () => {
    while (queue.length) if (!(await runTest(queue.shift()))) failed++;
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  server.kill();
  console.log(failed ? `${failed} Tests nicht bestanden, Einzelheiten in ${OUT}` : 'ALLES BESTANDEN');
  process.exit(failed ? 1 : 0);
})();
