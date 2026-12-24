// ---------- one step of the whole race, once per picture (the driving inside runs in fixed small steps, clock.js) ----------
function step(dt) {
  const wish = playerCtl();
  if (RACE.wait) return;
  for (const r of racers) r.boostEdge = false;
  if (!RACE.go) {
    countdownStep(dt, wish.gas);
    return;
  }
  RACE.t += dt;
  rollStep(dt);
  driveAll(
    dt,
    racers.map(r => (r.me && !(AUTO || window.__auto) ? wish : aiCtl(r, dt)))
  );
  contactStep(dt);
  slipstreamStep(dt);
  gemTick(dt);
  gemHud();
  standings();
  TRACK.step(dt); // moving obstacles of the track
  boxesStep(dt);
  trapsStep(dt);
  flyersStep(dt);
  itemTrails();
  itemClocks(dt);
  incoming();
  hammerStep(dt);
}
