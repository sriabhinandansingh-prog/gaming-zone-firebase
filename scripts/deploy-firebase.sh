#!/usr/bin/env bash
# Full Gaming Zone deployment to Firebase.
#
#   FIREBASE_TOKEN=... ./scripts/deploy-firebase.sh
#
# FIREBASE_TOKEN comes from `firebase login:ci` (a CI token for the Google
# account that owns the project). Everything else is derived automatically.
set -euo pipefail
: "${FIREBASE_TOKEN:?FIREBASE_TOKEN is required (firebase login:ci)}"
PROJECT_ID="${FIREBASE_PROJECT:-my-gaming-zone}"
FB=(npx --yes firebase-tools@13 --token "$FIREBASE_TOKEN" --project "$PROJECT_ID")

echo "==> 1/5 installing dependencies"
npm install --no-audit --no-fund
( cd functions && npm install --no-audit --no-fund )

echo "==> 2/5 first hosting deploy (brings the site up so the web config is readable)"
npm run build
"${FB[@]}" deploy --only hosting --non-interactive

echo "==> 3/5 reading the project's web app config"
curl -fsS "https://${PROJECT_ID}.web.app/__/firebase/init.json" | node scripts/write-env.mjs

echo "==> 4/5 rebuilding with the real Firebase config"
npm run build
"${FB[@]}" deploy --only hosting --non-interactive

echo "==> 5/5 deploying Firestore rules, indexes and Cloud Functions"
"${FB[@]}" deploy --only firestore:rules,firestore:indexes --non-interactive || echo "!! rules/indexes failed - see message above"
"${FB[@]}" deploy --only functions --non-interactive || echo "!! functions failed - Cloud Functions needs the Blaze plan"

echo "==> done: https://${PROJECT_ID}.web.app"
