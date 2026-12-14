# config – alle Zahlen zum Feintunen
- `fahrwerte.js`: `MAX`, `FAHR` (Antritt, Bremse, Lenkung, Haftung, Drift, Windschatten, Start), `DR/LADUNG/LV/BOOST`, `WAND`, `CONT/GEWICHT`, `UNTERGRUND`, Fahrerwerte `STATS` + `FAHRZEUGE/REIFEN/SET` + `statsOf()`, Kamera `CAM`, Optik/Federn `OPT`, Turbo-Flamme `FLAMME`.
Hier ändern, nicht im Code der Physik. Tests überschreiben Werte zur Laufzeit (`tests/physik.js`). Andere Pakete lesen nur.
