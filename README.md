# Turbo Arena

Ein 3D-Arcade-Rennspiel im Querformat für Handy und Laptop, gebaut mit [three.js](https://threejs.org).
Zwölf Fahrer (du fährst AyVe im cremefarbenen Coupé, elf Computergegner in Autos und auf Motorrädern), neun eigene Items, Drift-Turbo, Edelsteine und die Strecke **Kronenring**.

**Neu in v15.1:** analoger Daumen-Stick statt Pfeiltasten (nur seitlich, stufenlos, Gegenlenken im selben Griff), Grundtempo +3 %, Karosserie federt (rollt nach außen, Nase taucht beim Gaswegnehmen ein), freie Linienwahl: kein unsichtbarer Rand mehr, man kann überall aufs Gras und Kontakt gibt es erst an der sichtbaren Mauer (im Tunnel am Gehweg-Bordstein), Treffer kosten 3 Edelsteine und geben 3,5 s Schutz vor weiteren Item-Treffern (leuchtende Kontur).

**Neu in v15 (Phase 0):** schnellere, geschmeidigere Lenkung (+3 % Grundtempo), Edelsteine 0–10 pro Fahrer (bei 10: +7 % Tempo, bei einem Treffer −4), Sturz von der Glockenbrücke mit Respawn, lokaler Spielstand (Edelstein-Guthaben, Rennen, Siege, Grafikwahl), Grafikstufen Automatisch / Hoch / Mittel / Niedrig, Hinweis bei 30-FPS-Grenze (iOS-Stromsparmodus).
Alle Figuren, Strecken, Grafiken und Sounds sind eigene Inhalte oder freie Dateien (siehe unten), nichts stammt aus anderen Spielen.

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
index.html, style.css      Seite und Gestaltung
src/<paket>/*.js           der Spielcode in 19 Paketen / 65 Dateien (Übersicht: CODEMAP.md); tools/build.py baut daraus game.js
game.js                    gebauter Spielcode (mit committen)
assets/models/             die zwölf Fahrer als GLB (Meshy + Blender), tools/ baut Räder und Texturen dafür um
bench.js                   Selbsttest: Spiel mit ?bench=1&runs=3 öffnen, die KI fährt, Bildzeiten werden pro Abschnitt angezeigt
tests/                     Prüfskripte (Drift, Touch, Rennen, Items, Abnahmefahrt, Dauerlauf, Clip-Aufnahme)
manifest.webmanifest       App-Infos für den Home-Bildschirm (Name, Icon, Querformat, Vollbild)
sw.js                      Offline-Cache
icons/                     App-Icons
assets/models/map/          Kulissen als GLB: Burgen, Türme, Bäume (Meshy), die acht Fan-Figuren (fans.glb), Pflanzen des Schlossgartens (garden.glb)
assets/tex/                Texturen der Strecke (Poly Haven, CC0), Fan-Atlas, Garten-Atlas
tools/                     Blender-Skripte, die Modelle und Texturen fürs Spiel aufbereiten (z. B. garden.py)
assets/fonts/              Schrift "Lilita One" (SIL Open Font License)
vendor/three/              three.js 0.158.0 (MIT-Lizenz), nur die benötigten Dateien
assets/sfx/                Sounds von ElevenLabs (Motor, Effekte, Ansage, Musik)
AUDIO_QUELLEN.md           Herkunft und Lizenz aller Sounds
```

## Lokal starten

Im Ordner einen kleinen Webserver starten (Module laden nicht direkt per Doppelklick):

```
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen.

## Neue Version veröffentlichen

1. In `src/` ändern, `const BUILD` in `src/game/loading.js` hochzählen, `python3 tools/build.py` ausführen (baut `game.js`, zieht die Version in `index.html` und `sw.js` nach).
2. Committen und pushen. GitHub Pages ist nach ein bis zwei Minuten aktualisiert.

## Lizenzen

- **three.js:** MIT, siehe `vendor/three/LICENSE`.
- **Lilita One:** SIL Open Font License 1.1, siehe `assets/fonts/OFL.txt`.
- **Pflanzen im Schlossgarten:** „Ultimate Stylized Nature“ von Quaternius (quaternius.com), CC0 1.0 (gemeinfrei); aufbereitet mit `tools/garden.py` zu `assets/models/map/garden.glb` und `assets/tex/garden_atlas.webp`.
- **Sounds:** Motor, Effekte, Ansage und Musik erzeugt mit ElevenLabs (elevenlabs.io, kostenloser Plan, nicht kommerziell); Ersatz-Sounds CC0 (SFX Kit by Wyzowl) bzw. selbst synthetisiert, siehe `AUDIO_QUELLEN.md`.
- **Spiel-Code und eigene Grafiken:** © Amar Veljovic, alle Rechte vorbehalten.
