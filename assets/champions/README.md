# Champion production

One folder per champion. `registry.json` lists them and the production stages; each `champion.json` holds that
champion's references, assets, budget, status and visual QA. The game loads only the files named in `LIST` in `sculpts.js`.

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

## Making a champion's model
Free and on this computer: follow `tools/sculpt/README.md` (all eleven were made this way from their front views). It needs a clear
front view in a relaxed pose with empty hands. A drawn back view and larger pictures would improve every model; in Gemini:

> Using the attached character sheet, draw the SAME character, unchanged, as a 3D modelling reference: full body front,
> left side, back and right side, each as its own large image, A-pose with arms 30 degrees from the body, legs slightly
> apart, no weapon in the hands, no base, no shadow, plain white background, flat even light. Then a large straight-on
> face, and the weapon alone from the side.

Then: `node tools/check-model.js <id>`, compare with the sheet, write `qa.md`, and Jed signs it off.
To put an approved model in the game, add one line to `LIST` in `sculpts.js` and run `node test/sculpttest.js`. Taking the
line out brings the built-in model back.
A model made elsewhere works too: read the service's licence first and save it as `<id>/model/<id>.glb`.
