# physics – das Fahrmodell (feste Schritte, 1/120 s)
Zahlen in `config/fahrwerte.js`, das Modell in Worten in `docs/ARCHITEKTUR.md`.
- `step.js` ein Schritt des ganzen Rennens je Bild: Eingabe, KI, Fahren, Items, Hindernisse, Regeln.
- `clock.js` zerlegt die Zeit in feste Schritte (`driveAll`) und glättet nur fürs Zeichnen (`physLerp`).
- `drive.js` ein Schritt für einen Fahrer. Ruft der Reihe nach die Bausteine; was alle brauchen, steht in `CAR`.
  - `steering.js` Lenkung, Haftung, Steilkurven. `drift.js` Hüpfer, Drift, Ladung, Drift-Turbo, Trick.
  - `speed.js` Turbo-Felder, Gras, Höchsttempo, Motor, Bremse, Steigung. `height.js` Rampen, Lücken, Sprung und Landung.
  - `walls.js` Mauern und Pfosten. `fall.js` Sturz und Rückkehr.
  - `surface.js` kleine Helfer: Untergrund unter den Rädern, Masse, Steigung.
- `contact.js` Rempler und Windschatten zwischen Fahrern.
