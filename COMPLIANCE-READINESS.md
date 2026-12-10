# Gaming Zone — India compliance readiness (not legal advice)

**Launch configuration:** free-entry competitions, no deposits, no cash entry fees, no cash prizes, no redeemable coins/credits, no betting, no wagers, no wallet, and no withdrawals.

## Why the product is restricted this way

The Promotion and Regulation of Online Gaming Act, 2025 came into force on 1 May 2026. It prohibits offering, facilitating, advertising or participating in an online money game/service and prohibits related fund transfers. The Act defines an e-sport as an organised competitive multiplayer event governed by predefined rules, but the statutory definition also requires recognition under the National Sports Governance Act, 2025 and registration with the Authority/agency. The definition contemplates registration/participation fees solely for competition entry or administrative costs and performance-based prize money only within the e-sport category, and excludes bets, wagers and stakes.

The Promotion and Regulation of Online Gaming Rules, 2026 provide the recognition/registration and user-safety framework. The Rules also require service providers of online social games or e-sports to maintain an effective grievance-redressal mechanism and address user-safety, fair-play, cybersecurity and data-retention requirements through applicable directions and codes.

**Do not assume that a tournament is a legally recognised e-sport merely because it uses a popular competitive video game or calls itself an esports event.** Recognition/registration, the particular game, organiser/service-provider role, event model, revenue model, prize source, publisher permissions and current directions all need case-specific review.

## Launch controls in this codebase

- Tournament creation rejects any non-zero entry fee or cash prize pool.
- Registration is free and is confirmed by a trusted Cloud Function.
- Razorpay code and checkout UI have been removed from the active application/backend.
- No deposits, wallets, withdrawable balances, paid credits, bets, wagers or cash-out flows are implemented.
- Match-room access is restricted by Firestore rules to admins and registered participant accounts.
- Results require admin approval before leaderboard points are written.
- Participants can submit fair-play reports; admins can review match-result submissions.

## Before public launch

1. Obtain advice from an Indian lawyer familiar with the 2025 Act, 2026 Rules, National Sports Governance Act, consumer protection, privacy/data protection and applicable state requirements.
2. Confirm whether Gaming Zone, each game, and the organiser's proposed role need recognition, categorisation, determination or registration. Obtain the applicable written status/certificate before describing any title or event as a recognised e-sport.
3. Review publisher tournament/community guidelines, trademarks, game assets, streaming/broadcast permissions and anti-cheat policies for every title enabled.
4. Publish clear Terms of Service, Privacy Notice, tournament rules, eligibility/age policy, code of conduct, fair-play policy, refund policy if any lawful non-contest service is ever sold, and a grievance contact/escalation process.
5. Add age-appropriate access controls, user verification where required, moderation, report handling, account deletion/data requests, retention schedules, security incident response and audit logs.
6. Review cloud-region/data retention obligations, cybersecurity controls, Firebase rules, App Check, administrator MFA, least-privilege access, backups and incident recovery.
7. Do not enable fees, prize money, sponsorship-funded rewards, redeemable points or any monetisable/transferable in-game value without a fresh written legal and product approval. A prize funded by a sponsor still needs review; do not assume it is automatically permitted.

## Official references

- [Promotion and Regulation of Online Gaming Act, 2025 — MeitY PDF](https://www.meity.gov.in/static/uploads/2025/10/8a7f103cefc68ed8aaa2ebc9a2ed7c13.pdf)
- [Promotion and Regulation of Online Gaming Rules, 2026 — Gazette PDF](https://www.meity.gov.in/static/uploads/2026/04/7e0b02d37fd07f81fa48578a9996aa85.pdf)
- [MeitY Act, corrigenda and Rules collection](https://www.meity.gov.in/documents/act-and-policies/promotion-andregulation-of-online-gaming-act-2025-and-its-corrigenda-kTMxQjMtQWa)
- [PIB / MeitY announcement of the 2026 Rules](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2254606&lang=2&reg=3)

This document is a product-engineering checklist, not a legal opinion or a declaration that Gaming Zone is compliant or authorised to operate as a registered e-sports service.
