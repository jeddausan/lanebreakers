# Sculpting a champion from its concept sheet, for free

Turns the front view on a concept sheet into a rigged GLB on this computer: no service, no account, no cost.
The shape comes from TripoSG (VAST-AI/TripoSG on Hugging Face, MIT licence, about 8 GB of weights, not kept in the repo).
`sg.py` is our own small runner for those weights on an ordinary processor: about 10 minutes for a body and 5 for a weapon
on 4 cores with 15 GB of memory. All eleven champions were made this way (Tavrik with the older scripts in `tavrik/`).

Setup, outside the repo: a Python venv with `torch transformers safetensors scikit-image trimesh pillow scipy`, the weights,
Blender 5.3 and Playwright. Then set `WORK` (any empty folder), `TRIPOSG` (the weights), `BLENDER` and `PY`, and run
`sh make.sh <id> <step>`, looking at the result of every step before the next:

| Step | Needs | Makes, in `$WORK/<id>/` |
|---|---|---|
| `cut` | boxes in `cuts.json` | `front.png`, `left.png`, `weapon.png` on white, the figure 1400 px tall |
| `sculpt` | | `high.glb`, `weapon.glb`. An interrupted run carries on where it stopped |
| `body` | the champion's entry in `specs.json` | `<id>.glb`: 14,600 triangles, painted, jointed. `body paint` skips the slimming |
| `weapon` | its entry in `weapons.json` | `w.glb`, grip at 0. `weapon paint` skips the slimming |
| `pose` | `look.json`: the options for `LIST` in `sculpts.js` | `pose.jpg`: stand, walk, attack and cast in the game's own rig |

Clean the front view by hand first if something hides a hand: Tallow's left arm is his right one mirrored, because the brass
wheel drawn over it sculpted as a lump.

## specs.json, one entry per champion (pixels of `front.png`; side measurements are pixels of `left.png`)
- `c` middle of the body; `neck`, `chest`, `pelvis` heights; `armR`/`armL`, `legR`/`legL` shoulder-elbow-wrist and hip-knee-ankle;
  `polyR`/`polyL` outlines of the arms; `head` outline; `armr`, `legr` thickness. Used by `parts.py` for painting and joints.
- `sideArm` outline of the arm in the side view; `sideOff`, `sideDrop`, `headDrop` things to leave out of it (a held weapon, a
  ponytail, a face behind a hood); `sideFrom`, `legtop`, `legx`, `bodySideOff`, `headSide` where the side view is used at all.
- `back` what the back looks like. **No sheet shows a back**, so it is built from the sheet's own colours: `poly` (cloth, fold,
  hair, hide, fur, rock), `line`, `wrap`, `flame`.
- `cape`, `packs` (a quiver), `tail` (a ponytail): parts painted on their own, found by how far behind the body they are.
- `glow` red or blue: glowing paint keeps its brightness. `inner`: how far from outlines colours are taken.

## weapons.json
`from`, `to`, `grip` in pixels of `weapon.png`, `length` in the body's scale (1.9 tall), `tris`; `upright` (staffs), `gun` (goes on
in the line of the forearm), `flip`, `solid` (fire: one filled lump). `persp`: drawn in perspective; `fit.py` finds the
viewpoint by matching outlines and `persp.py` paints along it, filling the hidden side from the mirrored half.

## Then
Copy the files to `assets/champions/<id>/`, add the line to `LIST` in `sculpts.js` (`bright` matches the painting's brightness: dark
costumes need .5 to .8), and follow `assets/champions/README.md`. `view.py` renders any GLB from chosen sides.
