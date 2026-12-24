// node tests/laden.js   Laden unter schlechten Bedingungen. Das Spiel muss jedes Mal ohne Fehler und mit allen zwölf Fahrern starten.
// Soll: "ALLE BESTANDEN".
const { open } = require('./lib/spiel');

const CASES = {
  'Browser kann nicht entpacken': () => {
    delete window.DecompressionStream;
  },
  'Entpacken geht schief': () => {
    window.DecompressionStream = class {
      constructor() {
        throw Error('absichtlich kaputt');
      }
    };
  },
  'Jeder erste Download eines Modells scheitert': () => {
    const real = window.fetch;
    const seen = new Set();
    window.fetch = (url, ...rest) => {
      const model = String(url).includes('.glb') && String(url).split('.glb')[0];
      if (!model || seen.has(model)) return real(url, ...rest);
      seen.add(model);
      return Promise.reject(Error('absichtlich gescheitert'));
    };
  }
};

(async () => {
  const check = async ([name, before]) => {
    const { p, errors, close } = await open('', { before });
    const ready = await p.evaluate(() => window.__G.racersReady());
    await close();
    const good = ready && !errors.length;
    console.log(`${good ? 'OK  ' : 'FEHLER'} ${name}`);
    return good;
  };
  const results = await Promise.all(Object.entries(CASES).map(check));
  const ok = results.every(Boolean);
  console.log(ok ? 'ALLE BESTANDEN' : 'FEHLER');
  process.exit(ok ? 0 : 1);
})();
