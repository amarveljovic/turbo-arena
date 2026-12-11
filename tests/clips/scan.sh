#!/bin/sh
# sh tests/clips/scan.sh <options.json> <firstSeed> <lastSeed>   : dry runs of a clip drive for several seeds (3 at a time), one line each
D=$(dirname "$0")/..; J=$1; A=$2; B=$3
k=$A; while [ $k -le $B ]; do
  for j in 0 1 2; do s=$((k+j)); [ $s -le $B ] && ( node "$D/clip.js" /tmp/clipscan/s$s "$J" "{\"dry\":true,\"seed\":$s}" > /tmp/clipscan/s$s.log 2>&1 ) & done; wait; k=$((k+3))
done
for s in $(seq $A $B); do f=/tmp/clipscan/s$s/events.txt; [ -f $f ] && echo "seed $s $(head -1 $f) wall=$(grep -c WALL $f) stun=$(grep -c STUN $f) drift=$(grep 'drift off' $f | sed 's/.*lvl\([0-9]\).*/\1/' | tr '\n' ' ') land=$(grep -c ' land ' $f)"; done
