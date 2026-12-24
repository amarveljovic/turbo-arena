// ---------- garage: rider, vehicle, wheels and track are chosen on tabs before the race ----------
// Every tab is one entry of TABS: what there is to choose, what is chosen now, what a tap does. The middle of the
// screen shows the real rider on the grid (camera: ui/podium.js, PICK), the bars show the values of the whole set
// (statsOf, config/garage.js).
const BARS = [
  ['Tempo', 'tempo', 0.97, 0.06],
  ['Beschleunigung', 'antritt', 0.88, 0.24],
  ['Gewicht', 'gewicht', 0.7, 0.85],
  ['Handling', 'lenk', 0.92, 0.16],
  ['Traktion', 'traktion', 0.85, 0.3],
  ['Mini-Turbo', 'mini', 0.9, 0.34]
]; // name, value, empty at, range (Erholung stays hidden)
const GARAGE = { tab: 'fahrer', heads: {}, parts: {}, bars: {} };
// pictures of vehicles and wheels are taken when their tab is opened for the first time
function partPicture(kind, id) {
  const k = kind + id;
  return GARAGE.parts[k] || (GARAGE.parts[k] = kind === 'vehicle' ? vehiclePicture(id) : wheelPicture(id));
}
const TABS = {
  fahrer: {
    label: 'Fahrer',
    cols: 4,
    list: () => Object.keys(RIDERS).map(n => ({ id: n, name: n.replace('Queen ', ''), img: GARAGE.heads[n] })),
    now: () => racers[0].name,
    pick(name) {
      chooseRider(name);
      SAVE.d.rider = name;
      SAVE.save();
    },
    head: () => [racers[0].name, RIDERS[racers[0].name].txt]
  },
  fahrzeug: {
    label: 'Fahrzeug',
    cols: 3,
    things: true,
    list: () => Object.keys(VEHICLES).map(id => ({ id, name: VEHICLES[id].name, img: partPicture('vehicle', id) })),
    now: () => racers[0].vehicle,
    pick(id) {
      choosePart('vehicle', id);
      SAVE.save();
    },
    head: () => [VEHICLES[racers[0].vehicle].name, VEHICLES[racers[0].vehicle].txt + '\n' + driftKind(racers[0]).txt]
  },
  raeder: {
    label: 'Räder',
    cols: 3,
    things: true,
    list: () => Object.keys(WHEELS).map(id => ({ id, name: WHEELS[id].name, img: partPicture('wheels', id) })),
    now: () => racers[0].wheels,
    pick(id) {
      choosePart('wheels', id);
      SAVE.save();
    },
    head: () => [WHEELS[racers[0].wheels].name, WHEELS[racers[0].wheels].txt]
  },
  strecke: {
    label: 'Strecke',
    cols: 2,
    wide: true,
    list: () => STRECKEN.map(s => ({ id: s.id, html: trackCard(s) })),
    now: () => TRACK.id,
    pick: travelTo,
    head: () => ['', '']
  }
};
const trackCard = s => {
  const b = SAVE.d.best[s.id];
  return (
    '<span class="gPic" style="background-image:url(' +
    fileUrl('tex/strecken/' + s.id + '.webp') +
    ')"></span><strong>' +
    s.name +
    '</strong><em>' +
    s.txt +
    '</em><span class="gFacts"><b>' +
    s.km +
    '</b><b>' +
    s.runden +
    ' Runden</b><b class="gStars">' +
    '✦'.repeat(s.stufe) +
    '<i>' +
    '✦'.repeat(3 - s.stufe) +
    '</i></b>' +
    (b ? '<b>Rekord ' + fmt(b) + '</b>' : '') +
    '</span>'
  );
};

