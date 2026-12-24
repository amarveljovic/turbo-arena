// ---------- Kronenring: a floodlit stadium in the courtyard of a wide castle ----------
// figure eight: start straight north -> stadium (long right bend) -> castle gate + workshop tunnel -> rising rampart
// with two levels
// -> bell bridge 14 m above the start straight -> descent along the outer wall -> final ramp -> last left bend
// Kronenring: figure-eight through a castle courtyard; the bell bridge crosses over the start straight
const PTS = (() => {
  const S = 1.2;
  const C = [
    [0, -20, 0],
    [0, 20, 0],
    [0, 60, 0],
    [0, 100, 0], // start straight (heading north)
    [2.6, 119.4, 0],
    [10.0, 137.5, 0],
    [22.0, 153.0, 0],
    [37.5, 165.0, 0],
    [55.6, 172.4, 0],
    [75.0, 175.0, 0],
    [94.4, 172.4, 0],
    [112.5, 165.0, 0],
    [128.0, 153.0, 0],
    [140.0, 137.5, 0],
    [147.4, 119.4, 0],
    // stadium: long right bend on a true circle (R 90 m), three lines; reference bend for the drift test
    [150.0, 100.0, 0],
    [153, 60, 0],
    [159, 20, 0],
    [155, -20, 0],
    [145, -58, 0], // castle gate + workshop tunnel
    [126, -94, 1.2],
    [94, -113, 3],
    [62, -104, 5],
    [48, -74, 7],
    [56, -38, 9],
    [63, -4, 10.8],
    [62, 30, 12.4], // rampart: rising S, two levels
    [46, 57, 13.6],
    [14, 72, 14.2],
    [-24, 74, 14.2],
    [-56, 64, 13.8], // bell bridge over the start straight
    [-82, 40, 12.2],
    [-96, 4, 10],
    [-98, -34, 7.2],
    [-90, -70, 4.2], // descent along the outer wall to the final ramp
    [-70, -104, 1.4],
    [-40, -122, 0],
    [-12, -112, 0],
    [-1, -62, 0]
  ]; // last left bend onto the straight
  // mirrored: three.js is right-handed, +x is the driver's left when heading +z
  const pts = C.map(([x, z, y]) => [-x * S, z * S, y]);
  return trackPath(pts, { x: 0, z: -24 });
})(); // the start line lies on the straight, heading north at z = -24
