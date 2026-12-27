# Lanebreakers

A MOBA (5v5 on three lanes, or 3v3 and 1v1 on the middle lane) that runs in the browser, started in a Claude chat on 26 December 2026.
The original request: "Create a game like mobile legends, all logic, functionality, starts with 10 Hero",
with 2 mages, 2 fighters, 2 assassins, 2 marksmen and 2 tank/support.
Heroes, names, items and art are original. Keep it that way: do not add characters, names or art from Mobile Legends or other games.

## Run and test
- Play: `npx serve .` (or any static server), then open the address. There is no build step.
- Balance and crash test: `node test/simtest.js 10 1` plays 10 bot matches. Second number is difficulty: 0 easy, 1 normal, 2 hard.
  It prints winners, match length, and KDA, gold and damage per hero. A third number picks the match size (1, 3 or 5).
- Rules tests (no browser): `node test/modetest.js` for match sizes, Mend and invited allies; `node test/metatest.js` for rewards, shop, quests and the rest of the lobby's saved progress. Run it after any change to data.js, sim.js or ai.js.
- `node test/gameplaytest.js` covers target lock (tap an enemy), the death recap, the speed boost out of base and player ratings.
- `node test/qualitytest.js` covers Auto graphics; `node test/aimtest.js` drives the cancel spot in Chromium (about a minute).
- Interface test: `node test/uitest.js [shotDir]` drives the page in Chromium at phone size (needs Playwright). Offline, set `THREE_JS` to a local three r128 `three.min.js`.
- Phone play: GitHub Pages serves the repo root (`.nojekyll`, no build) at https://jeddausan.github.io/lanebreakers/ once switched on in the repo settings.
- Three.js r128 loads from cdnjs, fonts from Google Fonts.

## Champion 3D production
`assets/champions/` holds each champion's concept sheet, references, budget, status and visual QA (see its README). Dashboard at `/dev/champions.html`; `tools/champion-renders.js` and `tools/check-model.js`; run `node test/championtest.js` after changing a record or adding a hero. `tools/sculpt/` makes a rigged GLB and its weapon from a concept sheet for free (`make.sh`, steps in its README; measurements in `specs.json`). All eleven champions wear such models in the game. Jed approved Tavrik; the other ten wait for Jed's sign-off (status Visual QA), and each `qa.md` says what is imperfect. The sheets show no backs, so the backs are our interpretation. `sculpts.js` loads the files. Never mark a champion complete without looking at its renders beside the sheet.

