// node tests/items14.js [seite]   Die 14 Items: Katalog und Verteilung, zwei Plätze, Mitziehen und Blocken, Wurf nach hinten, jedes Item benutzen,
// Bilder. Die Spielregeln rund um Kugeln, Boxen und Treffer stehen in regeln.js. Soll: "ALLES OK".
(async () => {
  const { p, errors, close } = await require('./lib/spiel').open(process.argv[2], { size: [844, 390], touch: true });
  let fails = 0;
  const ok = (c, m) => {
    console.log((c ? 'OK   ' : 'FEHL ') + m);
    if (!c) fails++;
  };
  // 1 catalogue and weights
  const cat = await p.evaluate(() => {
    const G = window.__G,
      sums = [0, 0, 0, 0];
    for (const k of G.IKEYS) G.WT[k].forEach((w, i) => (sums[i] += w));
    G.RACE.droneN = 1;
    const c = {},
      M = 6000;
    for (let i = 0; i < M; i++) {
      const k = G.drawItem(12, []);
      c[k] = (c[k] || 0) + 1;
    }
    let dup = 0,
      sr = 0,
      p1 = 0;
    for (let i = 0; i < 3000; i++) {
      if (G.drawItem(5, ['turbo']) === 'turbo3' || G.drawItem(5, ['turbo']) === 'turbo') dup++;
      G.RACE.rareBusy = 0;
      if (['curse', 'weather'].includes(G.drawItem(12, ['curse']))) sr++;
      const k = G.drawItem(1, []);
      if (['rball', 'drone', 'hook', 'comet', 'curse', 'weather'].includes(k)) p1++;
    }
    G.RACE.rareBusy = 30;
    let busy = 0;
    for (let i = 0; i < 2000; i++) if (['curse', 'weather'].includes(G.drawItem(12, []))) busy++;
    G.RACE.rareBusy = 0;
    return { keys: G.IKEYS.slice().sort(), sums, dup, sr, p1, busy, last: Object.keys(c).length };
  });
  ok(
    JSON.stringify(cat.keys) ===
      JSON.stringify(
        [
          'beetle',
          'comet',
          'curse',
          'double',
          'drone',
          'fakebox',
          'gball',
          'hammer',
          'hook',
          'mine',
          'oil',
          'rball',
          'turbo',
          'turbo3',
          'weather'
        ].sort()
      ),
    '14 Items (Turbo-Kapsel einzeln + 3er): ' + cat.keys.join(',')
  );
  ok(
    cat.sums.every(s => s === 100),
    'jede Gewichtsspalte ergibt 100 ' + cat.sums
  );
  ok(cat.dup === 0, 'kein Duplikat des gehaltenen Items (Turbo einzeln/3er zählt gleich)');
  ok(cat.sr === 0 && cat.busy === 0, 'kein Superseltenes, wenn schon eins gehalten wird oder eins im Spiel ist');
  ok(cat.p1 === 0, 'Platz 1-2 zieht nie Angriff-nach-vorn, Komet oder Superseltenes');
  ok(cat.last === 12, 'ganz hinten kommen genau die 12 Items mit Gewicht vor (' + cat.last + ')');
  // 2 two slots
  const prep = () =>
    p.evaluate(() => {
      const G = window.__G;
      document.getElementById('start').classList.remove('on');
      G.reset();
      G.RACE.wait = false;
      G.RACE.cd = 0.05;
      G.st.ai = Object.assign({}, G.racers.find(r => !r.me).ai);
      window.__auto = true;
      for (let i = 0; i < 6 * 60; i++) G.step(1 / 60);
      window.__auto = false;
      for (const r of G.racers) {
        r.item = r.item2 = null;
        r.icount = r.icount2 = 0;
        r.roll = 0;
      }
    });
  await prep();
  const sl = await p.evaluate(() => {
    const G = window.__G,
      st = G.st,
      o = {};
    const run = s => {
      for (let i = 0; i < s * 60; i++) G.step(1 / 60);
    };
    G.grant(st, 'mine');
    G.grant(st, 'turbo3', 3);
    o.a = [st.item, st.item2, st.icount2];
    o.third = G.grant(st, 'oil');
    st.item = 'turbo';
    st.item2 = 'double';
    G.useItem(st);
    o.afterUse = [st.item, st.item2];
    st.item2 = null;
    st.item = 'oil';
    st.roll = 0;
    G.giveItem(st);
    o.rolling = [st.item, st.item2, st.roll > 0];
    run(1.4);
    o.afterRoll = [st.item, !!st.item2, st.roll];
    st.item = 'turbo3';
    st.icount = 3;
    st.item2 = 'hammer';
    G.useItem(st);
    o.t3 = [st.item, st.icount, st.item2];
    G.useItem(st);
    G.useItem(st);
    o.t3b = [st.item, st.item2];
    o.hud = [document.getElementById('item2').className, document.getElementById('itemIcon').innerHTML.length > 0];
    return o;
  });
  ok(
    sl.a[0] === 'mine' && sl.a[1] === 'turbo3' && sl.a[2] === 3 && sl.third === false,
    'zwei Plätze füllen, dritter wird abgelehnt: ' + JSON.stringify(sl.a)
  );
  ok(
    sl.afterUse[0] === 'double' && sl.afterUse[1] === null,
    'vorderes Item benutzt: hinteres rückt nach ' + sl.afterUse
  );
  ok(
    sl.rolling[0] === 'oil' &&
      sl.rolling[1] === null &&
      sl.rolling[2] &&
      sl.afterRoll[0] === 'oil' &&
      sl.afterRoll[1] &&
      sl.afterRoll[2] <= 0,
    'Box bei vollem vorderen Platz: neues Item landet hinten ' + JSON.stringify(sl.afterRoll)
  );
  ok(
    sl.t3[0] === 'turbo3' && sl.t3[1] === 2 && sl.t3[2] === 'hammer',
    '3er-Kapsel: ein Platz, drei Ladungen, hinteres bleibt ' + JSON.stringify(sl.t3)
  );
  // 3 hanging item
  const hg = await p.evaluate(() => {
    const G = window.__G,
      st = G.st,
      o = {},
      rv = G.racers.find(r => !r.me);
    const run = s => {
      for (let i = 0; i < s * 60; i++) G.step(1 / 60);
    };
    const from = d => ({ x: st.x + Math.sin(st.vh) * d, z: st.z + Math.cos(st.vh) * d });
    for (const r of G.racers) {
      r.hitProt = 0;
      r.stun = 0;
      r.recover = 0;
    }
    st.item = st.item2 = null;
    st.item = 'gball';
    st.hitProt = 0;
    o.ahead = G.hitRacer(st, 'ball', 'item', rv, from(6));
    o.aheadStun = st.stun > 0;
    for (const r of G.racers) {
      r.hitProt = 0;
      r.stun = 0;
      r.recover = 0;
    }
    st.item = 'oil';
    st.item2 = 'turbo';
    const gems0 = st.gems;
    o.behind = G.hitRacer(st, 'ball', 'item', rv, from(-6));
    o.behindStun = st.stun > 0;
    o.itemGone = [st.item, st.item2];
    o.gems = st.gems === gems0;
    for (const r of G.racers) {
      r.hitProt = 0;
      r.stun = 0;
      r.recover = 0;
    }
    st.item = 'turbo';
    o.noHang = G.hitRacer(st, 'ball', 'item', rv, from(-6));
    for (const r of G.racers) {
      r.hitProt = 0;
      r.stun = 0;
      r.recover = 0;
    }
    st.item = 'mine';
    o.drone = G.hitRacer(st, 'drone', 'item', rv, from(-6));
    o.hangs = G.HANG.join(',');
    return o;
  });
  ok(hg.ahead === true && hg.aheadStun, 'Treffer von vorn: Hänger schützt nicht');
  ok(
    hg.behind === false && !hg.behindStun && hg.gems && hg.itemGone[0] === 'turbo' && hg.itemGone[1] === null,
    'Treffer von hinten: nur der Hänger geht kaputt, Tempo und Edelsteine bleiben, hinteres Item rückt nach ' +
      JSON.stringify(hg.itemGone)
  );
  ok(hg.noHang === true, 'ohne Hänger trifft ein Treffer von hinten normal');
  ok(hg.drone === true, 'Drohne ist nicht blockbar');
  // 4 look-back throw
  const lb = await p.evaluate(() => {
    const G = window.__G,
      st = G.st,
      o = {};
    const rv = G.racers.filter(r => !r.me);
    for (const r of G.racers) {
      r.hitProt = 0;
      r.stun = 0;
      r.recover = 0;
    }
    G.inp.back = true;
    st.item = 'gball';
    const n0 = G.balls.length;
    G.useItem(st);
    const b = G.balls[G.balls.length - 1];
    o.gball = G.balls.length === n0 + 1 && b.dx * Math.sin(st.h) + b.dz * Math.cos(st.h) < -0.9;
    st.item = 'rball';
    const n1 = G.balls.length;
    G.useItem(st);
    const c = G.balls[G.balls.length - 1];
    o.rball = G.balls.length === n1 + 1 && !c.target && c.type === 'rball';
    o.me = st.place;
    G.inp.back = false;
    st.item = 'gball';
    G.useItem(st);
    const d = G.balls[G.balls.length - 1];
    o.fwd = d.dx * Math.sin(st.h) + d.dz * Math.cos(st.h) > 0.9;
    return o;
  });
  ok(lb.gball, 'Rückblick gehalten: Ringkugel fliegt nach hinten');
  ok(
    lb.rball === true || lb.rball === 'nobody behind',
    'Rückblick gehalten: Spürkugel fliegt gerade nach hinten, ohne Zielsuche (' + lb.rball + ')'
  );
  ok(lb.fwd, 'ohne Rückblick fliegt sie wieder nach vorn');
  // 5 every item usable in a running race (player and a bot), no errors
  const all = await p.evaluate(() => {
    const G = window.__G,
      st = G.st,
      bad = [];
    const run = s => {
      for (let i = 0; i < s * 60; i++) G.step(1 / 60);
    };
    for (const k of G.IKEYS) {
      for (const r of G.racers) {
        r.item = r.item2 = null;
        r.roll = 0;
        r.hitProt = 0;
        r.stun = 0;
      }
      G.standings();
      st.item = k;
      st.icount = k === 'turbo3' ? 3 : 0;
      const rv = G.racers.find(r => !r.me && r.place < st.place) || G.racers.find(r => !r.me);
      rv.item = k;
      try {
        G.useItem(st);
        G.useItem(rv);
        run(1.2);
      } catch (e) {
        bad.push(k + ': ' + e.message);
      }
    }
    return bad;
  });
  ok(all.length === 0, 'alle 14 Items im Rennen benutzbar (Spieler und KI) ' + all.join(' | '));
  // 6 3D icons
  const ic = await p.evaluate(() => {
    const G = window.__G;
    return G.IKEYS.filter(k => !(G.ITEM_PIC[k] || '').startsWith('data:image/'));
  });
  ok(ic.length === 0, '3D-Bild für jedes Item gerendert ' + ic.join(','));
  ok(errors.length === 0, 'keine Skriptfehler ' + errors.slice(0, 3).join(' | '));
  console.log(fails ? 'FEHLER: ' + fails : 'ALLES OK');
  await close();
  process.exit(fails ? 1 : 0);
})();
