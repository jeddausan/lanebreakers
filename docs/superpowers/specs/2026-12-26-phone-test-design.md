# Phone test build: design

Approved by Jed on 26 December 2026.

## Intent
Make the game feel good in the hand. It has never run on a real phone, so get it onto one and let it be tuned there.

## Goals
- A link that opens the game on a phone (GitHub Pages, switched on by Jed in the repo settings).
- A frame rate readout that can be turned on from the in-match menu.
- Joystick size and camera distance settings in the same menu, saved on the phone.

## Non-goals
Online play, new heroes, balance changes, installing as an app, settings in the lobby.

## Approaches
1. GitHub Pages (chosen): free, no build step, the repo is already public. The page is public.
2. Local server on the same Wi-Fi: nothing public, but needs a computer running each time.
3. A claude.ai artifact: private, but the files would have to be merged into one page and kept in step with the repo.

## Constraints
- CLAUDE.md interface rules: 8/16/24px spacing, 48px buttons with 8px between, ease-out 200 to 300 ms, menus open from the tapped button.
- `view.js` must not change the match. No build step.

## Builder's calls
- The menu gains one entry, "Controls and view", opening a sheet from the menu button. The match stays paused while it is open.
- Joystick: Small, Medium (today's 128px, default), Large. Movement travel scales with it.
- Camera: Near, Normal (today's, default), Far.
- Frame rate: off by default. Shows frames per second and the current picture detail.
- Changes apply at once and are kept in localStorage under `lb.`.
