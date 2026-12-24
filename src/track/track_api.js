// ---------- the contract between the shared game and one race track ----------
// The shared packages (physics, ai, hud, render, game ...) never name a building of one particular track. They read
//   - the geometry arrays from track/core.js (P, TG, NL, L, EL, CURV, at(), yawAt() ...),
//   - the section data the track package defines in its layout.js (SEC, WL, WF, TUN, ELV, GRASS, okR, inGap, openEdge, EDGE),
//   - and TRACK below: a few facts and hooks. A track package sets what it needs with Object.assign(TRACK, {...}).
// tools/build.py checks that every track package defines the names it owes. See src/track/README.md.
const TRACK={
  id:'',                       // folder name in src/tracks/, also the key of the best times
  name:'',                     // shown in the menu and on the pause card
  laps:3,
  podium:40,                   // point index where the winners' podium stands
  hemi:[1.15,.6],              // strength of the sky light: outside, in a tunnel
  grade:{},                    // overrides for the final picture (render/render.js): sat, vig, wb, con, bloom
  ground:{},                   // colours of what the wheels throw up: {dust, grass:[two]} (fx/recipes.js)
  sharedMats:[],               // building materials used by many meshes (render/static_batching.js keeps instanced copies apart)
  // --- race logic (called in the fixed world step, same for all riders)
  step(dt){},                  // moving obstacles and what they hit
  reset(){},                   // before every race
  floor(i,lat){return 0},      // extra road height besides the ramps (upper level, banked bend), metres above EL; set it in layout.js, building uses it
  bank(i){return 0},           // side slope of the road at point i (+ = driver's left side higher): vehicles and camera lean with it
  gapBack(r){return null},     // where a rider who dropped into a shallow gap goes on: {i, o, h, say: message}; null = the guard carries him
  deepGap(i){return false},    // a gap without a bottom: whoever drops into it falls and is carried back by the guard
  rescueIdx(r,i){return i},    // last safe point -> point where the guard sets the rider down (behind a gap, never across a tower)
  surface(i){return 'asphalt'},   // what the road is made of here: a name from UNTERGRUND (config/fahrwerte.js)
  gravity(r){return 1},        // share of the usual gravity here
  aiDodge(r,lat,to){return to},     // AI sees this obstacle: lane beside it
  aiLane(r,a,lat,to){return to},    // AI at special places: which lane to take
  aiDrift(i){return true},          // may the AI drift here
  // --- drawing, sound, menu
  frame(dt,t,f){},             // moving scenery, once per picture; f = what the camera follows (x, ey, z)
  tier(k){},                   // graphics step 0..2 changed
  ready(){},                   // all files are there, just before the shader warm-up
  load(job){},                 // files the track needs before the start: job.glb, job.tex, job.item (game/loading.js)
  crowd(i){return 0},          // how loud the audience is at point i (0..1)
  wind(i){return 0},           // how much wind one hears at point i (0..1), audio/ambience.js
  chimes(i){return 0},         // how many little crystal bells ring at point i (0..1)
  music:{file:'music_race'},   // race music in assets/sfx; loop:[start, end] in seconds if the file has a run-in (tools/musik_schleife.py)
  section(i){return ''},       // name of the place, for the performance read-out
  map(line){},                 // extra lines on the mini map: line(svgId, i0, i1, side offset)
};
