#!/bin/sh
# make.sh <id> <step>: one champion from its concept sheet to rigged GLB files, in $WORK/<id>/. Steps, in order:
#   cut     front.png, left.png and weapon.png from the sheet            (boxes: cuts.json)
#   sculpt  the body, then the weapon; about 15 minutes; safe to run again, it carries on where it stopped
#   body    slim, paint, pack and rig -> <id>.glb                        (measurements and colours: specs.json; "body paint" skips slimming)
#   weapon  slim, paint and place in the hand -> w.glb                   (weapons.json; "weapon paint" skips slimming)
#   pose    twelve pictures in the game's own rig -> pose.jpg            (WORK/<id>/look.json holds the line for sculpts.js, without the files)
# Needs WORK, TRIPOSG (the weights), BLENDER (5.3) and PY (a Python with the packages in README.md).
set -e; T=$(cd "$(dirname "$0")" && pwd); id=$1; D=$WORK/$id; B="$BLENDER -b --factory-startup -P"; from=${3:-slim}; mkdir -p "$D"; say() { grep -E "rror|triangles|overlap|size|seen|spread" || true; }
edge() { "$PY" -c "import sys; sys.path.insert(0, '$T'); from pj import *; import json; A, m = pic('$1'); m = fire(A, m)[0] if json.load(open('$T/weapons.json')).get('$2', {}).get('solid') else m; print(','.join(str(v) for v in box(m)))"; }
case $2 in
cut) "$PY" "$T/cut.py" $id "$T/../../assets/champions/$id/concept/sheet.jpg" "$D";;
sculpt) [ -f "$D/high.glb" ] || "$PY" "$T/gen.py" "$D/front.png" "$D/front.glb" 2048 40 7 0 512; [ ! -f "$D/weapon.png" ] || [ -f "$D/weapon.glb" ] || "$PY" "$T/gen.py" "$D/weapon.png" "$D/weapon.glb" 1024 30 7 0 512;;
body)
  [ $from = paint ] || $B "$T/low.py" -- "$D/high.glb" "$D/low" 14600 1024 2>&1 | say
  "$PY" "$T/paint.py" $id "$D/low" "$D/high.glb" "$D/front.png" "$D/left.png"; $B "$T/pack.py" -- "$D/low" "$D/body.glb" 1024 .75 2>&1 | say
  $B "$T/rig.py" -- $id "$D/body.glb" "$D/$id.glb" "$(edge "$D/front.png")" 2>&1 | say;;
weapon)
  has() { "$PY" -c "import json; print(json.load(open('$T/weapons.json'))['$id'].get('$1') or '')"; }
  [ $from = paint ] || { "$PY" "$T/clean.py" "$D/weapon.glb" "$D/wh.glb" $([ -z "$(has solid)" ] || echo solid); $B "$T/low.py" -- "$D/wh.glb" "$D/wlow" $(has tris) 512 --even 2>&1 | say; }
  if [ -n "$(has persp)" ]; then [ -f "$D/fit.json" ] || "$PY" "$T/fit.py" "$D/wh.glb" "$D/weapon.png" "$D/fit.json"; "$PY" "$T/persp.py" $id "$D/wlow" "$D/wh.glb" "$D/weapon.png" "$D/fit.json"; else "$PY" "$T/weapon.py" $id "$D/wlow" "$D/wh.glb" "$D/weapon.png"; fi
  $B "$T/pack.py" -- "$D/wlow" "$D/wp.glb" 512 .6 2>&1 | say; $B "$T/place.py" -- $id "$D/wp.glb" "$D/w.glb" "$(edge "$D/weapon.png" $id)" 2>&1 | say;;
pose) node "$T/pose.js" $id;;
*) sed -n 2,8p "$0";;
esac
