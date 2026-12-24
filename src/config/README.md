# config – alle Zahlen und Listen
- `fahrwerte.js` Fahrgefühl: `MAX`, `FAHR` (Antritt, Bremse, Lenkung, Haftung, Sprünge, Windschatten, Start), `DRIFTART` (Kart weit, Bike eng), `LADUNG`/`LV`/`BOOST` (Drift-Turbo),
  `GEFAELLE` (Berg und Tal), `STEIL` (Steilkurven), `UNTERGRUND` (Asphalt, nass, Erde, Schnee, Eis), `WAND`, `CONT`/`GEWICHT` (Rempler), Kamera `CAM`, Federn `OPT`, Flammen `FLAMME`.
- `garage.js` was man wählen kann: `RIDERS`, `VEHICLES`, `WHEELS` mit ihren Werten. `statsOf(r)` multipliziert Fahrer × Fahrzeug × Räder.
- `strecken.js` die Karten im Tab „Strecke“.

Hier ändern, nicht im Ablauf der Physik. Tests überschreiben Werte zur Laufzeit.
