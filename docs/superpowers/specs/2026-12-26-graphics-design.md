# Realistic graphics: design

Approved by Jed on 26 December 2026 ("build all to make it more realistic and high graphics").

## Intent
Look as close to a top phone MOBA as code-built art allows, and still run on a phone.

## Rounds
1. Light and world: HDR with glow, soft real shadows, textured ground, flowing water, wind-blown grass.
2. Heroes: taller heroic proportions, jointed limbs, armour and cloth materials, team rim light, fuller animation, tidier bars.
3. Combat: a signature effect for every skill, trails, impact flashes and lights, detailed minions, monsters and turrets.

## Approaches
- Own shaders on Three.js r128 (chosen): no new downloads, no build step.
- Downloaded 3D models and textures: more detail, but licences to manage, a heavy first load, and no longer original art.
- A newer Three.js with its add-ons: needs modules and a rewrite of the colour handling for little visible gain.

## Constraints
- Original art only. No build step. `view.js` and its helpers never change the match.
- Graphics setting: Auto, High, Medium, Low. Low has no shadows or glow. Auto steps down when frames are slow.
