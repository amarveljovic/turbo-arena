# fx – Effekte
Physik und Items melden nur, was passiert ist. Hier steht, wie es aussieht und sich anfühlt.
- `recipes.js` ein Rezept je Ereignis: `boom`, `driftFx`, `turboFx`, `landFx`, `wallFx`, `snowFx`, `iceFx` … (Rezepte des Spielers rufen auch die Haptik).
- `particles.js` alle Wolken, Sterne, Funken, Ringe und Splitter sind Vierecke **eines** Netzes (ein Zeichenaufruf). `emit(...)` fügt eins hinzu.
- `haptics.js` `buzz('turbo')`: kurze Vibration je Ereignis. Safari auf dem iPhone unterstützt das nicht, dort passiert nichts.
- `exhaust_flame.js` Turbo-Flammen an den Auspuffrohren (ein Zeichenaufruf für alle). `skid_marks.js` Reifenspuren. `fireworks.js` letzte Runde. `rain.js` Wetter-Item.
