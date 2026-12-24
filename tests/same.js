// node tests/same.js [seite]   Gleichheits-Prüfung für Umbauten OHNE Spieländerung.
// Gibt eine Zeile aus: Szene (Zahl der Objekte und Dreiecke, Prüfsumme über Typ, Name, Lage, Geometrie, Material) und zwei Rennen mit festem
// Zufall (je gut 2 Minuten, die KI fährt alle, Items an, Zustand aller 12 Fahrer alle 5 s in der Prüfsumme). Vor und nach dem Umbau laufen
// lassen: Gleiche Zeile = gleiches Spiel.
(async () => {
  const { p, errors, close } = await require('./lib/spiel').open(process.argv[2], { size: [956, 440] });
  await p.waitForTimeout(3000); // nachgeladene Streckenteile
  const r = await p.evaluate(() => {
    const G = window.__G;
    const hs = s => {
      let x = 2166136261;
      for (let i = 0; i < s.length; i++) {
        x ^= s.charCodeAt(i);
        x = Math.imul(x, 16777619);
      }
      return x >>> 0;
    };
    const f = v => Math.round(v * 1000) / 1000;
    G.reset();
    const S = G.S;
    S.updateMatrixWorld(true);
    let n = 0,
      tris = 0,
      h = 0;
    S.traverse(o => {
      n++;
      let s = o.type + '|' + o.name + '|' + o.visible + '|' + o.matrixWorld.elements.map(f).join(',');
      if (o.geometry) {
        const g = o.geometry,
          pos = g.attributes.position;
        s += '|' + (pos ? pos.count : 0) + '|' + (g.index ? g.index.count : 0);
        if (pos && pos.count) {
          let a = 0;
          const arr = pos.array;
          for (let i = 0; i < arr.length; i += Math.max(1, Math.floor(arr.length / 97))) a += arr[i];
          s += '|' + f(a);
          tris += (g.index ? g.index.count : pos.count) / 3;
        }
      }
      if (o.material) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        s +=
          '|' +
          m.type +
          '|' +
          (m.color ? m.color.getHexString() : '') +
          '|' +
          m.opacity +
          '|' +
          (m.emissive ? m.emissive.getHexString() : '');
      }
      if (o.isInstancedMesh) s += '|I' + o.count;
      h = (h + hs(s)) >>> 0;
    });
    const sims = [
      [5, 7200],
      [11, 9000]
    ].map(([seed, steps]) => {
      let a = seed >>> 0;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      G.reset();
      G.RACE.wait = false;
      G.RACE.cd = 0.05;
      G.st.ai = Object.assign({}, G.racers.find(r => !r.me).ai);
      window.__auto = true;
      let d = '';
      const q = x => Math.round(x * 100) / 100;
      for (let i = 0; i < steps; i++) {
        G.step(1 / 60);
        if (i % 300 === 299)
          d +=
            G.racers
              .map(r =>
                [q(r.x), q(r.z), q(r.y), q(r.h), q(r.spd), r.lap, r.item || '-', r.gems, r.falls || 0].join(',')
              )
              .join(';') + '|';
        if (G.racers.every(r => r.fin)) break;
      }
      return hs(d);
    });
    return { scene: { n, tris: Math.round(tris), hash: h }, sims };
  });
  console.log(JSON.stringify({ errors, ...r }));
  await close();
})();
