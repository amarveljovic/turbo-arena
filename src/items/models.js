// ---------- item models: how big each item is, how it lies in the HUD picture and what moves on it ----------
// One file from the forge (tools/forge/items.py) holds everything and it is there before the race starts, so nothing
// streams in later and no shader is built in the middle of a race. Every model is about one metre big; hand / rear /
// world = size in the raised hand, hanging behind the vehicle and out on the track (up = height of its middle above the
// road).
const ITEM_PARTS = {}; // part name -> {geometry, matrix, material}, filled by shelveItems()
const itemM = forgeMat({ env: 0.9, rim: 0.5 });
// single things / instanced ones (boxes, gems): one material must not serve both
const itemMany = forgeMat({ env: 0.9, rim: 0.5 });
const itemPart = (name, parent) => partOf(ITEM_PARTS[name], parent);
// a part that turns around the point (x,y,z)
function itemJoint(name, parent, x, y, z) {
  const joint = new T.Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  itemPart(name, joint);
  return joint;
}

const LOOK = {
  turbo: { part: 'turbo', world: 1.05, pic: [0.25, -0.45, -0.6] },
  hammer: { part: 'hammer', hand: 0.95, pic: [0.15, -0.55, -0.5] },
  comet: { part: 'rakete', hand: 0.8, world: 3.9, pic: [0.55, -0.85, 0.25] },
  oil: { part: 'flasche', rear: 0.95, world: 0.95, pic: [0.2, -0.35, -0.2] },
  mine: { part: 'bombe', rear: 0.9, world: 1.2, up: 0.53, pic: [0.2, -0.35, 0] },
  fakebox: {
    part: 'falsch_rahmen',
    rear: 0.62,
    world: 0.98,
    up: 1.3,
    pic: [0.3, -0.5, 0],
    moving(body) {
      itemPart('falsch_stern', body);
      body.add(new T.Mesh(boxG, fakeGlass));
    }
  },
  double: { part: 'doppel', hand: 0.75, pic: [0.15, -0.2, 0] },
  weather: { part: 'wetter', hand: 0.75, pic: [0.15, -0.35, 0] },
  curse: { part: 'krone', hand: 0.7, world: 1.35, pic: [0.5, 0, 0] },
  // four rotors, neighbours turn against each other
  drone: {
    part: 'drohne',
    hand: 0.72,
    world: 1.6,
    pic: [0.45, -0.55, 0],
    moving(body) {
      const rotors = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1]
      ].map(([x, z]) => itemJoint('drohne_rotor', body, x * 0.36, 0.115, z * 0.36));
      return t =>
        rotors.forEach((o, k) => {
          o.rotation.y = t * (k % 2 ? 34 : -34);
        });
    }
  },
  // two crystal wings over the mirror shell
  beetle: {
    part: 'kaefer',
    hand: 0.72,
    world: 1.35,
    pic: [0.5, -0.6, 0],
    moving(body) {
      const wings = [1, -1].map(s => {
        const o = itemJoint('kaefer_fluegel', body, s * 0.05, 0.3, -0.02);
        o.scale.x = s;
        return o;
      });
      return t =>
        wings.forEach((o, k) => {
          o.rotation.z = (k ? -1 : 1) * (0.45 + Math.sin(t * 58) * 0.5);
        });
    }
  },
  // the ring circles the ball the other way round
  gball: {
    part: 'ringkugel',
    hand: 0.72,
    world: 1.7,
    pic: [0.35, -0.3, 0.2],
    moving(body) {
      const ring = itemJoint('ringkugel_ring', body, 0, 0, 0);
      return t => {
        ring.rotation.set(0.32 + Math.sin(t * 4) * 0.1, t * 5, 0.3, 'XZY');
      };
    }
  },
  // it keeps an eye on its target and only rolls a little
  rball: {
    part: 'spuerkugel',
    hand: 0.72,
    world: 1.7,
    pic: [0.2, -0.55, 0],
    moving(body) {
      return t => {
        body.rotation.z = Math.sin(t * 9) * 0.22;
      };
    }
  },
  // three fingers; the second value is how far they are open (0..1)
  hook: {
    part: 'greifarm',
    rear: 0.95,
    world: 1.3,
    pic: [0.5, -0.8, 0],
    moving(body) {
      const fingers = [0, 1, 2].map(k => {
        const side = new T.Group();
        const joint = new T.Group();
        side.rotation.z = (k * Math.PI * 2) / 3;
        joint.position.set(0, 0.2, 0.06);
        side.add(joint);
        body.add(side);
        itemPart('greif_finger', joint).position.sub(joint.position);
        return joint;
      });
      return (t, open = 0.5) =>
        fingers.forEach(o => {
          o.rotation.x = 0.32 - open * 0.85;
        });
    }
  }
};
LOOK.turbo3 = LOOK.turbo;

// a complete item of the wanted size; userData.move(t,open) turns its moving parts
function itemModel(key, use = 'world', s = 1) {
  const L = LOOK[key];
  const g = new T.Group();
  const body = new T.Group();
  g.add(body);
  itemPart(L.part, body);
  body.scale.setScalar((L[use] ?? 1) * s);
  if (use === 'world') body.position.y = L.up || 0;
  g.userData.move = L.moving?.(body);
  return g;
}
const itemMove = (o, t, open) => o.userData.move?.(t, open);
// the rocket a racer turns into (its flame: rocketTick in items/worn.js)
function rocketModel() {
  const g = new T.Group();
  const m = itemModel('comet');
  m.position.y = 1.25;
  g.add(m);
  g.userData.move = t => {
    m.rotation.z = Math.sin(t * 3) * 0.14;
  };
  return g;
}

// what is thrown on the road: bomb, fake box or the oil flask, which breaks when it lands and leaves the puddle
function trapModel(type) {
  const g = new T.Group();
  const flying = itemModel(type);
  g.add(flying);
  S.add(g);
  if (type === 'oil') {
    const pool = new T.Group();
    itemPart('pfuetze', pool);
    pool.scale.setScalar(1.12);
    pool.visible = false;
    g.add(pool);
    g.userData.land = () => {
      flying.visible = false;
      pool.visible = true;
    };
  }
  return g;
}
// is a point near the camera and not behind it? (for things that are drawn in large numbers)
const EYE = new T.Vector3();
const inSight = (p, far) => {
  const x = p.x - cam.position.x;
  const z = p.z - cam.position.z;
  return x * x + z * z < far * far && x * EYE.x + z * EYE.z > -6;
};
// everything of the file onto the shelf, then what is drawn in large numbers
function shelveItems(gltf) {
  gltf.scene.traverse(o => {
    if (o.isMesh) ITEM_PARTS[o.name] = { ...partMesh(gltf.scene, o.name), material: itemM };
  });
  boxesBuild();
  gemsBuild();
}

const balls = [];
