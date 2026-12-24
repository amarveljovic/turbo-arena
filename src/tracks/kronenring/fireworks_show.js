// ---------- fireworks behind the two castles, last lap only (reference 08) ----------
fireworkShow([1925, 2060], ({ shell, rocket, behind, GOLD, PALE, RUBY, PINK }) => {
  // left castle: golden spark rain (a wide shell, a bigger slow one whose sparks hang and glitter, a small third one)
  {
    const a = behind(-16, -252, 2000, 55, -8, 93);
    const b = behind(-16, -252, 2000, 66, 10, 101);
    const c = behind(-16, -252, 2000, 50, -26, 82);
    rocket(a, 76, 0.6, 0.6);
    shell(a, 0.6, 110, 91, 2.4, 1.9, 4.4, 1.0, GOLD, 0.26, 0, PALE, 0.8);
    rocket(b, 84, 1.0, 0.66);
    shell(b, 1.0, 180, 76, 3.3, 1.36, 5.4, 1.0, GOLD, 0.44, 1, PALE, 1);
    rocket(c, 64, 1.7, 0.55);
    shell(c, 1.7, 60, 46, 2.0, 2, 4.4, 0.9, GOLD, 0.26, 1, 0, 0.5);
  }
  // right castle: a smaller ruby bloom with a light core, then a few golden after-sparks
  {
    const a = behind(150, -175, 2030, 42, 22, 57);
    rocket(a, 44, 1.5, 0.5);
    shell(a, 1.5, 84, 42, 1.8, 2.1, 2.2, 0.8, RUBY, 0.16, 0, PINK, 0.6);
    shell(a, 1.5, 28, 17, 1.4, 2.1, 1.6, 0.7, PINK, 0.12, 0);
    [
      [1.95, -17, 60],
      [2.15, -25, 50],
      [2.35, -11, 68]
    ].forEach(([t0, lat, y]) =>
      shell(behind(150, -175, 2030, 36, lat, y), t0, 12, 17, 0.9, 2.6, 5, 0.75, GOLD, 0.12, 1)
    );
  }
});
