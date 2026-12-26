# Turning on accounts

The database is ready: Supabase project `lanebreakers` (Singapore), with the tables from
`supabase/migrations/` applied and `config.js` pointing at it. What is left needs your own sign-ins.
The "Sign in with Google" button stays hidden until Google is switched on (step 2).

## 1. Google sign-in key (only you can do this)
In [Google Cloud Console](https://console.cloud.google.com/), open **Google Auth Platform**:
1. **Branding:** app name Lanebreakers, your support email, home page
   `https://jeddausan.github.io/lanebreakers/`, privacy policy
   `https://jeddausan.github.io/lanebreakers/privacy.html`.
2. **Clients → Create client → Web application.**
   - Authorized JavaScript origin: `https://jeddausan.github.io`
   - Authorized redirect URI: `https://legsbxwocthljkvldcyn.supabase.co/auth/v1/callback`
3. **Audience:** while it says *Testing*, only the test users you list can sign in. Publish it to let
   anyone in.

## 2. Give the key to Supabase (not to the chat, not to this repository)
In the Supabase dashboard for the project:
- **Authentication → Sign In / Providers → Google:** switch on, paste the Client ID and Client Secret.
- **Authentication → Sign In / Providers → Email:** switch off. The game only uses Google.
- **Authentication → URL Configuration:** set the Site URL and add a redirect URL, both
  `https://jeddausan.github.io/lanebreakers/`.

## 3. Check on a real phone
Sign in from the browser and from the home screen icon. iPhones sometimes open Google outside the home
screen app; if sign-in does not come back to the game there, say so.

## Good to know
A free project pauses after about a week of very little use; resume it from the dashboard.

## Tests
`node test/accounttest.js` (which save wins, names) and `sh test/dbtest.sh` (who may read and write what).