function garageShow(tab) {
  const T0 = TABS[tab];
  GARAGE.tab = tab;
  const now = T0.now();
  const [title, text] = T0.head();
  const p = $('pick');
  p.classList.toggle('wide', !!T0.wide);
  $('gTabs').innerHTML = Object.entries(TABS)
    .map(
      ([id, t]) =>
        '<button data-tab="' +
        id +
        '" class="' +
        (id === tab ? 'on' : '') +
        '"><i class="gi gi-' +
        id +
        '"></i>' +
        t.label +
        '</button>'
    )
    .join('');
  const g = $('pkGrid');
  g.style.setProperty('--cols', T0.cols);
  g.innerHTML = T0.list()
    .map(
      e =>
        '<button data-id="' +
        e.id +
        '" class="' +
        (e.id === now ? 'on' : '') +
        '" aria-label="' +
        (e.name || e.id) +
        '">' +
        (e.html ||
          (e.img ? '<img alt=""' + (T0.things ? ' class="gThing"' : '') + ' src="' + e.img + '">' : '') +
            '<span>' +
            e.name +
            '</span>') +
        '</button>'
    )
    .join('');
  $('pkName').textContent = title;
  $('pkTxt').textContent = text;
  garageBars();
}
// the six values of rider x vehicle x wheels; a short green or red tail shows what the last tap changed
function garageBars() {
  const s = statsOf(racers[0]);
  $('pkBars').innerHTML = BARS.map(([label, key, lo, range]) => {
    const v = Math.max(0.06, Math.min(1, (s[key] - lo) / range)) * 100;
    const old = GARAGE.bars[key] ?? v;
    const d = v - old;
    GARAGE.bars[key] = v;
    return (
      '<div><span>' +
      label +
      '</span><i><b style="width:' +
      Math.min(v, old).toFixed(1) +
      '%"></b>' +
      (Math.abs(d) > 1
        ? '<u class="' + (d > 0 ? 'up' : 'down') + '" style="width:' + Math.abs(d).toFixed(1) + '%"></u>'
        : '') +
      '</i></div>'
    );
  }).join('');
}
function garagePick(tab, id) {
  TABS[tab].pick(id);
  if (tab !== 'strecke') {
    sfx('tick');
    garageShow(tab);
  }
}
function garageOpen(tab = GARAGE.tab) {
  if (!BOOT.ready) return;
  if (!Object.keys(GARAGE.heads).length && MM.url.length)
    racers.forEach((r, k) => {
      if (MM.url[k]) GARAGE.heads[r.name] = MM.url[k];
    });
  PICK.on = true;
  PICK.a = Math.PI;
  $('pick').classList.add('on');
  garageShow(tab);
}
function garageClose() {
  PICK.on = false;
  $('pick').classList.remove('on');
  safely('heads', mkHeads);
  menuLabels();
}
function menuLabels() {
  $('sPick').lastChild.textContent = 'Garage: ' + racers[0].name;
  $('sTrack').lastChild.textContent = 'Strecke: ' + TRACK.name;
  const l = $('trackLine');
  if (l) l.textContent = TRACK.name + ' · ' + LAPS + ' Runden';
}

// ---------- another track is another game file: remember the choice, show the travel picture, load the page again ----------
function travelTo(id) {
  const s = STRECKEN.find(q => q.id === id);
  if (!s || id === TRACK.id) return;
  try {
    localStorage.setItem('ta_track', id);
    sessionStorage.setItem('ta_travel', id);
  } catch (e) {}
  travelShow(s);
  setTimeout(() => location.reload(), 420);
}
function travelShow(s) {
  const e = $('travel');
  e.style.backgroundImage = 'url(' + fileUrl('tex/strecken/' + s.id + '.webp') + ')';
  $('travelName').textContent = s.name;
  e.classList.add('on');
}
// called once when everything is loaded: after a journey the menu opens where it was left
function menuReady() {
  menuLabels();
  let t = null;
  try {
    t = sessionStorage.getItem('ta_travel');
    sessionStorage.removeItem('ta_travel');
  } catch (e) {}
  $('travel').classList.remove('on');
  if (t) garageOpen('strecke');
}

$('sPick').addEventListener('click', e => {
  e.stopPropagation();
  garageOpen('fahrer');
});
$('sTrack').addEventListener('click', e => {
  e.stopPropagation();
  garageOpen('strecke');
});
$('pkOk').addEventListener('click', garageClose);
$('gTabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) garageShow(b.dataset.tab);
});
$('pkGrid').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) garagePick(GARAGE.tab, b.dataset.id);
});
// drag beside the panels to turn the vehicle
{
  const p = $('pick');
  let x = null;
  p.addEventListener('pointerdown', e => {
    if (!e.target.closest('.gBox')) {
      x = e.clientX;
      PICK.dn = true;
    }
  });
  addEventListener('pointerup', () => {
    x = null;
    PICK.dn = false;
  });
  p.addEventListener('pointermove', e => {
    if (x !== null) {
      PICK.a -= (e.clientX - x) * 0.012;
      x = e.clientX;
    }
  });
}
// the saved choice counts from the first moment on (the models are put together as soon as their files are there)
if (RIDERS[SAVE.d.rider]) chooseRider(SAVE.d.rider);
dress(racers[0]);
menuLabels();
