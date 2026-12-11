#!/bin/sh
# sh mkclip.sh <framesDir> <out.mp4> [fps]
D=$1; O=$2; F=${3:-30}
if [ -f "$D/audio.wav" ]; then ffmpeg -y -loglevel error -framerate $F -i "$D/f_%05d.jpg" -i "$D/audio.wav" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:a aac -b:a 192k -shortest -movflags +faststart "$O"
else ffmpeg -y -loglevel error -framerate $F -i "$D/f_%05d.jpg" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -movflags +faststart "$O"; fi
ls -la "$O"
