// ---------- Traumgipfel: last step of building the world: with every lamp known, road, edges and land get their light ----------
roadBuild({looks:LOOKS,lookAt:i=>placeAt(i).look,skip:inGap,tint:(i,o)=>TUN[i]?.92:1});
edgesBuild();
landMesh(forgeMat({far:true,rim:.1}),landColour);
bakeStatic([SKY.g]);
