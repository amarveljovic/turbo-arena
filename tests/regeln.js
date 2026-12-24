// node tests/regeln.js [seite]   Spielregeln einzeln nachgestellt: Edelsteine, Itemboxen, Wurfrichtung, Kugeln und Bombe, Trefferstufen.
// Die Abwehr und der Einsatz aller 14 Items stehen in items14.js. Soll: "ALLE BESTANDEN".
(async () => {
  const { p, errors, close } = await require('./lib/spiel').open(process.argv[2]);
  const results = await p.evaluate(() => {
    const G = window.__G;
    const { st, racers } = G;
    window.__seed(7);
    const rivals = racers.filter(r => !r.me);
    const out = [];
    const ok = (name, good, info) =>
      out.push({ name, good: !!good, info: info === undefined ? '' : JSON.stringify(info) });
    const round = v => +v.toFixed(2);
    const start = G.idw(G.SEC.start0 ? G.SEC.start0 + 20 : 20);

    // Spieler allein auf der Strecke, Gegner parken ohne Item
    const alone = (i = start, lat = 0, spd = 0) => {
      window.__place(G, i, lat, spd);
      rivals.forEach(r =>
        Object.assign(r, { x: 9e3, z: 9e3, go: false, spd: 0, item: null, item2: null, roll: 0, ct: 0 })
      );
      G.balls.length = G.traps.length = 0;
      Object.assign(st, { item: null, item2: null, roll: 0, hitProt: 0 });
      G.inp.aimY = 0;
    };
    const run = seconds => {
      for (let i = 0; i < seconds * 60; i++) G.step(1 / 60);
    };
    const heal = r => Object.assign(r, { stun: 0, recover: 0, hitProt: 0, spinA: 0, dbl: 0 });
    // Abstand eines Dings vor (+) oder hinter (-) dem Spieler
    const ahead = o => (o.x - st.x) * Math.sin(st.vh) + (o.z - st.z) * Math.cos(st.vh);

    // ---------- Edelsteine ----------
    const topSpeed = gems => {
      alone(start, 0, 30);
      for (let i = 0; i < 240; i++) {
        Object.assign(st, { gems, boost: 0 }); // Turbofelder auf dem Weg zählen nicht
        G.inp.steer = window.__follow(G, st);
        G.step(1 / 60);
      }
      return st.spd;
    };
    const slow = topSpeed(0);
    const fast = topSpeed(10);
    ok('Zehn Edelsteine machen schneller, höchstens 8 %', fast > slow * 1.02 && fast < slow * 1.08, [
      round(slow),
      round(fast)
    ]);

    alone();
    st.gems = 10;
    const first = G.hitRacer(st, 'mine');
    const second = G.hitRacer(st, 'ball');
    ok(
      'Zwei Treffer im selben Moment zählen als einer und kosten drei Edelsteine',
      first && !second && st.gems === 7,
      st.gems
    );
    ok('Nach dem Treffer gibt es gut drei Sekunden Schutz', st.hitProt > 3 && st.hitProt < 4, round(st.hitProt));
    const chain = [st.gems];
    for (let i = 0; i < 3; i++) {
      heal(st);
      G.hitRacer(st, 'ball');
      chain.push(st.gems);
    }
    ok('Ohne Schutz kostet jeder Treffer wieder, nie unter null', chain.join() === '7,4,1,0', chain);

    alone();
    const gem = G.gems[0];
    gem.t = 0;
    gem.m.visible = true;
    st.gems = 3;
    Object.assign(st, { x: gem.m.position.x, z: gem.m.position.z, idx: gem.i, ey: G.EL[gem.i] });
    G.step(1 / 60);
    ok('Edelstein wird eingesammelt und angezeigt', st.gems === 4 && +G.$('gemN').textContent === 4, st.gems);

    // ---------- Itemboxen ----------
    const single = G.boxes.find(b => !b.tw && !b.dbl);
    const double = G.boxes.find(b => b.dbl);
    const touch = box => {
      box.t = 0;
      box.who = null;
      const q = G.at(box.i, box.o);
      Object.assign(st, { x: q.x, z: q.z, idx: box.i, ey: G.EL[box.i], y: G.rampH(box.i, box.o), spd: 0, roll: 0 });
      G.step(1 / 60);
    };
    alone();
    touch(single);
    ok('Itembox gibt ein Item', single.t > 0 && st.roll > 0 && !st.rollItem2);
    run(0.6);
    ok('Itembox kommt schnell wieder', single.t <= 0);
    alone();
    Object.assign(st, { item: 'turbo', item2: 'oil' });
    touch(single);
    ok(
      'Volle Hände: Die Box geht auf, die Items bleiben',
      single.t > 0 && st.item === 'turbo' && st.item2 === 'oil' && !(st.roll > 0)
    );
    if (double) {
      alone();
      touch(double);
      st.roll = 0.01;
      run(0.1);
      ok('Doppelbox gibt zwei Items', st.item && st.item2, [st.item, st.item2]);
    }

    // ---------- Wurfrichtung mit dem Stick ----------
    const drop = (item, aim) => {
      alone(start, 0, 25);
      run(0.2);
      G.grant(st, item);
      G.inp.aimY = aim;
      G.useItem(st);
      G.inp.aimY = 0;
      return ahead(G.traps[G.traps.length - 1].to);
    };
    const bombFront = drop('mine', -1);
    const bombBack = drop('mine', 0);
    ok(
      'Bombe: Stick hoch wirft nach vorne, sonst liegt sie hinten',
      bombFront > 10 && bombBack < -3 && bombBack > -8,
      [bombFront, bombBack].map(round)
    );
    const oilBack = drop('oil', 0);
    ok('Öl landet ohne Stick hinten', oilBack < -3, round(oilBack));

    // Ein Gegner vor dem Spieler, damit Zielsucher ein Ziel haben
    const withTarget = () => {
      alone(start, 0, 25);
      const i = G.idw(start + 60);
      const q = G.at(i, 0);
      Object.assign(rivals[0], {
        x: q.x,
        z: q.z,
        idx: i,
        ey: G.EL[i],
        y: G.rampH(i, 0),
        go: true,
        lap: st.lap,
        spd: 20
      });
      rivals[0].vh = rivals[0].h = G.yawAt(i);
      racers.forEach(r => (r.prog = r === st ? 1 : r === rivals[0] ? 30 : -50));
      G.standings();
    };
    for (const item of ['beetle', 'rball']) {
      withTarget();
      G.grant(st, item);
      G.useItem(st);
      const flying = item === 'beetle' ? G.specials[G.specials.length - 1] : G.balls[G.balls.length - 1];
      let nearest = 99;
      for (let i = 0; i < 6 && flying; i++) {
        G.step(1 / 60);
        nearest = Math.min(nearest, ahead(flying.mesh.position));
      }
      ok(`${item} startet nach vorne, nie hinter dem Fahrzeug`, flying && nearest > -0.6, round(nearest));
    }

    // ---------- Kugeln und Bombe ----------
    alone(start, 0, 20);
    G.grant(st, 'rball');
    G.inp.aimY = 1;
    G.useItem(st);
    G.inp.aimY = 0;
    const back = G.balls[0];
    ok(
      'Spürkugel mit Stick runter: gerade nach hinten, ohne Ziel',
      back && !back.target && back.dx * Math.sin(st.h) + back.dz * Math.cos(st.h) < -0.9
    );

    alone(start, 0, 20);
    G.grant(st, 'gball');
    G.useItem(st);
    const ring = G.balls.find(b => b.type === 'gball');
    const [dx, dz] = [ring.dx, ring.dz];
    ring.dx = dx * Math.cos(0.7) - dz * Math.sin(0.7);
    ring.dz = dx * Math.sin(0.7) + dz * Math.cos(0.7);
    let bounces = 0;
    for (let i = 0; i < 2000 && G.balls.includes(ring); i++) {
      G.step(1 / 60);
      bounces = Math.max(bounces, ring.bounces);
    }
    ok('Ringkugel prallt dreimal ab und ist beim vierten Mal weg', bounces === 4 && !G.balls.includes(ring), bounces);

    withTarget();
    G.grant(st, 'rball');
    G.useItem(st);
    const hunter = G.balls.find(b => b.target);
    if (hunter) G.bombBlow(hunter.mesh.position.clone(), st, null);
    ok('Eine Bombe räumt eine Spürkugel ab', hunter && !G.balls.includes(hunter));

    // ---------- Treffer ----------
    const stun = type => {
      const r = rivals[2];
      heal(r);
      Object.assign(r, { fin: false, fall: 0, item: null, item2: null });
      G.hitRacer(r, type);
      return round(r.stun);
    };
    const levels = ['slip', 'ball', 'drone', 'mine'].map(stun);
    ok(
      'Drei Trefferstufen: leicht, mittel, schwer',
      levels[0] < levels[1] && levels[1] === levels[2] && levels[2] < levels[3],
      levels
    );
    ok('Kein Treffer hält länger als 2,5 Sekunden auf', Math.max(...levels) <= 2.5);
    return out;
  });
  for (const r of results) console.log(`${r.good ? 'OK  ' : 'FEHLER'} ${r.name} ${r.info}`);
  const failed = results.filter(r => !r.good).length + errors.length;
  console.log(failed ? failed + ' FEHLER' : 'ALLE BESTANDEN');
  await close();
  process.exit(failed ? 1 : 0);
})();
