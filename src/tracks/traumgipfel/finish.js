// ---------- Traumgipfel: last step of building the world: with every lamp known, road, edges and land get their light ----------
roadBuild({
  looks: LOOKS,
  lookAt: i => placeAt(i).look,
  skip: inGap,
  tint: (i, o) => (placeAt(i).look === 'eis' ? 0.7 : 1) * (1 - 0.13 * Math.exp(-(((Math.abs(o) - 4.6) / 2.1) ** 2)))
});
edgesBuild();
landMesh(forgeMat({ far: true, rim: 0.1 }), landColour);
bakeStatic([SKY.g]);
