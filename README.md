# Gaming Zone — Esports Platform Starter

Responsive React + Vite frontend with Firebase Authentication/Firestore integration points.

## Run locally

```bash
npm install
cp .env.example .env
# Fill .env with your Firebase web app configuration
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Firebase setup

1. Create a Firebase project at https://console.firebase.google.com/.
2. Register a Web App and copy its configuration into `.env` (use the `VITE_` variable names in `.env.example`).
3. Enable Email/Password under Authentication → Sign-in method.
4. Create a Cloud Firestore database.
5. Publish `firestore.rules` from Firebase Console → Firestore → Rules.
6. Create the first admin account normally, then securely change its `role` to `admin` using a trusted administrative environment. Never let a public client assign itself an admin role.

## Included in this starter

- Responsive home page, tournament listing, leaderboard, login, signup and player dashboard.
- Firebase Auth signup/login/logout services.
- User profile document creation on signup.
- Firestore tournament listing service with sample fallback content.
- Starter Firestore security rules.

## Launch policy

Gaming Zone currently runs free-entry, non-cash competitions only. Paid entry, deposits, cash prizes, wallets and withdrawals are disabled pending separate legal and product approval.

## Phase 2: Tournament management (Solo + Squad)

### Frontend
- `/tournaments`: live open tournament list and registration modal.
- `/admin`: admin-only tournament creation screen (requires Firebase custom claim `admin` or `superadmin`).
- `src/services/tournamentService.js`: callable Cloud Function clients.

### Firestore schema

`tournaments/{tournamentId}`
```js
{
  title: string, game: string, format: 'solo' | 'squad', teamSize: number,
  capacity: number, registeredCount: number, entryFee: 0, prizePool: 0,
  description: string, status: 'open' | 'closed' | 'completed',
  createdBy: uid, createdAt: Timestamp, startAt: Timestamp
}
```

`registrations/{tournamentId_uid}`
```js
{
  tournamentId: string, userId: uid, format: 'solo' | 'squad',
  teamName: string | null, teamMembers: string[], slotUnits: 1,
  status: 'confirmed', entryFee: 0, createdAt: Timestamp
}
```

Capacity is measured in entries: one solo player or one squad occupies one slot. Squad members are names/game IDs; only the authenticated leader owns the registration. For a production competition, consider requiring each teammate to accept an invite before final confirmation.

### Backend security
- Callable Cloud Functions use Firebase Auth and App Check.
- Tournament creation requires a Firebase custom claim (`admin` or `superadmin`).
- Registration uses a Firestore transaction to enforce capacity and duplicate prevention.
- Client-side Firestore writes to registrations are denied.
- Free registration is confirmed by a trusted Cloud Function; the browser cannot write registrations directly.

### Setup and deploy
1. Install frontend dependencies: `npm install`.
2. Copy `.env.example` to `.env` and set Firebase web app values plus `VITE_FUNCTIONS_REGION=asia-south1` and `VITE_FIREBASE_APPCHECK_SITE_KEY` (reCAPTCHA v3 site key).
3. Install function dependencies: `cd functions && npm install && cd ..`.
4. Enable Firebase Authentication, Firestore, App Check and billing/Cloud Functions requirements in Firebase console.
5. Deploy rules and indexes: `firebase deploy --only firestore:rules,firestore:indexes`.
6. Deploy functions: `firebase deploy --only functions`.
7. Start app: `npm run dev`.

### Granting the first admin
Use a trusted local environment with Firebase Admin SDK credentials. Never expose service-account credentials in the browser or commit them to Git. Example script:
```js
import { initializeApp, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
initializeApp({ credential: applicationDefault() })
await getAuth().setCustomUserClaims('FIREBASE_UID_HERE', { admin: true })
```
The user should sign out and sign in again (or refresh their ID token) to receive the claim. Do not allow users to grant themselves admin status.

### Important production note
Cloud Functions with `enforceAppCheck: true` require App Check to be configured in the client and Firebase console before callable requests succeed. Configure a real App Check provider before launch. This code is a development foundation, not a completed payment flow or legal/compliance review.

## Phase 4 — Multi-game esports and match operations

The launch configuration is deliberately limited to free-entry, non-cash competitions. Tournament creation rejects non-zero entry fees or cash prize pools, and player registration confirms a free slot directly. Payment integrations are removed from the active launch backend. See [COMPLIANCE-READINESS.md](./COMPLIANCE-READINESS.md) for the India-specific launch gate and official references. This is not a legal clearance.

### Match operations
- Admin callable `createMatch` creates a match from confirmed tournament registrations and snapshots participant UIDs.
- Room ID/password are readable only by admins and the match's registered participants through Firestore rules.
- Players use `/matches` to see assigned matches and submit placement, score and optional HTTPS evidence URL.
- Admin callable `reviewMatchResult` approves/rejects a submission. Approved results update the leaderboard points.
- Participants can file fair-play reports through `reportMatch`; reports are admin-readable only.
- Admin Studio includes a pending result review queue; approved results are reflected in the live public leaderboard.

### Deploy Phase 4
```bash
cd functions && npm install && cd ..
firebase deploy --only functions,firestore:rules,firestore:indexes
```

### Match setup
1. Create a free tournament from Admin Studio.
2. Copy the tournament document ID from the success message.
3. Register test player accounts and confirm the tournament registrations.
4. In Admin Studio, create a match using the tournament ID, match title, room ID/password and start time.
5. Registered participants sign in and open **My Matches**.
6. Participants submit results; an admin reviews them.

### Legal/product launch gate
Before enabling any entry fees, deposits, cash prizes, paid wallets, withdrawals or paid contests, obtain qualified Indian legal advice and verify current central/state requirements, applicable esports recognition/registration, age controls, publisher permissions, tax/payment obligations and platform policies. These features are not part of this launch build.


## Current limitations
- This is a development foundation; Firebase project credentials, App Check provider, indexes, admin custom claims and deployment are not configured by this package.
- Squad registration currently records the team leader account plus teammate names/game IDs. Room access is granted to registered account UIDs; teammate invitations and separate teammate account verification are a future phase.
- Match evidence currently accepts an HTTPS link; secure in-app evidence uploads, automated anti-cheat integrations and dispute appeals are future work.
- Run a complete staging test and security review before public launch.

## Phase 5 — Player profiles and team accounts

### Player profiles
- `/profile` lets signed-in players maintain a gamer tag, short bio, country, favourite games and game IDs.
- `updatePlayerProfile` validates and writes private account data to `users/{uid}` and a limited public card to `publicProfiles/{uid}`.
- Public profile documents deliberately exclude email and authentication details. Game IDs are player-entered and are **not independently verified** in this phase.

### Team accounts
- `/teams` supports team creation, owner-issued invitations by Gaming Zone account UID, and invitation acceptance/decline.
- `createTeam`, `inviteTeamMember` and `respondTeamInvite` are authenticated callable functions with App Check enforcement.
- Team owner and roster membership are maintained server-side. Clients cannot directly write team or invitation documents.
- Team roster limit is currently 5 accounts. Change this only after defining supported game-specific roster rules.

### Phase 5 deploy
```bash
cd functions && npm install && cd ..
firebase deploy --only functions,firestore:rules,firestore:indexes
npm run dev
```

Configure Firebase Authentication, Firestore, App Check and the Functions region first. Test with two separate player accounts: create a team on account A, invite account B using B's Firebase UID, then accept on B. The current profile game-ID fields are self-reported; do not label them verified until a documented publisher/platform verification flow exists.

## Phase 6 — Single-elimination tournament brackets

- Admins can generate one bracket per tournament from confirmed registrations (2–256 entries).
- The bracket is generated server-side, uses deterministic registration order, pads to the next power of two, and resolves bye paths automatically.
- `/brackets/:tournamentId` displays public fixtures. Admins can confirm a winner only from the two entrants in a ready match; the backend advances that entrant to the next round.
- The final winner is recorded on the tournament document as `championEntryId` and `championLabel`.
- Bracket documents are read-only to clients. Generation and winner decisions require an authenticated admin and App Check.

### Phase 6 limitations
- This phase implements single elimination only. Double elimination, round robin, Swiss pairing, game-specific scoring, and automatic match-room scheduling are not included.
- Winner confirmation is an admin decision, not automatic based on an untrusted player score submission. Resolve reports and verify evidence before selecting a winner.
- Registration order is used for seeding; there is no ranking-based seed or random draw UI yet.
- Bracket generation is one-time and locks the confirmed registration snapshot. Do not generate until registration is closed and the roster has been audited.

### Deploy Phase 6
```bash
cd functions && npm install && cd ..
firebase deploy --only functions,firestore:rules,firestore:indexes
npm run dev
```


## Phase 7 — Round-robin competitions
Generate round-robin fixtures from the Admin callable `generateRoundRobinFixtures` with `{ tournamentId, drawMode: "registration" | "random", roundSpacingMinutes }`. Admins approve a winner using `setRoundRobinFixtureWinner`. Public fixtures and standings are available at `/fixtures/:tournamentId`. Supports 2–32 entries; standings award 3 points per win and 0 per loss. Double-elimination is not included in this phase.
