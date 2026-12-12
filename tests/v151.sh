#!/bin/sh
# v15.1 Abschlusstest: alle Prüfungen nacheinander, Protokoll nach $1 (Standard /tmp/res/v151_test.txt)
# Voraussetzung: python3 tests/mk.py "$PWD/index.html" und ein Server auf 8765 (siehe tests/README.md)
O=${1:-/tmp/res/v151_test.txt}; mkdir -p "$(dirname "$O")"; : > "$O"
run(){ echo "== $*" | tee -a "$O"; timeout 1500 "$@" 2>&1 | tail -${TAIL:-20} | tee -a "$O"; echo "-- Rückgabe $?" >> "$O"; }
TAIL=60 run node tests/feel.js
run node tests/steer.js
TAIL=8 run node tests/drift.js "$(cat tests/scenR.json)"
TAIL=8 run node tests/drift.js "$(sed 's/"i0"/"page": "mirror.html", "i0"/' tests/scenL.json)"
run node tests/gems.js
TAIL=14 run node tests/rivals.js "" 120
run node tests/respawn.js
run node tests/save.js
TAIL=12 run node tests/items14.js
run node tests/multihit.js
TAIL=30 run node tests/touch.js
TAIL=14 run node tests/accept.js /tmp/out/accept.json
echo "fertig" | tee -a "$O"
