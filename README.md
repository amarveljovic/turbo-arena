# Turbo Arena

Ein 3D-Arcade-Rennspiel im Querformat für Handy und Laptop, gebaut mit [three.js](https://threejs.org), ohne Spiel-Engine.

- **Zwei Strecken:** *Kronenring* (Burgring in der Abendsonne) und *Traumgipfel* (Märchennacht im Gebirge, 3,2 km pro Runde).
- **Eigene Garage:** 12 Fahrer, 12 Fahrzeuge und 10 Radsätze, jede Mischung ist erlaubt und fährt sich anders.
- **14 Items**, Drift-Turbo in drei Stufen, Karts driften weit, Bikes eng. Berg und Tal, Steilkurven, Schnee und Eis spürt man.

Alle Figuren, Strecken, Grafiken und Sounds sind eigene Inhalte oder freie Dateien (siehe unten), nichts stammt aus anderen Spielen.
Was sich je Version geändert hat, steht in `ROADMAP.md`.

## Spielen

Die Seite läuft komplett ohne fremde Server: three.js und die Schrift liegen im Repo.
Nach dem ersten Laden funktioniert das Spiel auch offline.

### Aufs iPhone als App (Vollbild)

1. Die Spiel-Adresse in **Safari** öffnen.
2. Unten auf **Teilen** tippen (Quadrat mit Pfeil nach oben).
3. **Zum Home-Bildschirm** wählen, dann **Hinzufügen**.
4. Das neue Icon auf dem Home-Bildschirm antippen und das Handy quer halten.

Auf Android (Chrome): Menü ⋮ → **App installieren** bzw. **Zum Startbildschirm hinzufügen**.

## Steuerung

- **Laptop:** Pfeil hoch / W = Gas, links/rechts bzw. A/D = lenken, Leertaste, Shift oder X = Drift, E oder Enter = Item, Esc oder P = Pause.
- **Handy:** links der Daumen-Stick (nur die seitliche Bewegung lenkt, stufenlos; wo der Daumen im linken Bereich aufsetzt, ist geradeaus), rechts Gas und Drift, darüber Item.
- **Grafik:** Startschirm oder Pause → „Grafik: …“ antippen (Automatisch → Hoch → Mittel → Niedrig). „Niedrig“ ist der Performance-Modus. Die Wahl bleibt gespeichert.
- **Spielstand:** liegt nur auf dem Gerät (localStorage `ta_save_v1`). Als App auf dem Home-Bildschirm bleibt er am sichersten erhalten.

## Aufbau

```
index.html, style.css      Seite und Gestaltung (Farben und Maße als Variablen oben in style.css)
src/<paket>/*.js           der Spielcode, ein Paket je Aufgabe; Einstieg: CODEMAP.md
src/tracks/<strecke>/      ein Paket je Strecke
game.js, game-*.js         gebauter Spielcode, eine Datei je Strecke (mit committen, nie von Hand ändern)
tools/build.py             baut die Spieldateien aus src/ und packt die Modelle
tools/forge/               Modell-Werkstatt: Fahrer, Fahrzeuge, Räder, Items, Bauten (README dort)
tests/                     Prüfungen: Rennen, Wände, Bergung, Items, Touch, Fahrgefühl ... (README dort)
assets/                    Modelle, Texturen, Sounds, Schrift
docs/ARCHITEKTUR.md        wie das Spiel technisch funktioniert
ITEMS.md, AUDIO_QUELLEN.md Item-Regeln, Herkunft und Lizenz aller Sounds
sw.js, manifest.webmanifest, icons/   App auf dem Home-Bildschirm und Offline-Betrieb
vendor/three/              three.js 0.158.0 (MIT-Lizenz), nur die benötigten Dateien
bench.js                   Selbsttest mit ?bench=1
```

## Lokal starten

Im Ordner einen kleinen Webserver starten (Module laden nicht direkt per Doppelklick):

```
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen.

## Neue Version veröffentlichen

1. In `src/` ändern, `BUILD` in `src/core/version.js` hochzählen, `python3 tools/build.py` ausführen (baut die Spieldateien, zieht die Version in `index.html` und `sw.js` nach).
2. Committen und pushen. GitHub Pages ist nach ein bis zwei Minuten aktualisiert.

## Lizenzen

- **three.js:** MIT, siehe `vendor/three/LICENSE`.
- **Lilita One:** SIL Open Font License 1.1, siehe `assets/fonts/OFL.txt`.
- **Pflanzen im Schlossgarten:** „Ultimate Stylized Nature“ von Quaternius (quaternius.com), CC0 1.0 (gemeinfrei); aufbereitet mit `tools/garden.py` zu `assets/models/map/garden.glb` und `assets/tex/garden_atlas.webp`.
- **Sounds:** Motor, Effekte, Ansage und Musik erzeugt mit ElevenLabs (elevenlabs.io, kostenloser Plan, nicht kommerziell); Ersatz-Sounds CC0 (SFX Kit by Wyzowl) bzw. selbst synthetisiert, siehe `AUDIO_QUELLEN.md`.
- **Spiel-Code und eigene Grafiken:** © Amar Veljovic, alle Rechte vorbehalten.
