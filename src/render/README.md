# render – Zeichnen, Kamera, Nachbearbeitung, Qualitätsstufen
- `static_batching.js` Statik zusammenfassen (`bakeStatic/plainBake`), Culling-Helfer.
- `racer_frame.js` Kamera-Zustand + Bildupdate je Fahrer: `hangTick` (hängendes Item), `orbTick`, `poseRider`, Turbo-Flamme `flameTick`.
- `render.js` `render()` (Kamera inkl. Rückblick, Tunnel-Licht), Composer/Bloom/Farbkorrektur `comp/bloom/grade`.
- `quality_perf.js` Stufen `TIERS`, `quality()`, FPS-Anzeige `PERF`, Grafik-Menü `GFX`. Budgets: Skill `rendering-and-performance`.
