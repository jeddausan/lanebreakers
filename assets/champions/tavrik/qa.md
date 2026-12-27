# Tavrik visual QA

## New sculpted model, 2026-12-26 (`model/tavrik.glb`)

Compared `renders/model-compare.jpg` with the concept sheet. **Jed approved the look on 2026-12-27, knowing
two lines fail, and he is in the game.** The status stays at Visual QA until hair and equipment pass.
14,600 triangles, one 1024 colour and one 1024 detail map, 12 joints, under 1 MB. The harpoon is separate (2,400 triangles).

| Line | Result | Notes |
|---|---|---|
| Face | pass | Brow, nose, cheeks and beard are sculpted; the scowl is the painting's. The eyes are painted, not modelled |
| Hair | fail | Front and sides match. The back of the head is plain and smeared (no back view exists) |
| Proportions | pass | Outline overlaps the front view 94% |
| Clothing | pass | Fur collar, lapels, cuffs, hem, split coat, scarf and notched boot tops are real shapes; toggles are painted on |
| Equipment | fail | Belt, buckles, strap, right pouch and rope coil are there. The rear pouch in the side view is missing |
| Weapon | pass | Barbs, hook, rope grip and trailing rope all modelled |
| Materials | pass | One matt finish; steel on the harpoon is painted, not reflective |
| Colours | pass | Taken straight from the painting |
| Overall | pass | Recognisable as the man on the sheet from the front, side and three-quarter views |

Also seen: the hands are open, so the harpoon rests against the palm instead of being gripped; the collar bends oddly when
both arms go straight up (cast pose). The back is our interpretation.

Movement: `renders/model-poses.jpg` uses the game's own stance, walk, attack and cast. The arms rest about 0.40 rad out
from the body, so `sculpts.js` takes that off the arm spread (`rest`).

In the game: 7 draw calls a frame against 35 for the built-in model, 51,000 triangles against 29,000 counting outline and
shadow (17,000 against 10,000 on Low). The harpoon stands upright at rest and points at the enemy in a strike.

## Baseline: the built-in model, now only the stand-in when his file will not load

Compared its renders (`renders/compare.jpg` in commit 209255f) with the concept sheet, 2026-12-26. **Not approved.** These lines are what the new
model has to fix.

| Line | Result | Missing or wrong |
|---|---|---|
| Face | fail | A picture wrapped on a ball: no nose, brow or jaw shape; breaks up from the side |
| Hair | fail | Smooth cap with a bump. No swept-back strands, no length to the collar |
| Proportions | fail | Narrow shoulders and thin limbs against the sheet's broad, thickset build |
| Clothing | fail | Fur is a flat white band; no toggles, scarf folds or turned boot tops; coat does not layer |
| Equipment | fail | Rope coils, both pouches' detail, buckles and chest strap are missing or tokens |
| Weapon | fail | Head has no two barbs, no rope grip bands, no trailing rope or coil |
| Materials | fail | One flat painted finish for cloth, fur, leather and steel |
| Colours | pass | Teal, ivory and leather brown match the sheet's swatches |
| Overall | fail | The colours and harpoon suggest Tavrik; it is not the man on the sheet |
