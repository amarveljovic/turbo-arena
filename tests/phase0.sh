#!/bin/sh
# Phase-0 Abschlusstest: alle Prüfungen nacheinander, Protokoll nach $1 (Standard /tmp/res/phase0_test.txt)
# Voraussetzung: python3 tests/mk.py "$PWD/index.html" und ein Server auf 8765 (siehe tests/README.md)
O=${1:-/tmp/res/phase0_test.txt}; mkdir -p "$(dirname "$O")"; : > "$O"
run(){ echo "== $*" | tee -a "$O"; timeout 1500 "$@" 2>&1 | tail -${TAIL:-20} | tee -a "$O"; echo "-- Rückgabe $?" >> "$O"; }
run node tests/steer.js
TAIL=8 run node tests/drift.js "$(cat tests/scenR.json)"
TAIL=8 run node tests/drift.js "$(cat tests/scenL.json)"
run node tests/gems.js
run node tests/respawn.js
run node tests/save.js
TAIL=12 run node tests/items14.js
TAIL=12 run node tests/touch.js
TAIL=14 run node tests/accept.js /tmp/out/accept.json
echo "fertig" | tee -a "$O"
