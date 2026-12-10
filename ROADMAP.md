# Gaming Zone product roadmap

## Product direction

A web-first, multi-game esports competition platform with a professional sports presentation. The platform is focused on discovering competitions, managing teams, scheduling matches, verifying results and building player rankings. Android follows after the web release is stable.

## Current milestone — Phase 4 implemented in this package

- Multi-game catalogue configuration for popular competitive titles.
- Free-entry Solo and Squad tournament creation and registration.
- Server-side capacity and duplicate-registration checks.
- Admin match scheduling and private room credentials.
- Participant match center and result submission.
- Admin result-review queue and approved-result leaderboard updates.
- Fair-play reporting callable.
- Payment checkout and money features removed from the active launch code.

## Next milestones

| Phase | Deliverables | Acceptance criteria |
|---|---|---|
| 5. Player identity | Public player profile, avatar, game IDs, stats, privacy settings | A player can edit their profile; public profile exposes only approved fields |
| 6. Squad & team system | Team creation, captain role, member invitations, join/leave approvals | Every teammate has an authenticated account and explicit match access |
| 7. Tournament formats | Single/double elimination, round robin, group stages, match generation | Brackets and fixtures are deterministic and admin-auditable |
| 8. Scoring engine | Per-game scoring templates, placement/kill/round scoring, tie-break rules | Scoring rules are versioned and only approved results affect rankings |
| 9. Trust & safety | Secure evidence uploads, dispute appeals, moderation queue, audit logs, rate limits | Reports have owners, status, evidence retention and resolution history |
| 10. Notifications | Email/in-app notifications for registration, schedules, room updates and results | Users can control preferences and notifications are idempotent |
| 11. Compliance & security gate | Legal review, publisher permissions, age controls, grievance workflow, privacy and security assessment | Written sign-off and completed staging security checklist before public launch |
| 12. Web launch | PWA, accessibility, SEO, analytics, backups, monitoring, load testing | Staging tests pass; rollback and incident-response plans are ready |
| 13. Android | Reuse APIs and design system; evaluate Capacitor/PWA packaging vs React Native | Android QA, privacy review, crash monitoring and store-policy review pass |

## Multi-game architecture

Keep game-specific rules in configuration rather than scattered conditionals. Each game configuration should define supported formats, team size, match modes, result fields, scoring rules, age/publisher restrictions and whether the game is enabled in the current region. Do not activate a game until publisher rules and applicable recognition/registration requirements have been reviewed.

## Recommended backend domains

- Identity: users, public profiles, account verification and role claims.
- Teams: teams, membership, invitations and captain permissions.
- Competition: games, tournaments, registrations, brackets and fixtures.
- Match operations: rooms, schedules, results, evidence and disputes.
- Ranking: versioned scoring policies, approved results and leaderboard snapshots.
- Trust & safety: reports, moderation actions, audit events and grievance handling.
- Platform: notifications, configuration, monitoring and feature flags.

## Release gates

1. No production secrets in frontend code or Git.
2. App Check, MFA for administrators, least-privilege roles and tested Firestore rules.
3. Load and abuse testing for registration capacity, callable functions and match-room access.
4. Privacy notice, terms, game-specific rules, age policy, support/grievance contact and data-retention policy.
5. Legal review under the current Indian online-gaming and sports framework; no paid-money features unless the exact model has written legal and regulatory approval.
6. Publisher/community tournament permission review for every enabled game.
7. Staging sign-off, backups, monitoring, incident response and rollback plan.

## Phase 5 — Player profiles and team accounts (implemented in this package)
- Player profile editor with gamer tag, bio, country, favourite games and self-reported game IDs.
- Private user profile and limited public profile document separation.
- Team creation, owner-only invitations by account UID, accept/decline flow, and server-managed roster membership.
- Firestore rules deny client writes to teams, invitations and public profile documents.
- Current limitation: game IDs are self-reported; team size defaults to five and should be configured per title in a later game-rules phase.

## Phase 6 — Single-elimination brackets (implemented)
- Generate fixtures from confirmed tournament registrations (2–256 entries).
- Automatic bye resolution and round progression.
- Admin-only winner confirmation and champion recording.
- Public bracket viewer at `/brackets/:tournamentId`.

## Remaining tournament-engine work
- Double elimination and round-robin formats.
- Seeded/random draw controls and registration freeze controls.
- Match room generation per bracket fixture.
- Result-to-bracket adjudication workflow with dispute holds.


## Phase 7 — Round-robin fixtures and standings (implemented in this package)
- Admin can generate a round-robin draw for 2–32 confirmed entries.
- Supports registration-order or random draw.
- Circle-method fixture generation handles odd entry counts with a bye.
- Fixtures are scheduled by round using the tournament start time and configurable spacing.
- Admin-only result adjudication; standings award 3 points for a win and 0 for a loss.
- Public fixtures and standings page at `/fixtures/:tournamentId`.
- Double elimination and multi-stage group-to-playoff remain future work; this phase does not claim to implement them.
