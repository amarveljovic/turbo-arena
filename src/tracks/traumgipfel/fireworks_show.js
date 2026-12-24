// ---------- fireworks over the lake, last lap only ----------
fireworkShow([4990, 5090], ({ shell, rocket, GOLD, PALE, RUBY, PINK }) => {
  const CYAN = [0.3, 1.5, 2.1, 0.85];
  const VIO = [1.1, 0.5, 2.1, 0.85];
  [
    [150, 86, -60, 0.5, GOLD, PALE],
    [95, 72, -10, 1.0, CYAN, PALE],
    [175, 98, 10, 1.5, PINK, GOLD],
    [110, 80, 60, 2.1, VIO, CYAN],
    [60, 64, 100, 2.6, GOLD, RUBY],
    [160, 92, 90, 3.1, CYAN, PINK]
  ].forEach(([x, y, z, t, a, b]) => {
    rocket([x, y, z], y, t, 0.7);
    shell([x, y, z], t, 120, 72, 2.6, 1.7, 4.6, 1, a, 0.3, 1, b, 0.9);
  });
});
