# game – Ablauf, Regeln, Laden, Speichern
- `loading.js` `BUILD` (Version, nur hier erhöhen), Ladetor `loadSkins/warmUp/bootDone`. `state.js` `st`, `RACE`.
- `rules.js` Runden, Fortschritt `progOf`, `latOf`, Hilfen `fmt/flash/note`. `save.js` Spielstand `SAVE`. `raceflow.js` `reset/standings/finish/fillResults/restart`.
- `loop.js` Selbsttest `?bench=1`, Takt `pace`, Hauptschleife `loop` (zuletzt geladen, startet das Spiel).