## Files (plain scripts, load order is in index.html)
- `art/`      the painted heroes (made by Jed with Gemini): `<id>.webp` full figure for hero select, `<id>-face.webp` for every portrait. The 3D models in heroes.js follow their colours and weapons, wear the painted face (`<id>-skin.webp`, all but Gorrun), and stand in the painting's pose (`STANCE`). Ink outlines and banded shading come from `GFX.ink` and the `toon` material; Low graphics turns the outlines off.
- `data.js`   heroes, skills, battle spells, items. Skills are small `cast(g, h, aim, level)` functions.
- `sim.js`    the match engine: map, walls, pathfinding, combat, buffs, gold, XP, waves, camps, bosses, vision. Fixed 30 steps a second, no DOM.
- `ai.js`     bot decisions (`think`) and the team plan (`plan`). Adds methods to `Game`.
- `icons.js`  24 x 24 SVG icons.
- `art.js`    tile art for every ability, battle spell and item, keyed by ability name, spell name or item id. `art/icons.webp` is Jed's icon sheet (81 tiles of 80 px, 9 to a row, order in `SHEET`); Tallow's four abilities are not on it and are drawn in the file.
- `gfx.js`    lighting, the shared surface material, shadows, glow and colour pass, graphics tiers.
- `quality.js` decides the level when graphics is on Auto: steps down only after several slow seconds, undoes a step that did not help, and climbs back. `View.warm()` draws every effect once behind the versus screen so no shader is built mid-fight; add new effect materials to it, and never dispose them.
- `models.js` shape builder, minions, monsters and buildings.
- `terrain.js` ground, river, trees, rocks and grass, and the dressing: contact shade and cloud shadows, inlaid base floors, lane-edge stones, river banks, lanterns, banners, flagstone lanes, stone walls with rune pillars on `WALLS`, shallow fords where the lanes cross the river, braziers, crates and barrels.
- `heroes.js` the built-in hero models, now used only until a sculpted one has loaded or if it fails (`HERO_MODELS`), `heroRig` and `poseRig`.
- `sculpts.js` loads sculpted champions (GLB files, one line each in `LIST`) and gives `heroRig` a rig with the same joints as the built-in ones, so `poseRig`, skins, outlines and fading work unchanged. The chosen champion loads first, then the match's, then the rest one at a time in the background. Options per champion: `hands`, `spear`, `staff`, `bright` (matches the painting's brightness). A file that will not load leaves the built-in model. Its small reader is ours because three r128's own loader decodes pictures in a way older iPhones handle badly. Test: `node test/sculpttest.js`.
- `fxkit.js`  what the effects are made of: shaped particles, shockwaves, light pillars, crystals, rubble, blade sweeps, lightning, shot trails, status auras. Low graphics thins it out. Don't dispose per-effect materials (the shader would rebuild).
- `vfx.js`    a signature effect for every ability and spell, weapon swings and muzzle flashes.
- `view.js`   Three.js rendering, effects, health bars, fog. Reads the match state and drains `game.ev`; it must never change the match.
- `audio.js`  the audio manager: master/music/SFX/voice/UI buses, a pool of 24 positional voices, limits per sound and group, variation, the announcer queue. It names no champion. `Sound.unlock()` must come from a tap or key.
- `combat-audio.js` turns match events into manifest sounds; hidden enemies are silent. `music.js` is the two synthesised tunes, used only if the files in `MUSIC` will not load; those two tracks are Jed's picks from YouTube (licences not yet checked, see `audio/CREDITS.md`) and stream through one audio element.
- `audio/`    MP3s and `manifest.js` (hero, ability and event to files), both generated: edit `tools/sound-design.js`, then `node tools/make-sounds.js` (`tools/make-voice.js` for announcer lines). Recordings go in `audio/custom/` via `CUSTOM` or `MUSIC`, credited in `audio/CREDITS.md`. `dev/sounds.html` plays everything. Test: `node test/audiotest.js`.
- `meta.js`   saved progress: profile, coins, gems, quests, battle pass, events, mail, skins, loadouts, guild, companions. No DOM.
- `theme.css` the finish, loaded last: gold and glass tokens, type, tap areas. Cinzel is for titles only, smallest text 9px (Jed asked for everything smaller).
- `config.js`, `account.js` Google sign-in (Supabase), unique player names and cloud saves; off while `config.js` is empty. `vendor/supabase.js` is the official library (MIT), loaded only when configured. Tables and access rules are in `supabase/migrations/`, setup steps in `docs/ACCOUNTS_SETUP.md`. Tests: `node test/accounttest.js`, `sh test/dbtest.sh`.
- `scene.js`  the painted backdrop of the home screen. `art/lobby.webp`, if added, replaces it.
- `lobby.js`  the home screen and its panels. `lobby.css` styles them.
- `hud.js`, `hud.css` the match HUD from Jed's target picture: score plates with turret counts, tools beside the minimap, gold, shop and scoreboard top right, joystick trim, and the VICTORY / DEFEAT finale after a core falls (the blast itself is `coreFall` in view.js). `hud.css` loads after `theme.css`.
- `typing.js` the game's own keyboard, used only while `wide.js` draws the game sideways (the phone's keyboard cannot be turned). New text fields need an `id`; move to one with `Typing.focus`. Test: `node test/typingtest.js`.
- `ui.js`     launch screen, match start and end, touch pad, keyboard, shop, scoreboard, settings, main loop. `window.LB` is a debug handle.

## Design skills
`.claude/skills/` holds UI UX Pro Max (seven skills, MIT, copied from github.com/nextlevelbuilder/ui-ux-pro-max-skill at 990fab9). Use it for interface work; the interface rules below win over its advice. Its logo and banner generators call outside AI services, so ask Jed before running those.

`effekseer-vfx` and `vfx-review` (MIT, github.com/kanaworksai-hue/effekseer-vfx-skill at b0eea10) make Effekseer effects for Godot or Unity. The game's effects are its own Three.js code, so they would need EffekseerForWebGL first; building and rendering need macOS (Apple silicon) or Windows with Godot 4. Ask Jed before running their setup (about 250 MB).

The 28 `blender-*` skills (MIT, github.com/EL4CTEO/blender-skills at 04fbfe6) cover sculpting, UVs, baking, rigging, LODs and GLB export for the champion models. Start with `blender-core`. They need Blender 5.2 or 5.3 (official build at download.blender.org/release/Blender5.3), found through `BLENDER_EXE`; cloud sessions do not have it unless it is downloaded again. The scripts were read before installing (no network calls) but have not been run yet. The paintings in `assets/champions/` stay the design authority.

