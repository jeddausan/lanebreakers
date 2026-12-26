# Turning on accounts

The code is finished and waits for a database. Until `config.js` is filled in, the game shows nothing
about accounts.

## 1. A database (decide which)
Supabase allows two active free projects and both are taken. Choose one:
- **Free the slot:** pause or delete the other project yourself in the Supabase dashboard.
- **Upgrade** the organization to the paid Pro plan.
- **Share an existing project:** the tables are prefixed `lb_`, but both apps would share one list of users.

Claude can then create the project, apply `supabase/migrations/` and fill in `config.js`.

## 2. Google sign-in key (only you can do this)
In [Google Cloud Console](https://console.cloud.google.com/), open **Google Auth Platform**:
1. **Branding:** app name Lanebreakers, your support email, home page
   `https://jeddausan.github.io/lanebreakers/`, privacy policy
   `https://jeddausan.github.io/lanebreakers/privacy.html`.
2. **Clients → Create client → Web application.**
   - Authorized JavaScript origin: `https://jeddausan.github.io`
   - Authorized redirect URI: `https://<project>.supabase.co/auth/v1/callback`
3. **Audience:** while it says *Testing*, only the test users you list can sign in. Publish it to let
   anyone in.

## 3. Give the key to Supabase (not to the chat, not to this repository)
In the Supabase dashboard for the project:
- **Authentication → Sign In / Providers → Google:** switch on, paste the Client ID and Client Secret.
- **Authentication → URL Configuration:** set the Site URL and add a redirect URL, both
  `https://jeddausan.github.io/lanebreakers/`.

## 4. Check on a real phone
Sign in from the browser and from the home screen icon. iPhones sometimes open Google outside the home
screen app; if sign-in does not come back to the game there, say so.

## Tests
`node test/accounttest.js` (which save wins, names) and `sh test/dbtest.sh` (who may read and write what).
