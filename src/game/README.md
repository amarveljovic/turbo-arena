# game – Ablauf eines Rennens
- `loading.js` Ladetor: Modelle holen, hochladen und alle Shader übersetzen, **bevor** das Rennen startet (`BOOT`).
- `state.js` `st` = der Spieler, `RACE` = Uhr und Phase, Fallen und Drohnen auf der Straße.
- `raceflow.js` Startaufstellung, Rangliste, Ziel, Ergebnis, Neustart. `countdown.js` Lampen und Raketenstart.
- `rules.js` Runden, Fortschritt, gemeinsame Helfer. `save.js` Spielstand `SAVE` (nur auf dem Gerät).
- `loop.js` Hauptschleife und Selbsttest `?bench=1` (steht am Ende der Liste und startet das Spiel).
