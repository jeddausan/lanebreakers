# Champion production

One folder per champion. `registry.json` lists them and the production stages; each `champion.json` holds that
champion's references, assets, budget, status and visual QA. Nothing here is loaded by the game yet.

    <id>/champion.json    the record (the tracker)
    <id>/concept/         the original concept sheet, the design authority
    <id>/references/      views cut from the sheet, plus any larger views added later
    <id>/spec.md          what the model must reproduce
    <id>/model/           <id>.glb (rigged body)
    <id>/weapons/         one .glb per weapon
    <id>/textures/        only if textures are not packed inside the .glb
    <id>/renders/         review pictures made by tools/champion-renders.js

- Dashboard: serve the repo and open `/dev/champions.html`.
- Review pictures: `node tools/champion-renders.js <id>` (needs Playwright; `THREE_JS` offline, as in the UI test).
- Check a delivered model: `node tools/check-model.js <id>`.
- Check the records: `node test/championtest.js`.

`Approved` and `Integrated` need a model file, every QA line at `pass` and `approvedBy` filled in. The test enforces it.

## Making a champion's model (needs an outside tool)
Claude Code cannot sculpt a model of this quality by writing code. The mesh has to come from an image-to-3D
service (Meshy, Tripo or similar) or a 3D artist. Menu names differ between services.

1. **Make larger views.** The views on the sheets are about 120 x 365 pixels, too small for a good model, and
   none shows the back. In Gemini, attach the sheet and ask:
   > Using the attached character sheet, draw the SAME character, unchanged, as a 3D modelling reference:
   > full body front, left side, back and right side, each as its own large image, A-pose with arms 30 degrees
   > from the body, legs slightly apart, no weapon in the hands, no base, no shadow, plain white background,
   > flat even light. Then a large straight-on face, and the weapon alone from the side.

   Check the answers against the sheet before using them; redo any that changed the design.
2. **Generate the body** from front, side and back together (multi-view). Ask for A-pose or T-pose, PBR
   textures, and about 15,000 triangles (use the service's remesh setting).
3. **Rig it** with the service's humanoid auto-rig. Export **GLB**.
4. **Generate the weapon separately** from its own picture. Export GLB.
5. Read the service's licence for your plan before using the files in the game.
6. Send the files, or commit them as `<id>/model/<id>.glb` and `<id>/weapons/<name>.glb`.

Then: `node tools/check-model.js <id>`, the loader is fitted to the real file, review renders are compared with
the sheet, and Jed signs it off.
