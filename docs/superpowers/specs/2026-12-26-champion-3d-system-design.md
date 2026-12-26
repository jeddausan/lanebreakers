# Champion 3D production system: audit and plan

Status: Jed's production brief of 2026-12-26 asked for the infrastructure (done: `assets/champions/`, `dev/`, `tools/`,
`test/championtest.js`) and for **Tavrik** as the pilot, replacing Drexa below. No champion model exists yet; the game still
uses the built-in ones. Current layout and workflow: `assets/champions/README.md`.

## Goal
Each champion is its own 3D model that matches its concept sheet, loaded from its own folder, with the game's
statistics, skills, controls and logic unchanged.

## Audit
| Area | Today |
|---|---|
| Engine | Three.js r128 from cdnjs, plain scripts, no build step, served by GitHub Pages |
| Champions | 11, no model files. Built in code from primitive shapes (`heroes.js`, `HERO_MODELS`) |
| Weight per champion | Gorrun 3.2k triangles, the others 10.4k to 13.3k; 22 to 31 meshes each, outlines included |
| Rig | Joint hierarchy (pelvis, chest, head, legs, arms, held item, capes). No skinning |
| Animation | Procedural (`poseRig`, `STANCE`): walk, attack per weapon type, cast, idle, death |
| Loading | `heroRig(id)`, synchronous, used by the match, hero select and fallback portraits (`view.js`) |
| Materials and light | `MeshStandardMaterial` (PBR) with banded shading and ink on heroes; sun, sky fill, shadows, glow |
| Camera | High match camera; a champion is small on a phone screen. Close view only in hero select |
| 2D references | `art/<id>.webp`, `-face`, `-skin`. The full original sheets are **not** in the repository |
| Tests | `test/simtest.js` (balance), `test/uitest.js` (interface) |

None of the 11 meets the brief: all are primitive geometry.

## Where the meshes come from
| Option | Fidelity | Cost to Jed | Note |
|---|---|---|---|
| A. Image-to-3D service, then cleanup and integration (recommended) | Good to very good; faces, hands and weapons often need retries or manual fixes | Subscription, and time generating | Check licence terms before using any output |
| B. Commissioned 3D artist | Highest | Highest, weeks | Same pipeline accepts the files |
| C. Meshes written in code | Low | None | Cannot reach "professionally sculpted" |

The pipeline below is the same for A and B.

## Layout
    champions/<id>/champion.json   height, scale, bone map, weapons (file, bone, offset), stance, animation source
    champions/<id>/model.glb       skinned body with UVs and PBR textures
    champions/<id>/weapon*.glb     attached to hand bones, replaceable on their own
    champions/<id>/reference/      front, side, back, face, weapon, original sheet
    champions/<id>/review.md       render-against-reference checklist and sign-off
    champions.js                   loader: preload, adapt to the rig interface, fall back to the built model
    vendor/GLTFLoader.js           r128 loader, copied from the three 0.128.0 npm package
    tools/turntable.js             renders front, side, rear, three-quarter, face, full body beside the reference

Textures and animation clips may sit beside the model and override the ones inside it.

## Integration rules
- `heroRig(id)` stays the only entry point. A champion without an approved `model.glb` keeps today's model.
- Animation: `poseRig` drives named bones through the bone map, so every current animation keeps working.
  A champion may supply clips instead.
- `data.js`, `sim.js`, `ai.js` are not touched.
- Only the champions in a match are loaded, during the versus screen. A failed load uses the fallback.

## Budget per champion
At most 15k triangles, one 1024px texture set, 2 draw calls plus 1 per weapon, 1.5 MB.

## Plan (each step ends with a check)
1. **References.** Save the original sheets to `champions/<id>/reference/`. Jed generates back views and large
   front, side and face views. Check: every champion has all views.
2. **Loader and tools.** Loader, config, fallback, turntable, tested with a neutral test mesh that is never
   shipped as a champion. Check: interface and balance tests pass, game looks unchanged.
3. **Pilot: Drexa.** Generate, clean, reduce, rig, attach axe, integrate. Check: six renders against the sheet,
   frame rate on Jed's phone, Jed's sign-off.
4. **The other ten, one at a time,** same check for each. Gorrun last (not a human skeleton). Long robes and
   coats (Liora, Nivara, Ignara, Rafe) need extra cloth bones.
5. **Wrap up.** Update CLAUDE.md with how to add a champion. Old built models stay as the fallback.

A champion is complete only when its `review.md` has no open mismatch and Jed has signed it off.

## Reference prompt for Gemini (one champion at a time, attach the sheet)
> Using the attached character sheet, draw the SAME character, unchanged, as a 3D modelling reference:
> four full-body views in a row (front, left side, back, right side), orthographic, same scale, A-pose with
> arms 30 degrees from the body, legs slightly apart, no weapon in the hands, no base, no shadow, plain white
> background, flat even light. Then, as separate images: a large straight-on face, and each weapon alone from
> the front and side.

## Unverified
- Which service gives the best result on these paintings (the pilot answers this).
- Frame rate of ten textured skinned champions on a real phone.
- Whether Blender's Python module installs here; mesh reduction can use npm tools instead.
