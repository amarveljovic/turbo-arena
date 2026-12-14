# physics – Fahrphysik (feste Schritte, 1/120 s)
Werte stehen in `config/fahrwerte.js`; Modell in `docs/ARCHITEKTUR.md`. Skill: `gameplay-and-physics`.
- `walls_respawn.js` Wandgrenzen `wallLim/wallKeep`, Sturz `startFall`, `respawn`. `drive.js` `drive(r,dt,c)` die Fahrphysik eines Fahrers.
- `step.js` `step(dt)` (Eingabe, KI, Physik, Items, Treffer), `statsOf`-Hilfen `massOf/surfOf`, `PHYS`, `physLerp` (Zeichnen zwischen Schritten), `incoming` (Warnung).
