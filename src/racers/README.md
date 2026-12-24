# racers – die zwölf Fahrer
Ein Fahrer = Figur + Fahrzeug + Räder. Alle drei sind frei kombinierbar.
- `racers.js` Liste `racers`, Rennzustand `mkState`, Startplätze `GRID`, Schalter `PICK` (Garage offen) und `CER` (Siegerehrung), Edelstein-Regeln `GEM`.
- `parts.js` das Teile-Regal `PARTS`: jede Figur, jedes Fahrzeug und jeder Radsatz, einmal geladen (nur, was gebraucht wird).
- `assemble.js` setzt einen Fahrer aus dem Regal zusammen (`assemble`), wechselt Teile (`choosePart`, `chooseRider`), schaltet zwischen nah und fern (`detail`).
- `racer_paint.js` was alle drei Teile eines Fahrers gemeinsam haben: Farbe, Ausblenden, Schutzschimmer.

Wie die Teile zusammenpassen, steht im Modell selbst (Ankerpunkte: Sitz, Griffe, Radplätze, Auspuff), nicht im Code.
