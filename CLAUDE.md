# Lanebreakers

A 5v5 three-lane MOBA that runs in the browser, started in a Claude chat on 26 December 2026.
The original request: "Create a game like mobile legends, all logic, functionality, starts with 10 Hero",
with 2 mages, 2 fighters, 2 assassins, 2 marksmen and 2 tank/support.
Heroes, names, items and art are original. Keep it that way: do not add characters, names or art from Mobile Legends or other games.

## Run and test
- Play: `npx serve .` (or any static server), then open the address. There is no build step.
- Balance and crash test: `node test/simtest.js 10 1` plays 10 bot matches. Second number is difficulty: 0 easy, 1 normal, 2 hard.
  It prints winners, match length, and KDA, gold and damage per hero. Run it after any change to data.js, sim.js or ai.js.
- Interface test: `node test/uitest.js [shotDir]` drives the page in Chromium at phone size (needs Playwright). Offline, set `THREE_JS` to a local three r128 `three.min.js`.
- Phone play: GitHub Pages serves the repo root (`.nojekyll`, no build) at https://jeddausan.github.io/lanebreakers/ once switched on in the repo settings.
- Three.js r128 loads from cdnjs, fonts from Google Fonts.

## Champion 3D production
`assets/champions/` holds each champion's concept sheet, references, budget, status and visual QA (see its README). Dashboard at `/dev/champions.html`; `tools/champion-renders.js` and `tools/check-model.js`; run `node test/championtest.js` after changing a record or adding a hero. The game does not load model files yet. Never mark a champion complete without looking at its renders beside the sheet.

## Files (plain scripts, load order is in index.html)
- `art/`      the painted heroes (made by Jed with Gemini): `<id>.webp` full figure for hero select, `<id>-face.webp` for every portrait. The 3D models in heroes.js follow their colours and weapons, wear the painted face (`<id>-skin.webp`, all but Gorrun), and stand in the painting's pose (`STANCE`). Ink outlines and banded shading come from `GFX.ink` and the `toon` material; Low graphics turns the outlines off.
- `data.js`   heroes, skills, battle spells, items. Skills are small `cast(g, h, aim, level)` functions.
- `sim.js`    the match engine: map, walls, pathfinding, combat, buffs, gold, XP, waves, camps, bosses, vision. Fixed 30 steps a second, no DOM.
- `ai.js`     bot decisions (`think`) and the team plan (`plan`). Adds methods to `Game`.
- `icons.js`  24 x 24 SVG icons.
- `art.js`    painted tile art for every ability, battle spell and item, keyed by ability name, spell name or item id.
- `gfx.js`    lighting, the shared surface material, shadows, glow and colour pass, graphics tiers.
- `models.js` shape builder, minions, monsters and buildings.
- `terrain.js` ground, river, trees, rocks and grass.
- `heroes.js` the ten hero models (`HERO_MODELS`), `heroRig` and `poseRig`.
- `vfx.js`    a signature effect for every ability and spell, weapon swings and muzzle flashes.
- `view.js`   Three.js rendering, effects, health bars, fog. Reads the match state and drains `game.ev`; it must never change the match.
- `ui.js`     hero select, touch pad, keyboard, shop, scoreboard, sound, main loop. `window.LB` is a debug handle.

## Current state
- 11 heroes; each match takes one per position (three junglers: Sable, Kiri, Tallow, so one sits out each side).
- Works: hero select, 7 battle spells, 3 difficulties, touch and keyboard control, drag to aim with cancel, skill levels, 34 items (24 of them built from parts),
  turrets with aggro, 12 jungle camps, Tidewyrm (2:00) and Colossus (5:30), bushes, fog, recall, kill streaks, team orders to bots, end screen.
- Last balance runs: matches average 10 to 12 minutes, hero win rates between about 35% and 65% over 20-match samples.
- Menu > Controls and view: joystick size, camera distance, graphics (Auto, High, Medium, Low), frame rate readout (saved on the device).
- Tested in desktop Chrome at phone sizes in landscape. NOT yet tested on a real phone.
- Not built: online multiplayer (all other players are bots), accounts, skins, saved match history, music.

## Interface rules (from Jed)
- Landscape only on mobile phones (tablets and computers are left alone). There `index.html` hands over to `wide.html`, which runs the game in a frame and draws it sideways when the phone is upright. Do not design portrait layouts. Code that needs the real page (full screen) uses `window.frameElement?.ownerDocument`.
- Spacing uses 8, 16 and 24px only: 8 inside a group, 24 between groups. One left margin. Equal padding on every side of a card.
- Buttons are 48px tall with 8px between them. In the match HUD they are smaller: 40px tools, 72px attack, 52px skills.
- Never linear animation: ease-out, 200 to 300 ms. Stagger list items by a few milliseconds. Pressed buttons scale to 0.96 and spring back.
- Menus open from the button that was tapped.

## Ideas for next steps
1. Test on a real phone and tune joystick size, camera distance and frame rate.
2. Online play: `sim.js` is separate from rendering, so it can run on a Node server with clients sending `input` and casts.
   For that, all randomness should go through `g.rnd()` (sim, data and ai already do).
3. More heroes: add an entry to `HEROES` in data.js and a model to `HERO_MODELS` in heroes.js, a row in vfx.js and art in art.js. Every position needs at least two heroes; spares sit a match out. A new hero also needs `art/<id>.webp`, `art/<id>-face.webp` and `art/<id>-skin.webp`.
