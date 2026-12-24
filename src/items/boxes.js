// ---------- item boxes: rows of crystal cubes across the road, inside a glowing star that always looks at you ----------
const BOX_O = [-9, -6, -3, 0, 3, 6, 9];
const BOX_DBL_O = [-6, 6];
const BOX_APPEAR = 1.2;
const BOX_BACK = 0.3;
// lanes of a row; of these the stacked pairs (a twin 1.55 m above, one pick-up = two items); back after .3 s, pick-up
// radius 2.3 m
const BOX_R2 = 5.2;
const ROWS = SEC.boxRows.map(r => r.i); // a track row may name its own lanes: {i, o:[...], dbl:[...]}
const boxes = [];
SEC.boxRows.forEach(({ i, o: lanes = BOX_O, dbl = BOX_DBL_O }) =>
  lanes.forEach(o => {
    const put = (up, more) => {
      const p = at(i, o, 1.3 + up + rampH(i, o));
      const m = new T.Object3D();
      m.position.copy(p);
      m.scale.setScalar(0.01);
      const b = { m, i, o, p, t: 0, ph: Math.random() * 6, ...more };
      boxes.push(b);
      return b;
    };
    const b = put(0, { dbl: dbl.includes(o) });
    if (b.dbl) put(1.55, { tw: b });
  })
);

// the glass: clear when you look straight through, a rainbow where the light only grazes it. Only front sides are
// drawn, once.
const boxG = RB(1.34, 1.34, 1.34, 0.2, 2);
function glassMat(tint) {
  const m = new T.MeshBasicMaterial({ color: tint, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => {
    s.uniforms.uT = FORGE.time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGN,vGV,vGP;')
      .replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
#ifdef USE_INSTANCING
 vGN=normalMatrix*mat3(instanceMatrix)*normal;
#else
 vGN=normalMatrix*normal;
#endif
 vGV=-mvPosition.xyz;vGP=position;`
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGN,vGV,vGP;uniform float uT;')
      .replace(
        '#include <opaque_fragment>',
        `float graze=1.-clamp(dot(normalize(vGN),normalize(vGV)),0.,1.);
vec3 rainbow=.5+.5*cos(6.2832*(graze*.6+vGP.y*.32+vGP.x*.22+uT*.1+vec3(.02,.36,.62)));
outgoingLight=mix(rainbow,vec3(1.),graze*graze*.5)*diffuseColor.rgb*1.15;diffuseColor.a=.42+.4*graze*graze;
#include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'boxglass';
  return m;
}
const boxGlass = glassMat('#ffffff');
const fakeGlass = glassMat('#ff8fb8'); // the fake box: the same glass, a touch too pink

const boxI = {};
const BOX_SEE = 170;
const BOXM = { star: new T.Matrix4(), out: new T.Matrix4() };
const manyOf = (geometry, material, n) => {
  const q = new T.InstancedMesh(geometry, material, n);
  q.frustumCulled = false;
  q.instanceMatrix.setUsage(T.DynamicDrawUsage);
  S.add(q);
  return q;
};
function boxesBuild() {
  boxI.frame = manyOf(ITEM_PARTS.box_rahmen.geometry, itemMany, boxes.length);
  boxI.star = manyOf(ITEM_PARTS.box_stern.geometry, itemMany, boxes.length);
  boxI.glass = manyOf(boxG, boxGlass, boxes.length);
  boxI.glass.renderOrder = 3;
}
// each frame: pop up or shrink away, float, sparkle; only boxes near the camera and in front of it are handed to the
// graphics chip
function boxTick(dt, t) {
  if (!boxI.glass) return;
  const open = (RACE.go && RACE.t >= BOX_APPEAR) || RACE.wait || !RACE.go;
  const { star, out } = BOXM;
  let n = 0;
  for (const b of boxes) {
    const on = open && b.t <= 0;
    const m = b.m;
    const s = m.scale.x;
    m.scale.setScalar(s + ((on ? 1 : 0.01) - s) * Math.min(1, dt * (on ? 9 : 24)));
    if (m.scale.x < 0.02 || !inSight(b.p, BOX_SEE)) continue;
    m.rotation.set(Math.sin(t * 0.7 + b.ph) * 0.12, t * 0.55 + b.ph, Math.cos(t * 0.6 + b.ph) * 0.1);
    m.position.y = b.p.y + Math.sin(t * 1.6 + b.ph) * 0.14;
    m.updateMatrix();
    boxI.glass.setMatrixAt(n, m.matrix);
    boxI.frame.setMatrixAt(n, out.multiplyMatrices(m.matrix, ITEM_PARTS.box_rahmen.matrix));
    star.makeRotationY(Math.atan2(cam.position.x - b.p.x, cam.position.z - b.p.z) - m.rotation.y);
    boxI.star.setMatrixAt(n, out.multiplyMatrices(m.matrix, star).multiply(ITEM_PARTS.box_stern.matrix));
    n++;
    if (on && dice() < dt * 0.9 && inView(b.p, 60)) twinkleFx(b.p, 1.4);
  }
  for (const k in boxI) {
    boxI[k].count = n;
    boxI[k].instanceMatrix.needsUpdate = true;
  }
}

// whoever touches a box first gets it (in a new order every time); those who already carry something pass through, but
// the box is gone
const boxOrder = Object.keys(RIDERS).map((_, i) => i);
function boxesStep(dt) {
  for (let k = boxOrder.length - 1; k > 0; k--) {
    const j = (Math.random() * (k + 1)) | 0;
    [boxOrder[k], boxOrder[j]] = [boxOrder[j], boxOrder[k]];
  }
  for (const b of boxes) {
    if (b.t > 0) {
      b.t -= dt;
      continue;
    }
    if (RACE.t < BOX_APPEAR || b.tw) continue;
    for (const k of boxOrder) {
      const r = racers[k];
      const far = dist2(r, b.p);
      if (r.fin || far >= BOX_R2 || r.y >= 2.8 || r === b.who) continue; // the last one has to leave first
      boxTaken(b, r);
      break;
    }
    if (b.who && dist2(b.who, b.p) >= BOX_R2 * 1.6) b.who = null;
  }
}
function boxTaken(b, r) {
  b.t = BOX_BACK;
  b.who = r;
  if (b.dbl) boxes.find(q => q.tw === b).t = BOX_BACK;
  if (r.item2 || r.roll > 0) {
    if (r.me) {
      flash('Box weggeschnappt!', '#ffe9a8');
      sfx('pop');
    }
  } else {
    if (r.place === 1 && NOUSE1.includes(r.item)) {
      r.item = null;
      r.icount = 0;
      if (r.me) {
        hudItem();
        flash('Item weggeworfen: neue Chance', '#ffe9a8');
      }
    }
    giveItem(r, b.dbl);
  }
  const near = dist2(r, st);
  if (near < 1200) boxFx(b.p);
  if (r.me) buzz('item');
  else if (near < 300) sfx('tick');
}
