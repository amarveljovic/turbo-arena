# physics – Fahrphysik (feste Schritte, 1/120 s)
Werte stehen in `config/fahrwerte.js`; Modell in `docs/ARCHITEKTUR.md`. Skill: `gameplay-and-physics`.
- `walls_respawn.js` Wandgrenzen `wallLim/wallKeep`, Sturz `startFall`, `respawn`, `edgePush` (v24.9: Pfeiler, Pfosten und Türme an der offenen Kante der Glockenbrücke sind fest, Liste `EDGE` in `track/track.js`). `drive.js` `drive(r,dt,c)` die Fahrphysik eines Fahrers.
- `step.js` `step(dt)` (Eingabe, KI, Physik, Items, Treffer), `statsOf`-Hilfen `massOf/surfOf`, `PHYS`, `physLerp` (Zeichnen zwischen Schritten), `incoming` (Warnung).
