// ---------- Kronenring: last step of building the scenery: shared stone, photo textures, merging what never moves ----------
// v17: every copy of the two stone materials becomes the one shared material again (they only differed by being a
// copy), then the photo textures are queued for them
S.traverse(o => {
  const m = o.material;
  if (
    m &&
    !Array.isArray(m) &&
    m !== stoneM &&
    m !== stoneD &&
    m.map &&
    m.map.source === stoneT.source &&
    !m.emissiveMap
  )
    o.material = m.userData.dark ? stoneD : stoneM;
});
TXA.push(
  [
    'stone_col',
    1,
    t => {
      stoneM.map = t;
      stoneM.color.set('#fff6ea');
      stoneM.needsUpdate = true;
      stoneW.map = t;
      stoneW.color.set('#dcae80');
      stoneW.needsUpdate = true;
      for (const m of KIT.stoneLike) {
        m.map = t;
        m.needsUpdate = true;
      }
    }
  ],
  [
    'stone_nor',
    0,
    t => {
      stoneM.normalMap = t;
      stoneM.normalScale.set(1.1, 1.1);
      stoneM.needsUpdate = true;
    }
  ],
  [
    'stoned_col',
    1,
    t => {
      stoneD.map = t;
      stoneD.color.set('#f3e9da');
      stoneD.needsUpdate = true;
      MECH.wallTex && MECH.wallTex(t);
    }
  ],
  [
    'stoned_nor',
    0,
    t => {
      stoneD.normalMap = t;
      stoneD.normalScale.set(0.8, 0.8);
      stoneD.needsUpdate = true;
      MECH.wallNor && MECH.wallNor(t);
    }
  ]
);
bakeStatic([
  BELLG.userData.g,
  MECH.fly,
  MECH.g1,
  MECH.g2,
  MECH.g3,
  MECH.cw,
  ...MECH.more.map(w => w[0]),
  ...KEEPFLAG,
  ...clouds,
  sunF,
  sunH,
  MAPM.hills,
  CASTLE.keep
]);

if (MECH.bake) MECH.bake();
if (BELLG.userData.piv) {
  BELLG.userData.piv.userData.keep = true;
  bake(BELLG.userData.g);
}
