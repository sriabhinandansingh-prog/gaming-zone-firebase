# Deploying Gaming Zone to Firebase

Project: **my-gaming-zone**

## What is already prepared
- `firebase.json` — Hosting (`dist`), SPA rewrite to `index.html`, asset caching, Functions (`nodejs22`), Firestore rules.
- `scripts/deploy-firebase.sh` — one command, five steps, including the two-pass hosting
  deploy that reads the project's own web config from `/__/firebase/init.json`.
- `functions/index.js` — callable functions are region-pinned to `asia-south1`.

## The one thing that cannot be automated from here
Deploying to *your* Google account needs an authorisation token. Create one:

```bash
npm i -g firebase-tools
firebase login          # sign in with the Google account that owns my-gaming-zone
firebase login:ci       # prints a token
```

Then either:

```bash
FIREBASE_TOKEN=<token> ./scripts/deploy-firebase.sh
```

or paste the token into the agent chat so it can run the deploy for you.

## Console steps that only you can do (one time)
1. **Firestore** — create the database (production mode, `asia-south1`).
2. **Authentication** — enable Email/Password and (optional) Google.
3. **Blaze plan** — Cloud Functions requires pay-as-you-go billing.
4. **App Check** (recommended before public launch) — register a reCAPTCHA v3 site key,
   put it in `VITE_FIREBASE_APPCHECK_SITE_KEY`, and set `ENFORCE_APP_CHECK=true` on the
   functions so callable requests are verified.
5. **First admin** — grant the `admin` custom claim to your own UID with the Admin SDK
   (see README). Admin routes check the claim server-side; nobody can self-promote.

## Region note
`asia-south1` is used for functions. If your project cannot use that region, set
`VITE_FUNCTIONS_REGION` and the `REGION` constant to another supported region before deploying.
