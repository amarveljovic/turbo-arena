# render – ein Bild
- `render.js` `render()`: alles, was sich bewegt, dann Kamera, Licht, Anzeigen (`hud/race_hud.js`), am Ende Leuchten und Farbkorrektur.
- `racer_frame.js` setzt jeden Fahrer dorthin, wo ihn die Physik hat, und lässt Fahrzeug und Figur sich bewegen; ferne Fahrer seltener.
- `race_camera.js` Verfolgerkamera mit Federn, Rückblick, Wand- und Sturzverhalten, Zittern.
- `view.js` was die Kamera sieht: feste Teile außerhalb des Bildes werden nicht gezeichnet.
- `static_batching.js` fasst feste Kulissen nach Material und Kartenfeld zusammen, spart Shader-Wechsel.
- `quality_perf.js` Qualitätsstufen `TIERS`, automatische Anpassung, FPS-Anzeige. Budgets stehen im Skill `rendering-and-performance`.
