// ---------- the parts shelf: every rider, vehicle and wheel set as it was loaded ----------
// Riders exist once (a skeleton can only sit in one seat); vehicles and wheels are shared: every racer builds his own
// meshes on the same geometry.
const PARTS = { rider: {}, vehicle: {}, wheels: {} };
// textures of the two scanned riders and their vehicles: no extra shine, sharp at a flat angle
function calmLook(root, scanned) {
  root.traverse(o => {
    if (!o.isMesh || o.geometry.attributes._mat) return;
    const m = o.material;
    m.envMapIntensity = 0.7;
    if (m.map) m.map.anisotropy = 4;
    if (scanned && m.map) {
      m.roughness = 1;
      m.metalness = 1;
    }
  });
}

// their wheels come with a painted-on tyre; the game draws it black, exact to the pixel (the vertex colour is the place
// on the wheel disc)
function blackTyre(root) {
  for (const n of ['rad', 'rad~']) {
    const o = root.getObjectByName(n);
    const m = (o.material = o.material.clone());
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        '{vec2 w=vColor.xy*2.-1.;float r=length(w),lug=step(0.,sin(atan(w.x,w.y)*16.))*smoothstep(.9,.96,r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0128)*(1.+.5*lug),smoothstep(.5,.56,r));}'
      );
    };
    m.customProgramCacheKey = () => 'tyre';
  }
}

function shelveRider(name, gltf) {
  const scene = gltf.scene;
  const def = RIDERS[name];
  const rig = RIG.make(scene, def.scale || 1);
  const B = rig.bones;
  const skins = [];
  const faces = [];
  calmLook(scene, true);
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.name.includes('~') ? (rig.far = o) : skins.push(o);
    if (o.morphTargetDictionary) faces.push(o);
  });
  // the arm in numbers: where the shoulder sits and how long it is (driver_pose.js reaches for things with it); toe =
  // how the foot stands at rest
  const len = B.LeftArm.X0.distanceTo(B.LeftForeArm.X0) + B.LeftForeArm.X0.distanceTo(B.LeftHand.X0);
  const s = B.LeftArm.X0;
  Object.assign(rig, {
    near: skins,
    faces,
    swing: swingRig(B),
    arm: { x: s.x, y: s.y, z: s.z, len },
    toe: def.scale ? 0.35 : 0.1,
    toy: !def.scale
  });
  PARTS.rider[name] = rig;
}
function shelveVehicle(id, gltf) {
  const s = gltf.scene;
  calmLook(s);
  PARTS.vehicle[id] = {
    near: partMesh(s, 'karosse'),
    far: partMesh(s, 'karosse~'),
    steer: partMesh(s, 'lenker'),
    mount: s.userData
  };
  if (s.getObjectByName('rad')) {
    blackTyre(s);
    shelveWheels(id, s, 'rad');
  }
}
function shelveWheels(id, scene, name = id) {
  PARTS.wheels[id] = { near: partMesh(scene, name), far: partMesh(scene, name + '~') };
}

// a racer can only be built when his three parts are there
const partsFor = r => PARTS.rider[r.name] && PARTS.vehicle[r.vehicle] && PARTS.wheels[r.wheels];
const racersReady = () => racers.every(r => r.model.built);
// called whenever a file has arrived: build everybody who has become complete
function partsArrived() {
  let fresh = false;
  for (const r of racers)
    if (!r.model.built && partsFor(r)) {
      assemble(r);
      fresh = true;
    }
  if (fresh) retakeHeads();
}
function loadParts() {
  for (const name in RIDERS)
    JOB.must(RIDERS[name].file, g => {
      shelveRider(name, g);
      partsArrived();
    });
  for (const id in VEHICLES)
    JOB.must('fahrzeuge/' + id, g => {
      shelveVehicle(id, g);
      partsArrived();
    });
  JOB.must('fahrzeuge/raeder', g => {
    for (const id in WHEELS) if (g.scene.getObjectByName(id)) shelveWheels(id, g.scene);
    partsArrived();
  });
}
