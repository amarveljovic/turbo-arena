// ---------- Traumgipfel: a fairy-tale mountain world at night, 3.2 km per lap, climbs from the lake (0 m) to the moon ridge (52 m) ----------
// festival straight by the lake -> lake bend -> glowing forest -> crystal cave -> snowy serpentines -> moon ridge with the big jump
// -> moon castle -> star observatory (tunnel) -> sky bridge high above the forest -> spiral around the dream tree -> ice field
// -> lantern village -> last bend. Control points [x east, z north, height] as seen on a map.
const PTS=(()=>{
  const S=1;
  const C=[
   [0,-150,0],[0,-90,0],[0,-30,0],[0,30,0],[0,90,0],                                                             // festival straight (heading north)
   [7,132,0],[26,160,0],[56,176,.4],[92,178,1],                                                                  // lake bend
   [134,166,2],[174,150,3.6],[214,156,5.4],[246,184,7],[260,224,8],[272,264,9],[302,292,10],[346,300,11.4],      // glowing forest: S-bends
   [390,290,13.6],[434,284,16],[474,298,18.4],[500,332,21],[506,374,23.6],                                       // crystal cave, out into the snow
   [502,416,26.4],[480,446,29],[446,452,31.4],[418,430,33.8],[406,394,36.4],                                     // serpentines: first hairpin
   [386,362,39],[350,350,41.4],[318,370,43.8],[306,408,46],                                                      // second hairpin
   [302,446,48],[280,476,49.6],[246,492,51],                                                                     // up to the ridge
   [214,512,52],[188,542,52.6],[162,573,52],[136,604,50.4],                                                      // moon ridge: ramp, canyon, landing
   [102,630,48.4],[58,634,47],[20,608,46],[8,564,45],                                                            // around the moon castle
   [22,522,43.6],[44,484,42],[46,442,40.4],[24,404,39],                                                          // observatory tunnel
   [2,368,37.6],[4,328,36],[30,294,34.4],[64,264,32.8],[90,228,31.4],[106,184,30],[128,142,28.4],[164,114,26.6], // sky bridge, crosses 28 m above the forest road
   [212,100,24.6],[262,95,22.4],[298,81,20.6],[312,46,18.6],[298,11,16.6],[262,-4,14.6],[227,11,12.8],[212,46,11.2],[227,81,9.8],[262,96,8.4],[299,82,7],[314,46,5.8],[304,6,4.8], // spiral around the dream tree
   [276,-30,4.2],[234,-46,4.4],[196,-66,4.6],                                                                    // ice field
   [172,-100,4],[172,-142,2.8],[162,-184,1.8],                                                                   // lantern village
   [130,-212,1],[88,-220,.4],[46,-212,0],[13,-187,0]];                                                           // last bend onto the straight
  const pts=C.map(([x,z,y])=>[-x*S,z*S,y]); // mirrored: three.js is right-handed, +x is the driver's left when heading +z
  return trackPath(pts,{x:0,z:-20})})();
