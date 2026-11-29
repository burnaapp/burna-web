#!/bin/sh
# Renders the phone screens and the share image for the website from the HTML in img-src/, with headless Chrome.
#
#   sh img-src/render.sh            (run from the site folder; needs Google Chrome and cwebp: brew install webp)
#
# The phone screens are HTML/CSS reproductions of the app's screens, drawn at 1 CSS px per iOS point and captured at 3x.
# To use real screenshots instead, save them over img/screen-*.webp at the same aspect ratio (413 x 872, bezel included)
# or change the width/height attributes in index.html to match the new images.
# The rank badges in img/ranks/ come from `node img-src/badges.mjs`.
set -e
cd "$(dirname "$0")/.."
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

shot() { # file width height scale out.png
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor="$4" --window-size="$2,$3" \
    --default-background-color=00000000 --virtual-time-budget=4000 --allow-file-access-from-files \
    --screenshot="$5" "file://$PWD/img-src/$1" >/dev/null 2>&1
}

# The app captures are 1206 px wide and the screen is 393 pt, so this scale puts one capture pixel on one rendered pixel.
SCALE=3.0687
# Lossless, so coloured titles stay sharp, in three widths so the browser never has to shrink a screen far.
for s in board workouts rankup friends effort; do
  shot "screens/$s.html" 413 872 "$SCALE" "$TMP/$s.png"
  cwebp -quiet -lossless -z 9 "$TMP/$s.png" -o "img/screen-$s.webp"
  for w in 620 930; do
    cwebp -quiet -near_lossless 60 -z 9 -resize "$w" 0 "$TMP/$s.png" -o "img/screen-$s-$w.webp"
  done
  echo "img/screen-$s.webp"
done

shot og.html 1200 630 1 og.png
echo og.png
