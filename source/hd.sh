#!/bin/bash
# Les films des écrans en HEVC : même image, moitié moins de données, décodés par la puce vidéo. Les versions H.264 restent pour les navigateurs qui ne savent pas les lire. bash hd.sh
cd "$(dirname "$0")/site/media" || exit 1
fait() { [ -s "hd/$2.mp4" ] || { ffmpeg -v error -y -i "$1" -an -c:v libx265 -preset medium -crf "${3:-22}" -g 50 -pix_fmt yuv420p -tag:v hvc1 -x265-params "log-level=error:aq-mode=3:aq-strength=1.0" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "/tmp/hd-$2.mp4" && mv "/tmp/hd-$2.mp4" "hd/$2.mp4"; echo "$2 $(($(stat -c%s "$1")/1024)) -> $(($(stat -c%s "hd/$2.mp4")/1024)) Ko"; }; }
for c in nounou lvev2 deuss ndrangetha crame jamaiquaine killcam back bellodallas demandeashh; do fait full/$c.mp4 $c; done
# les montages et les films de campagne sont déjà légers : le HEVC n y gagne presque rien
echo FINI
