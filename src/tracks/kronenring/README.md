# Kronenring – Burgring in der Abendsonne (2,2 km, 3 Runden)
- `points.js` der Weg. `layout.js` Abschnitte, Mauern, Podest auf der Wehrmauer, offene Kante der Glockenbrücke (`EDGE`: jeder feste Pfosten steht dort).
- `helpers.js`, `box_textures.js`, `soft_lights.js`, `emblems.js` Helfer, die nur diese Strecke braucht. `kit.js` Burg-Bausatz `KIT`.
- `sky_light.js` Himmel und Licht. `textures.js` Straße und Randsteine. `materials.js` Boden, Stein, Kupfer. `ramps.js` Rampen.
- `rampart.js` Wehrgang und zweite Linie. `stands.js` Tribünen. `tunnel.js` Burgtor und Werkstatt. `bell_tower.js`, `bell_model.js` Glocke. `outer_wall.js`, `castle_ring.js` Mauern und Burgen.
- `trees.js`, `garden.js`, `scenery.js` Bäume, Schlossgarten, Wasser und Kulissen. `critters.js` Tunnel-Arbeiter.
- `finish.js` fasst Festes zusammen. `fireworks_show.js` letzte Runde. `live.js` was im Rennen passiert (Haken in `TRACK`).

Steht etwas Neues an der offenen Kante, gehört es in `EDGE`, danach `node tests/edge_fall.js 3` (Soll: „KANTE DICHT“).
Neue Deko nimmt den Zufall `rnd4` aus `rampart.js`, nie `rnd()` (sonst verschieben sich alle Plätze).
