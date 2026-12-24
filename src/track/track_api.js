// ---------- the contract between the shared game and one race track ----------
// The shared packages (physics, ai, hud, render, game ...) never name a building of one particular track. They read
//   - the geometry arrays from track/core.js (P, TG, NL, L, EL, CURV, at(), yawAt() ...),
//   - the section data the track package defines in its layout.js (SEC, WL, WF, TUN, ELV, GRASS, okR, inGap, openEdge, EDGE),
//   - and TRACK below: a few facts and hooks. A track package sets what it needs with Object.assign(TRACK, {...}).
// tools/build.py checks that every track package defines the names it owes. See src/track/README.md.
const TRACK = {
  // --- facts ---
  // folder name in src/tracks/, also the key of the best times
  id: '',
  // shown in the menu and on the pause card
  name: '',
  laps: 3,
  // point index where the winners' podium stands
  podium: 40,
  // strength of the sky light: outside, in a tunnel
  hemi: [1.15, 0.6],
  // overrides for the final picture (render/render.js): sat, vig, wb, con, bloom
  grade: {},
  // colours of what the wheels throw up: {dust, grass: [two]} (fx/recipes.js)
  ground: {},
  // building materials used by many meshes (render/static_batching.js keeps instanced copies apart)
  sharedMats: [],
  // race music in assets/sfx; loop: [start, end] in seconds if the file has a run-in (tools/musik_schleife.py)
  music: { file: 'music_race' },

  // --- race logic: called in the fixed world step, the same for all riders ---
  // moving obstacles and what they hit
  step(dt) {},
  // before every race
  reset() {},
  // extra road height besides the ramps (upper level, banked bend), metres above EL; set it in layout.js, building needs it
  floor: (i, lat) => 0,
  // side slope of the road (+ = driver's left side higher): vehicles and camera lean with it
  bank: i => 0,
  // where a rider who dropped into a shallow gap goes on: {i, o, h, say: message}; null = the guard carries him
  gapBack: r => null,
  // a gap without a bottom: whoever drops into it falls and is carried back by the guard
  deepGap: i => false,
  // last safe point -> point where the guard sets the rider down (behind a gap, never across a tower)
  rescueIdx: (r, i) => i,
  // what the road is made of: a name from UNTERGRUND (config/fahrwerte.js)
  surface: i => 'asphalt',
  // share of the usual gravity
  gravity: r => 1,
  // the AI sees an obstacle: lane beside it
  aiDodge: (r, lat, to) => to,
  // the AI at special places: which lane to take
  aiLane: (r, a, lat, to) => to,
  // may the AI drift here
  aiDrift: i => true,

  // --- drawing, sound, menu ---
  // moving scenery, once per picture; f = what the camera follows (x, ey, z)
  frame(dt, t, f) {},
  // graphics step 0..2 changed
  tier(k) {},
  // all files are there, just before the shader warm-up
  ready() {},
  // files the track needs before the start: job.glb, job.tex, job.item (game/loading.js)
  load(job) {},
  // 0..1: how loud the audience is, how much wind one hears, how many crystal bells ring (audio/ambience.js)
  crowd: i => 0,
  wind: i => 0,
  chimes: i => 0,
  // name of the place, for the performance read-out
  section: i => '',
  // extra lines on the mini map: line(svgId, i0, i1, side offset)
  map(line) {}
};