## Current state
- 11 heroes; each match takes one per position (three junglers: Sable, Kiri, Tallow, so one sits out each side).
- Works: launch screen, home screen, 1v1 / 3v3 / 5v5, 6 battle spells plus Mend for every hero, 3 difficulties, touch and keyboard control, drag to aim with cancel, skill levels, 34 items (24 of them built from parts),
  turrets with aggro, 12 jungle camps, Tidewyrm (2:00) and Colossus (8:00), bushes, fog, recall, kill streaks, team orders to bots, end screen.
- Last balance runs: matches average about 14 minutes (10 to 18; all pacing numbers are in `PACE` at the top of sim.js), hero win rates between about 35% and 65% over 20-match samples.
- Settings: master, music, SFX, voice and UI volume, joystick size, camera distance, camera pan speed, HUD size, button size, graphics (Auto, High, Medium, Low), frame rate readout (saved on the device).
- Tested in desktop Chrome at phone sizes in landscape. NOT yet tested on a real phone.
- Home screen (from Jed's reference): profile, coins and gems, daily chest, mail, skin shop (four tint series; a skin repaints the 3D model, not the painting), events, battle pass, daily quests, login rewards, champions, loadout, inventory, guild, friends, world chat, watching a friend's match.
- There is no game server. Friends, guild mates and chat are computer players and are labelled Bot; keep that label while they are bots. Coins and gems are earned by playing only: no real-money purchases.
- Progress is kept in the browser (`localStorage`). Accounts: the database is live (Supabase project `lanebreakers`); the sign-in button appears once Jed switches on Google there.
- Not built: online multiplayer. Before it, match rewards must be decided by a server, not the page.

## Interface rules (from Jed)
- Landscape only on mobile phones (tablets and computers are left alone). There `index.html` hands over to `wide.html`, which runs the game in a frame and draws it sideways when the phone is upright. Do not design portrait layouts. Android turns the screen itself (`wide.js`); iPhones cannot, so the frame stays. `wide.js` also passes the safe areas into the frame, with a minimum for rounded corners. Code that needs the real page (full screen) uses `window.frameElement?.ownerDocument`.
- Spacing uses 8, 16 and 24px only: 8 inside a group, 24 between groups. One left margin. Equal padding on every side of a card.
- No gradients on the interface (Jed): every surface is one flat see-through colour. Only progress fills, cooldown sweeps and scroll fades may use one.
- The cancel spot for a skill sits above the ultimate, just out of reach of a full upward drag.
- No solid cards: panels are see-through tinted glass. Panels (shop, scoreboard, settings and every lobby panel) are small and sit to the side or top, never covering the whole screen.
- Text and buttons are small.
- Buttons are tournament style, not toy-like (Jed): two corners cut (the `--frame` and `--frame-gold` border images in `theme.css`, gold for the chosen one), flat dark steel, thin metal edge, condensed capitals (`--btnf`, Barlow Condensed). No glossy highlights, pill shapes or thick drop shadows. Match controls stay round.
- Menu and panel sizes come from the tokens at the top of `style.css` (`--h-btn`, `--h-btn-sm`, `--h-row`, `--gap*`, `--r*`, `--fs-*`, `--panel-w`). Change a token or the one rule for a component; do not add a second override further down. Side panels are as tall as their content and scroll with a faded foot. The match HUD has its own sizes.
- Buttons are 40px tall (32px inside panels) with 8px between them. In the match HUD: 30px tools, 54px attack, 40px skills, 30px attack modes, 32px recall, Mend and spell at the bottom middle, with a few pixels of extra tap room around each.
- The match HUD has no health and mana bar at the bottom and no champion portraits in the top strip (Jed removed both).
- Buttons on the match screen must work while the joystick is held: a second finger sends no `click`, so `ui.js` makes one. Test taps with two fingers.
- Never linear animation: ease-out, 200 to 300 ms. Stagger list items by a few milliseconds. Pressed buttons scale to 0.96 and spring back.
- Menus open from the button that was tapped.
- The camera looks around by dragging the minimap or any empty part of the match screen (not the joystick zone), and returns on release.

## Ideas for next steps
1. Test on a real phone and tune joystick size, camera distance and frame rate.
2. Online play: `sim.js` is separate from rendering, so it can run on a Node server with clients sending `input` and casts.
   For that, all randomness should go through `g.rnd()` (sim, data and ai already do).
3. A real backend (for example Supabase) for accounts, real friends and chat, and online matches.
4. More heroes: add an entry to `HEROES` in data.js and a model to `HERO_MODELS` in heroes.js, a row in vfx.js, art in art.js and sounds in `tools/sound-design.js`. Every position needs at least two heroes; spares sit a match out. A new hero also needs `art/<id>.webp`, `art/<id>-face.webp` and `art/<id>-skin.webp`.
