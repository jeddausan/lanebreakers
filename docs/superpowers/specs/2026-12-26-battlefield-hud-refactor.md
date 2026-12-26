# Battlefield and HUD refactor: audit and plan

Brief from Jed (26 December 2026), with a painted target picture of a mobile MOBA match.

## Audit
| Area | What is there |
|---|---|
| Engine | Plain scripts, no build step. `sim.js` runs the match at 30 steps a second with no DOM and reports events. |
| Renderer | Three r128 (`view.js`). Own glow, tone and colour pass on High and Medium (`gfx.js`). |
| Shaders | Ground (patched standard material), water, model material with baked surface values, ink outline, particles and effects. |
| Lighting | Sky/ground light, one sun with a 2048 shadow map, sky reflection map. |
| HUD | DOM buttons in `ui.js`, health bars on a canvas over the 3D picture. Match HUD and menus share one file. |
| Minimap | 264 px canvas redrawn 10 times a second. Drag to look. Team orders drop a ping. No tap-to-ping. |
| Input | Floating joystick, hold to attack (any, minion, tower), drag to aim, auto-aim, drag empty screen to look. |
| Assets | The map and models are built in code. The only art files are the hero paintings in `art/`. No 3D files. |
| Networking | None. Friends and chat are bots. |

Cost per frame, counted in headless Chromium at 844x390 after the previous battlefield change:

| Graphics | Draw calls | Triangles |
|---|---|---|
| High (shadows and glow) | 640 to 700 | about 930k |
| Low | 215 to 230 | about 350k |

Nothing has been measured on a real phone. High is likely too heavy to hold 60 fps on a mid-range phone.

## Rules that stay
- `sim.js`, `ai.js` and `data.js` are not changed, so walkability, skills and balance are untouched.
- The view and HUD read match state and never write it.
- Original art only. Low graphics stays usable on weak phones.

## Stages (one commit or more each, pushed when checked)
1. **Battlefield**: flagstone and cobble lanes, grass and moss, shore transitions; stone retaining walls with glowing rune pillars on the existing impassable walls; flat plank bridges where lanes cross the river; crates, barrels, braziers; evergreen and autumn trees.
2. **Towers and cores**: stepped bases, crystal and rune cores, range ring when you are near, warning when a tower aims at you, clearer hit flash.
3. **Combat readability**: crisper bars and names, team rings, ground warnings for hero and minion attacks.
4. **HUD and minimap**: move the match HUD into `hud.js` and `hud.css`; top bar with portraits, score, timer, K/D/A and tower counts; framed minimap with icons; gold, shop and scoreboard at top right; joystick glow; framed skill slots; health, mana and experience bar at the bottom.
5. **Performance**: batch still props by area, trim shadow casters, reuse effect meshes, measure again.

## Where this differs from the picture
- The picture is a painted render. Code-built scenery can follow its layout, colour and HUD, not match its detail. Hero models are unchanged: they need 3D files (see the champion 3D plan).
- No microphone button or ping meter: there is no voice chat and no server.
- Framed plates return behind score and gold, which an earlier request had removed.
- The picture labels a gunslinger "Ignara". Ignara stays a fire mage.
- Bridges are flat decks, so movement over the river is unchanged.
