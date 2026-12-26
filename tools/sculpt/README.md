# Sculpting a champion from the painting, for free

Turns the front view on a concept sheet into a rigged GLB on this computer: no service, no account, no cost.
The shape comes from TripoSG (VAST-AI/TripoSG on Hugging Face, MIT licence, about 8 GB of weights, not kept in the repo).
`sg.py` is our own small runner for those weights on an ordinary processor; about 9 minutes per model on 4 cores with 15 GB of memory.

Setup, outside the repo: a Python venv with `torch transformers safetensors scikit-image trimesh pillow scipy`; the weights
folder in `TRIPOSG`; Blender 5.3 as `$B` (run each Blender step as `$B -b --factory-startup -P <script> -- <arguments>`).

| Step | Command | Result |
|---|---|---|
| 1 | `cut_views.py sheet.jpg out/`, `cut_weapon.py sheet.jpg out/weapon.png` | clean views on white |
| 2 | `gen.py out/front.png full.glb 2048 40 7 0 512` | the sculpt (try 512 tokens, 20 steps, grid 256 first: one minute) |
| 3 | `plug.py full.glb.pt high.glb` (body) or `clean.py` (weapon) | one closed surface |
| 4 | Blender `low.py high.glb out/body 14600 2048` | slim mesh, unwrap without overlaps, baked detail (`normal`, `ao`) |
| 5 | `paint.py out/body high.glb front.png left.png` (body), `spear.py` (weapon) | `colour.png` from the painting |
| 6 | Blender `pack.py out/body body.glb 1024 0.8` | textured GLB |
| 7 | Blender `rig.py body.glb weapon.glb <id>.glb <weapon>.glb` | joints named as in `poseRig`, weapon upright with its grip at the origin |
| 8 | `node poses.js > poses.json`, Blender `posed.py <id>.glb <weapon>.glb poses.json out/pose` | test in the game's own walk, stance, attack and cast |

`view.py` renders a model from four sides. **The boxes in the two `cut` scripts, the pixel positions in `paint.py` (collar,
belt, hem, arms, strap) and the joint positions in `rig.py` are Tavrik's.** Measure them again for each champion; do not
reuse his numbers. The back is never drawn on the sheets, so `paint.py` makes it up from the front's own colours.
