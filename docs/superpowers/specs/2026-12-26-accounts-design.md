# Accounts: Google sign-in, player names, saved progress

Approved by Jed on 26 December 2026 as the first step towards online play. Later steps, in order:
1v1 by invite code, 3v3 and 5v5 with a queue, then real friends and chat.

## Goal
A player signs in with Google, picks a name nobody else has, and finds the same coins, skins and
progress on any device. Playing without signing in keeps working exactly as before.

## Not in this step
No match server, no friends or chat (they stay computer players labelled Bot), no purchases.

## Approaches considered
| Approach | Trade-off |
|---|---|
| Supabase Auth and tables, called from the page (chosen) | No server of our own to run. The page can write its own save, so coins can be edited by a determined player. |
| Our own server for accounts | Full control, but it has to be built, secured and paid for before anyone can sign in. |
| Google sign-in with progress kept on the device | No database, but nothing follows the player and names cannot be unique. |

## Design
- `config.js` holds the project address and publishable key (safe to be public). Empty means the game
  shows nothing about accounts.
- `vendor/supabase.js` is the official library (MIT), loaded only when configured.
- `account.js` signs in (PKCE), claims the name and keeps the save in step. It has no drawing code.
- Tables `lb_profiles` (name, unique ignoring case) and `lb_saves` (the `meta.js` state as JSON), both
  with row level security. The `lb_` prefix keeps them apart from anything else in a shared project.
- Which save wins on sign-in:
  - No cloud save yet: the device's progress is uploaded, unless it belongs to another account.
  - This device last synced this account and nothing changed elsewhere since: unsent changes are uploaded.
  - Otherwise the cloud save replaces the device's.
- On phones the game runs in a frame and Google refuses framed pages, so sign-in moves the whole window
  and the returned code is passed back into the frame.

## Before online matches
Rewards must be decided by the match server, not the page, or coins and ranks mean nothing.
