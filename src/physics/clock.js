// ---------- fixed time step: the driving model always moves in steps of 1/120 s, whatever the frame rate ----------
// So a vehicle drives the same at 30, 60, 90 or 144 FPS. The physics may run up to one step ahead of the picture;
// physLerp() draws in between.
const PHYS = { h: 1 / 120, acc: 0, a: 1, max: 12 };
// true: put every racer between his last two physics steps for the picture (place and heading only); false: back again
function physLerp(on) {
  const a = PHYS.a;
  if (a >= 1) return;
  for (const r of racers) {
    if (r.ix === undefined || r.fall) continue;
    if (on) {
      if ((r.x - r.ix) ** 2 + (r.z - r.iz) ** 2 > 25) {
        r.lerp = false;
        continue;
      }
      r.lerp = true;
      r.sx = r.x;
      r.sz = r.z;
      r.sy = r.y;
      r.sh = r.h;
      r.svh = r.vh;
      r.x = r.ix + (r.x - r.ix) * a;
      r.z = r.iz + (r.z - r.iz) * a;
      r.y = r.iy + (r.y - r.iy) * a;
      r.h = r.ih + wrap(r.h - r.ih) * a;
      r.vh = r.ivh + wrap(r.vh - r.ivh) * a;
    } else if (r.lerp) {
      r.x = r.sx;
      r.z = r.sz;
      r.y = r.sy;
      r.h = r.sh;
      r.vh = r.svh;
      r.lerp = false;
    }
  }
}
// everybody drives with the same wishes for all small steps of this picture
function driveAll(dt, wishes) {
  PHYS.acc += dt;
  let steps = 0;
  while (PHYS.acc > 1e-7 && steps < PHYS.max) {
    steps++;
    PHYS.acc -= PHYS.h;
  }
  if (steps >= PHYS.max) PHYS.acc = 0;
  PHYS.a = Math.max(0, Math.min(1, 1 + PHYS.acc / PHYS.h));
  for (let s = 0; s < steps; s++)
    racers.forEach((r, i) => {
      if (s === steps - 1) {
        r.ix = r.x;
        r.iz = r.z;
        r.iy = r.y;
        r.ih = r.h;
        r.ivh = r.vh;
      }
      drive(r, PHYS.h, wishes[i]);
    });
}
