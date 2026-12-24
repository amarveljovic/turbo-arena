# Traumgipfel – Märchennacht im Gebirge (3,2 km, 2 Runden)
Vom See (0 m) zum Mondgrat (52 m): Leuchtwald, Kristallhöhle, Serpentinen im Schnee, Mondsprung über die Schlucht, Spirale um den Traumbaum.
- `points.js` der Weg. `layout.js` Orte, Breite, Steilkurven, Sprünge, Hindernisse und alle Haken in `TRACK`.
- `road_looks.js` sieben Straßenbilder (`tools/forge/surfaces.py`). `edges.js` alles, was an der Straße entlangläuft: Leuchtkanten, Randsteine, Mauern, Geländer, Tunnel.
- `land_shape.js` Form und Farbe der Berge. `lake.js` der See. `night_sky.js` Himmel, Mond, Polarlicht, Sternschnuppen, Wolkenmeer.
- `props.js` welche Teile es gibt, `planting.js` wo sie stehen, `crowd.js` Tribünen und Riesenfans, `figures.js` alles, was sich bewegt.
- `finish.js` letzter Schritt: Lampenlicht einrechnen. `fireworks_show.js` letzte Runde. `live.js` was im Rennen passiert.

Modelle: `tools/forge/traum_natur.py`, `traum_bauten.py`, `traum_wunder.py`.
