# core – Grundlage (wird zuerst geladen)
- `imports.js` nur die `import`-Zeilen (Three.js r158 und Zusatzteile aus `vendor/`).
- `version.js` `BUILD` (nur hier erhöhen) und `fileUrl()`: Adresse einer Datei mit Version.
- `base.js` Renderer `R`, Szene `S`, Kamera `cam`, Helfer `mat`, `add`, `canvasTex`, `v3`, `RB` (abgerundeter Quader), `flare`, Wind-Uhr `WAVE`.
- `forge.js` das eine Material aller Modelle aus `tools/forge`: Farbe, Rauheit, Metall, Leuchten und Wind stecken in den Ecken (`forgeMat`, `partMesh`, `partOf`).
- `loader.js` Dateien holen: gepackte Modelle (`modelUrl`, `LOADER.glb`), Texturen, zweiter Versuch bei hängenden Downloads.
- `palette.js` die Farbwelt. Wird von `tools/forge/palette.py` geschrieben: Farben dort ändern.
