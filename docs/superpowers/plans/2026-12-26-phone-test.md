# Phone test build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax for tracking.

**Goal:** Frame rate readout, joystick size and camera distance settings, and a way to open the game on a phone.

**Architecture:** One new menu entry opens a sheet built by `ui.js`. Camera distance is a multiplier held by `view.js`. A Playwright test drives the real page.

**Tech Stack:** Plain scripts, Three.js r128, Playwright (preinstalled) for the UI test.

**Spec:** docs/superpowers/specs/2026-12-26-phone-test-design.md

## Global Constraints
- Spacing 8, 16, 24px only; buttons 48px tall, 8px apart; ease-out 200 to 300 ms.
- `view.js` never changes the match. No build step, no new runtime dependency.
- Settings live in localStorage under `lb.`.

## Review Focus
- A stored value that is not one of the choices: fall back to the default.
- Far camera in a wide or tall window: units and map still drawn to the screen edges.
- Changing joystick size between drags: the next drag is centred under the thumb.
- Opening the settings mid-match: the match stays paused until the sheet is closed.
- Phone in portrait and landscape: the sheet fits and the readout covers no control.

---

### Task 1: Settings sheet, joystick size, camera distance, frame rate

**Files:** Modify `ui.js`, `view.js`, `style.css`, `index.html`. Create `test/uitest.js`.

**Interfaces:**
- Produces: `View.setZoom(k: number)`, `View.zoom: number` (default 1).
- Storage: `lb.stick` 104 | 128 | 160 (default 128); `lb.zoom` 0.85 | 1 | 1.18 (default 1); `lb.fps` boolean (default false).
- DOM: menu entry "Controls and view"; choices `button[data-set][data-v]` with `aria-checked`; readout `#fps`.

- [ ] Step 1: Write `test/uitest.js`: serve the repo, answer the cdnjs request from a local three r128 file (`THREE_JS` env var), start a match at 390x844 and assert: menu has "Controls and view"; picking Large makes `#stick` 160px wide and a drag stays centred under the pointer; full drag gives `G.input` length 1; Far raises the camera; frame rate on shows `#fps` matching `/\d+ fps/`; match time does not advance while the sheet is open; values survive a reload; junk stored values give defaults; no page errors.
- [ ] Step 2: Run it, expect failure on the missing menu entry.
- [ ] Step 3: Implement.
- [ ] Step 4: Run the UI test and `node test/simtest.js 10 1`; look at screenshots in portrait and landscape.
- [ ] Step 5: Commit.

### Task 2: Play on a phone

**Files:** Modify `CLAUDE.md`. Create `.nojekyll`.

- [ ] Step 1: Add `.nojekyll`, document the UI test and the Pages address in CLAUDE.md.
- [ ] Step 2: Commit and push `claude/clever-mendel-bu0u7c`.
- [ ] Step 3: Give Jed the steps: repo Settings, Pages, Deploy from a branch, `claude/clever-mendel-bu0u7c`, `/ (root)`.
