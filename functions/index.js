import { initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore'
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { createHash } from 'node:crypto'

initializeApp()
const db = getFirestore()
const REGION = 'asia-south1'
// App Check is an anti-abuse layer on top of auth + role checks. Set
// ENFORCE_APP_CHECK=true once a reCAPTCHA v3 site key is configured in the
// Firebase console and in the client build; otherwise callable requests fail.
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true'
const isAdmin = (request) => request.auth?.token?.admin === true || request.auth?.token?.superadmin === true
const clean = (value, max = 80) => String(value ?? '').trim().slice(0, max)

export const createTournament = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const data = request.data || {}
  const title = clean(data.title, 70), game = clean(data.game, 40).toUpperCase()
  const format = data.format === 'solo' ? 'solo' : data.format === 'squad' ? 'squad' : null
  const capacity = Number(data.capacity), entryFee = Number(data.entryFee), prizePool = Number(data.prizePool)
  const teamSize = format === 'solo' ? 1 : Number(data.teamSize)
  const startDate = new Date(data.startAt)
  if (title.length < 4 || !game || !format || !Number.isInteger(capacity) || capacity < 2 || capacity > 10000 || !Number.isInteger(teamSize) || teamSize < 1 || teamSize > 10 || entryFee !== 0 || prizePool !== 0 || !Number.isFinite(startDate.getTime()) || startDate <= new Date()) {
    throw new HttpsError('invalid-argument', 'Check the tournament details. Gaming Zone launch tournaments must be free to enter and cannot offer cash prizes.')
  }
  const ref = db.collection('tournaments').doc()
  await ref.create({ title, game, format, teamSize, capacity, entryFee: 0, prizePool: 0, rewardType: 'none', description: clean(data.description, 1000), status: 'open', registeredCount: 0, createdBy: request.auth.uid, createdAt: FieldValue.serverTimestamp(), startAt: Timestamp.fromDate(startDate) })
  return { tournamentId: ref.id }
})

export const registerForTournament = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in before registering.')
  const uid = request.auth.uid
  const tournamentId = clean(request.data?.tournamentId, 128)
  if (!tournamentId || tournamentId.includes('/')) throw new HttpsError('invalid-argument', 'Invalid tournament.')
  const tournamentRef = db.collection('tournaments').doc(tournamentId)
  const registrationRef = db.collection('registrations').doc(`${tournamentId}_${uid}`)
  const teamName = clean(request.data?.teamName, 32)
  const teamMembers = Array.isArray(request.data?.teamMembers) ? request.data.teamMembers.map(x => clean(x, 60)).filter(Boolean) : []
  const result = await db.runTransaction(async (tx) => {
    const [tournamentSnap, existingSnap] = await Promise.all([tx.get(tournamentRef), tx.get(registrationRef)])
    if (!tournamentSnap.exists) throw new HttpsError('not-found', 'Tournament not found.')
    if (existingSnap.exists && ['pending_payment', 'confirmed'].includes(existingSnap.data().status)) throw new HttpsError('already-exists', 'You already have a registration for this tournament.')
    const t = tournamentSnap.data()
    if (t.status !== 'open' || t.startAt.toDate() <= new Date()) throw new HttpsError('failed-precondition', 'Registration is closed.')
    if (t.bracketStatus) throw new HttpsError('failed-precondition', 'Tournament registration is locked because its bracket has been generated or is being prepared.')
    if (Number(t.registeredCount || 0) >= Number(t.capacity)) throw new HttpsError('resource-exhausted', 'Tournament is full.')
    if (t.format === 'squad') {
      if (teamName.length < 2) throw new HttpsError('invalid-argument', 'Enter a team name.')
      if (teamMembers.length !== Number(t.teamSize) - 1) throw new HttpsError('invalid-argument', `Enter exactly ${Number(t.teamSize) - 1} teammate names or game IDs.`)
    }
    if (t.format === 'solo' && (teamName || teamMembers.length)) throw new HttpsError('invalid-argument', 'Solo registration cannot include team details.')
    if (Number(t.entryFee || 0) !== 0 || Number(t.prizePool || 0) !== 0) throw new HttpsError('failed-precondition', 'This launch platform currently supports free-entry, non-cash tournaments only.')
    tx.set(registrationRef, { tournamentId, userId: uid, format: t.format, teamName: t.format === 'squad' ? teamName : null, teamMembers: t.format === 'squad' ? teamMembers : [], status: 'confirmed', entryFee: 0, slotUnits: 1, createdAt: FieldValue.serverTimestamp() })
    tx.update(tournamentRef, { registeredCount: FieldValue.increment(1) })
    return { registrationId: registrationRef.id, status: 'confirmed', amount: 0, message: 'Free tournament registration confirmed.' }
  })
  return result
})

// Phase 4: Match operations. Room credentials are stored on match documents
// and Firestore rules restrict reads to admins and registered participants.
export const createMatch = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const tournamentId = clean(request.data?.tournamentId, 128)
  const title = clean(request.data?.title, 80)
  const roomId = clean(request.data?.roomId, 80)
  const roomPassword = clean(request.data?.roomPassword, 80)
  const startDate = new Date(request.data?.startAt)
  if (!tournamentId || tournamentId.includes('/') || title.length < 3 || !roomId || !Number.isFinite(startDate.getTime())) {
    throw new HttpsError('invalid-argument', 'Enter a valid tournament, match title, room ID and start time.')
  }
  const tournamentRef = db.collection('tournaments').doc(tournamentId)
  const tournamentSnap = await tournamentRef.get()
  if (!tournamentSnap.exists) throw new HttpsError('not-found', 'Tournament not found.')
  const registrations = await db.collection('registrations').where('tournamentId', '==', tournamentId).where('status', '==', 'confirmed').get()
  if (registrations.empty) throw new HttpsError('failed-precondition', 'No confirmed participants are registered yet.')
  const participantUserIds = [...new Set(registrations.docs.map(d => d.data().userId).filter(Boolean))]
  const matchRef = db.collection('matches').doc()
  await matchRef.create({
    tournamentId, tournamentTitle: tournamentSnap.data().title, game: tournamentSnap.data().game,
    title, roomId, roomPassword: roomPassword || null, participantUserIds,
    participantRegistrationIds: registrations.docs.map(d => d.id), status: 'scheduled',
    startAt: Timestamp.fromDate(startDate), createdBy: request.auth.uid,
    createdAt: FieldValue.serverTimestamp(), resultStatus: 'not_submitted',
  })
  return { matchId: matchRef.id, participants: participantUserIds.length }
})

export const submitMatchResult = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  const matchId = clean(request.data?.matchId, 128)
  const placement = Number(request.data?.placement)
  const score = Number(request.data?.score ?? 0)
  const evidenceUrl = clean(request.data?.evidenceUrl, 500)
  if (!matchId || matchId.includes('/') || !Number.isInteger(placement) || placement < 1 || placement > 100 || !Number.isFinite(score) || score < 0 || score > 100000 || (evidenceUrl && !/^https:\/\//i.test(evidenceUrl))) {
    throw new HttpsError('invalid-argument', 'Enter a valid placement, score and secure evidence URL.')
  }
  const ref = db.collection('matches').doc(matchId)
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists) throw new HttpsError('not-found', 'Match not found.')
    const match = snap.data()
    if (!match.participantUserIds?.includes(request.auth.uid)) throw new HttpsError('permission-denied', 'Only registered participants can submit results.')
    const submissionRef = ref.collection('resultSubmissions').doc(request.auth.uid)
    const submissionSnap = await tx.get(submissionRef)
    if (submissionSnap.exists && submissionSnap.data().status === 'approved') throw new HttpsError('failed-precondition', 'Your result has already been approved.')
    tx.set(submissionRef, {
      userId: request.auth.uid, placement, score, evidenceUrl: evidenceUrl || null,
      status: 'pending_review', submittedAt: FieldValue.serverTimestamp(),
    })
    tx.update(ref, { resultStatus: 'pending_review', updatedAt: FieldValue.serverTimestamp() })
  })
  return { submitted: true }
})

export const listPendingMatchResults = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const pending = await db.collectionGroup('resultSubmissions').where('status', '==', 'pending_review').limit(100).get()
  const items = await Promise.all(pending.docs.map(async (docSnap) => {
    const matchRef = docSnap.ref.parent.parent
    const matchSnap = matchRef ? await matchRef.get() : null
    return { matchId: matchRef?.id || '', playerUid: docSnap.id, ...docSnap.data(), matchTitle: matchSnap?.data()?.title || 'Match' }
  }))
  return { items }
})

export const reviewMatchResult = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const matchId = clean(request.data?.matchId, 128)
  const playerUid = clean(request.data?.playerUid, 128)
  const decision = request.data?.decision === 'approve' ? 'approved' : request.data?.decision === 'reject' ? 'rejected' : null
  if (!matchId || matchId.includes('/') || !playerUid || playerUid.includes('/') || !decision) throw new HttpsError('invalid-argument', 'Invalid review request.')
  const matchRef = db.collection('matches').doc(matchId)
  const resultRef = matchRef.collection('resultSubmissions').doc(playerUid)
  await db.runTransaction(async (tx) => {
    const [matchSnap, resultSnap] = await Promise.all([tx.get(matchRef), tx.get(resultRef)])
    if (!matchSnap.exists || !resultSnap.exists) throw new HttpsError('not-found', 'Match result not found.')
    if (resultSnap.data().status !== 'pending_review') throw new HttpsError('failed-precondition', 'This submission has already been reviewed.')
    if (decision === 'approved') {
      const result = resultSnap.data()
      const leaderboardRef = db.collection('leaderboard').doc(playerUid)
      const leaderboardSnap = await tx.get(leaderboardRef)
      const previous = leaderboardSnap.exists ? leaderboardSnap.data() : {}
      tx.set(leaderboardRef, {
        playerId: playerUid, points: Number(previous.points || 0) + Math.max(1, 101 - result.placement) + Math.floor(result.score),
        approvedResults: Number(previous.approvedResults || 0) + 1, updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true })
    }
    tx.update(resultRef, { status: decision, reviewedBy: request.auth.uid, reviewedAt: FieldValue.serverTimestamp() })
    tx.update(matchRef, { updatedAt: FieldValue.serverTimestamp() })
  })
  return { reviewed: true, decision }
})

export const reportMatch = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  const matchId = clean(request.data?.matchId, 128)
  const reason = clean(request.data?.reason, 500)
  if (!matchId || matchId.includes('/') || reason.length < 8) throw new HttpsError('invalid-argument', 'Please provide a match and a detailed report.')
  const matchSnap = await db.collection('matches').doc(matchId).get()
  if (!matchSnap.exists || !matchSnap.data().participantUserIds?.includes(request.auth.uid)) throw new HttpsError('permission-denied', 'Only match participants can report this match.')
  const reportRef = db.collection('matchReports').doc()
  await reportRef.create({ matchId, tournamentId: matchSnap.data().tournamentId, reporterUid: request.auth.uid, reason, status: 'open', createdAt: FieldValue.serverTimestamp() })
  return { reportId: reportRef.id }
})


// Phase 5: player identity and verified account-to-team membership.
export const updatePlayerProfile = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  const uid = request.auth.uid, data = request.data || {}
  const gamerTag = clean(data.gamerTag, 32), bio = clean(data.bio, 240), country = clean(data.country, 40)
  const favoriteGames = Array.isArray(data.favoriteGames) ? [...new Set(data.favoriteGames.map(x => clean(x, 40)).filter(Boolean))].slice(0, 8) : []
  const gameIds = {}
  if (data.gameIds && typeof data.gameIds === 'object' && !Array.isArray(data.gameIds)) {
    for (const [game, id] of Object.entries(data.gameIds).slice(0, 12)) {
      const g = clean(game, 40), value = clean(id, 60)
      if (g && value) gameIds[g] = value
    }
  }
  if (gamerTag.length < 2) throw new HttpsError('invalid-argument', 'Gamer tag must contain at least 2 characters.')
  const userRef = db.collection('users').doc(uid), publicRef = db.collection('publicProfiles').doc(uid)
  const existing = await userRef.get()
  if (!existing.exists) throw new HttpsError('failed-precondition', 'Player account profile was not found.')
  const profile = { gamerTag, bio, country, favoriteGames, gameIds, updatedAt: FieldValue.serverTimestamp() }
  await db.runTransaction(async tx => {
    tx.set(userRef, profile, { merge: true })
    tx.set(publicRef, { uid, gamerTag, bio, country, favoriteGames, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  })
  return { saved: true }
})

export const createTeam = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  const name = clean(request.data?.name, 32), game = clean(request.data?.game, 40)
  if (name.length < 2 || !game) throw new HttpsError('invalid-argument', 'Enter a valid team name and game.')
  const userSnap = await db.collection('users').doc(request.auth.uid).get()
  if (!userSnap.exists) throw new HttpsError('failed-precondition', 'Complete your player account first.')
  const teamRef = db.collection('teams').doc()
  await teamRef.create({ name, game, ownerUid: request.auth.uid, memberUids: [request.auth.uid], maxMembers: 5, status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() })
  return { teamId: teamRef.id }
})

export const inviteTeamMember = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  const teamId = clean(request.data?.teamId, 128), invitedUid = clean(request.data?.invitedUid, 128)
  if (!teamId || teamId.includes('/') || !invitedUid || invitedUid.includes('/') || invitedUid === request.auth.uid) throw new HttpsError('invalid-argument', 'Enter a valid player UID.')
  const teamRef = db.collection('teams').doc(teamId), inviteRef = db.collection('teamInvites').doc(`${teamId}_${invitedUid}`)
  await db.runTransaction(async tx => {
    const [teamSnap, invitedSnap, inviteSnap] = await Promise.all([tx.get(teamRef), tx.get(db.collection('users').doc(invitedUid)), tx.get(inviteRef)])
    if (!teamSnap.exists) throw new HttpsError('not-found', 'Team not found.')
    const team = teamSnap.data()
    if (team.ownerUid !== request.auth.uid) throw new HttpsError('permission-denied', 'Only the team owner can invite players.')
    if (!invitedSnap.exists) throw new HttpsError('not-found', 'No Gaming Zone account exists for this UID.')
    if ((team.memberUids || []).includes(invitedUid)) throw new HttpsError('already-exists', 'This player is already on the team.')
    if ((team.memberUids || []).length >= Number(team.maxMembers || 5)) throw new HttpsError('resource-exhausted', 'Team roster is full.')
    if (inviteSnap.exists && inviteSnap.data().status === 'pending') throw new HttpsError('already-exists', 'An invitation is already pending.')
    tx.set(inviteRef, { teamId, teamName: team.name, game: team.game, ownerUid: request.auth.uid, invitedUid, status: 'pending', createdAt: FieldValue.serverTimestamp() })
  })
  return { sent: true }
})

export const respondTeamInvite = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  const inviteId = clean(request.data?.inviteId, 180), decision = request.data?.decision
  if (!inviteId || inviteId.includes('/') || !['accept', 'decline'].includes(decision)) throw new HttpsError('invalid-argument', 'Invalid invitation response.')
  const inviteRef = db.collection('teamInvites').doc(inviteId)
  await db.runTransaction(async tx => {
    const inviteSnap = await tx.get(inviteRef)
    if (!inviteSnap.exists || inviteSnap.data().invitedUid !== request.auth.uid) throw new HttpsError('not-found', 'Invitation not found.')
    const invite = inviteSnap.data(), teamRef = db.collection('teams').doc(invite.teamId), teamSnap = await tx.get(teamRef)
    if (invite.status !== 'pending') throw new HttpsError('failed-precondition', 'This invitation is no longer pending.')
    if (decision === 'accept') {
      if (!teamSnap.exists || teamSnap.data().status !== 'active') throw new HttpsError('failed-precondition', 'This team is no longer active.')
      const members = teamSnap.data().memberUids || []
      if (members.length >= Number(teamSnap.data().maxMembers || 5)) throw new HttpsError('resource-exhausted', 'Team roster is full.')
      if (!members.includes(request.auth.uid)) tx.update(teamRef, { memberUids: FieldValue.arrayUnion(request.auth.uid), updatedAt: FieldValue.serverTimestamp() })
    }
    tx.update(inviteRef, { status: decision === 'accept' ? 'accepted' : 'declined', respondedAt: FieldValue.serverTimestamp() })
  })
  return { responded: true, decision }
})


// Phase 6: single-elimination bracket generation and admin-controlled winner advancement.
export const generateTournamentBracket = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const tournamentId = clean(request.data?.tournamentId, 128)
  if (!tournamentId || tournamentId.includes('/')) throw new HttpsError('invalid-argument', 'Invalid tournament ID.')
  const tournamentRef = db.collection('tournaments').doc(tournamentId)
  const tournamentSnap = await tournamentRef.get()
  if (!tournamentSnap.exists) throw new HttpsError('not-found', 'Tournament not found.')
  const existing = await tournamentRef.collection('bracket').limit(1).get()
  if (!existing.empty) throw new HttpsError('already-exists', 'A bracket already exists for this tournament.')
  const registrationsSnap = await db.collection('registrations').where('tournamentId', '==', tournamentId).where('status', '==', 'confirmed').get()
  const registrations = registrationsSnap.docs
  if (registrations.length < 2) throw new HttpsError('failed-precondition', 'At least two confirmed entries are required.')
  if (registrations.length > 256) throw new HttpsError('resource-exhausted', 'Single-elimination brackets currently support up to 256 entries.')
  const entries = await Promise.all(registrations.map(async (doc) => {
    const r = doc.data()
    let label = r.teamName || ''
    if (!label) {
      const profile = await db.collection('publicProfiles').doc(r.userId).get()
      label = profile.data()?.gamerTag || `Player ${String(r.userId).slice(0, 7)}`
    }
    return { entryId: createHash('sha256').update(doc.id).digest('hex').slice(0, 24), label: clean(label, 60) }
  }))
  // Keep registration order deterministic. Pad to the next power of two for byes.
  const size = 2 ** Math.ceil(Math.log2(entries.length))
  const slots = [...entries, ...Array(size - entries.length).fill(null)]
  const roundCount = Math.log2(size)
  const rounds = Array.from({ length: roundCount }, (_, r) => Array.from({ length: size / (2 ** (r + 1)) }, (_, m) => ({
    id: `r${r + 1}-m${m + 1}`, round: r + 1, matchNumber: m + 1,
    participantA: null, participantB: null, winnerEntryId: null,
    status: 'waiting', nextMatchId: r < roundCount - 1 ? `r${r + 2}-m${Math.floor(m / 2) + 1}` : null,
    nextSlot: r < roundCount - 1 ? (m % 2 === 0 ? 'participantA' : 'participantB') : null,
  })))
  rounds[0].forEach((match, i) => { match.participantA = slots[i * 2]; match.participantB = slots[i * 2 + 1] })
  // Resolve byes round-by-round. Later-round byes are valid only after both feeder matches resolve.
  for (let r = 0; r < rounds.length; r++) {
    for (const match of rounds[r]) {
      const a = match.participantA, b = match.participantB
      if (a && b) { match.status = 'ready'; continue }
      if (!a && !b) { match.status = 'empty'; continue }
      let feedersResolved = r === 0
      if (r > 0) {
        const previousA = rounds[r - 1][(match.matchNumber - 1) * 2]
        const previousB = rounds[r - 1][(match.matchNumber - 1) * 2 + 1]
        feedersResolved = ['bye', 'completed', 'empty'].includes(previousA?.status) && ['bye', 'completed', 'empty'].includes(previousB?.status)
      }
      if (feedersResolved) {
        const winner = a || b
        match.winnerEntryId = winner.entryId; match.status = 'bye'
        if (match.nextMatchId) {
          const next = rounds[r + 1][Math.floor((match.matchNumber - 1) / 2)]
          next[match.nextSlot] = winner
        }
      }
    }
  }
  const batch = db.batch()
  const bracketRef = tournamentRef.collection('bracket')
  let champion = null
  for (const round of rounds) for (const match of round) {
    if (match.round === roundCount && match.status === 'bye') champion = match.participantA || match.participantB
    batch.create(bracketRef.doc(match.id), { ...match, tournamentId, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() })
  }
  batch.update(tournamentRef, { bracketType: 'single_elimination', bracketStatus: champion ? 'completed' : 'active', championEntryId: champion?.entryId || null, updatedAt: FieldValue.serverTimestamp() })
  await batch.commit()
  return { created: true, entries: entries.length, rounds: roundCount, matches: rounds.reduce((n, r) => n + r.length, 0), champion: champion?.label || null }
})

export const setBracketMatchWinner = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const tournamentId = clean(request.data?.tournamentId, 128), matchId = clean(request.data?.matchId, 40), winnerEntryId = clean(request.data?.winnerEntryId, 180)
  if (!tournamentId || tournamentId.includes('/') || !/^r\d+-m\d+$/.test(matchId) || !winnerEntryId || winnerEntryId.includes('/')) throw new HttpsError('invalid-argument', 'Invalid bracket winner request.')
  const tournamentRef = db.collection('tournaments').doc(tournamentId)
  const matchRef = tournamentRef.collection('bracket').doc(matchId)
  await db.runTransaction(async (tx) => {
    const matchSnap = await tx.get(matchRef)
    if (!matchSnap.exists) throw new HttpsError('not-found', 'Bracket match not found.')
    const match = matchSnap.data()
    if (match.status !== 'ready') throw new HttpsError('failed-precondition', 'This match is not ready for winner confirmation.')
    const winner = [match.participantA, match.participantB].find(p => p?.entryId === winnerEntryId)
    if (!winner) throw new HttpsError('invalid-argument', 'Selected winner is not a participant in this match.')
    let nextRef = null, next = null
    if (match.nextMatchId) {
      nextRef = tournamentRef.collection('bracket').doc(match.nextMatchId)
      const nextSnap = await tx.get(nextRef)
      if (!nextSnap.exists) throw new HttpsError('failed-precondition', 'Next round match is missing.')
      next = nextSnap.data()
      if (next[match.nextSlot] && next[match.nextSlot].entryId !== winnerEntryId) throw new HttpsError('failed-precondition', 'Next round slot is already occupied.')
    }
    tx.update(matchRef, { winnerEntryId, status: 'completed', decidedBy: request.auth.uid, decidedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() })
    if (nextRef) {
      const update = { [match.nextSlot]: winner, updatedAt: FieldValue.serverTimestamp() }
      const otherSlot = match.nextSlot === 'participantA' ? 'participantB' : 'participantA'
      if (next[otherSlot]) update.status = 'ready'
      tx.update(nextRef, update)
    } else {
      tx.update(tournamentRef, { bracketStatus: 'completed', championEntryId: winnerEntryId, championLabel: winner.label, updatedAt: FieldValue.serverTimestamp() })
    }
  })
  return { advanced: true }
})


// Phase 7: round-robin fixtures with deterministic scheduling and admin adjudication.
export const generateRoundRobinFixtures = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const tournamentId = clean(request.data?.tournamentId, 128)
  const drawMode = request.data?.drawMode === 'random' ? 'random' : 'registration'
  const spacing = Number(request.data?.roundSpacingMinutes ?? 60)
  if (!tournamentId || tournamentId.includes('/') || !Number.isInteger(spacing) || spacing < 15 || spacing > 10080) throw new HttpsError('invalid-argument', 'Enter a valid tournament and round spacing (15 minutes to 7 days).')
  const tournamentRef = db.collection('tournaments').doc(tournamentId)
  await db.runTransaction(async tx => {
    const snap = await tx.get(tournamentRef)
    if (!snap.exists) throw new HttpsError('not-found', 'Tournament not found.')
    const t = snap.data()
    if (t.bracketStatus) throw new HttpsError('already-exists', 'A tournament draw has already started.')
    if (!t.startAt || t.startAt.toDate() <= new Date()) throw new HttpsError('failed-precondition', 'Tournament start time must be in the future.')
    tx.update(tournamentRef, { bracketType: 'round_robin', bracketStatus: 'preparing', drawMode, updatedAt: FieldValue.serverTimestamp() })
  })
  try {
    const registrationSnap = await db.collection('registrations').where('tournamentId', '==', tournamentId).where('status', '==', 'confirmed').get()
    if (registrationSnap.size < 2 || registrationSnap.size > 32) throw new HttpsError('failed-precondition', 'Round-robin requires 2 to 32 confirmed entries.')
    let docs = [...registrationSnap.docs].sort((a,b) => a.id.localeCompare(b.id))
    if (drawMode === 'random') {
      for (let i = docs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [docs[i], docs[j]] = [docs[j], docs[i]] }
    }
    const entries = await Promise.all(docs.map(async doc => {
      const r = doc.data(); let label = r.teamName || ''
      if (!label) { const profile = await db.collection('publicProfiles').doc(r.userId).get(); label = profile.data()?.gamerTag || `Player ${String(r.userId).slice(0,7)}` }
      return { entryId: createHash('sha256').update(doc.id).digest('hex').slice(0,24), label: clean(label,60) }
    }))
    const circle = [...entries]; if (circle.length % 2) circle.push(null)
    const rounds = circle.length - 1, perRound = circle.length / 2
    const fixtures = []
    const startAt = (await tournamentRef.get()).data().startAt.toDate()
    for (let round = 0; round < rounds; round++) {
      for (let i = 0; i < perRound; i++) {
        const a = circle[i], b = circle[circle.length - 1 - i]
        if (a && b) fixtures.push({ id: `rr${round+1}-m${i+1}`, round: round+1, matchNumber: i+1, participantA: a, participantB: b, status: 'scheduled', winnerEntryId: null, startAt: Timestamp.fromDate(new Date(startAt.getTime() + round * spacing * 60000)) })
      }
      circle.splice(1, 0, circle.pop())
    }
    const batch = db.batch(), fixtureRef = tournamentRef.collection('fixtures')
    fixtures.forEach(f => batch.create(fixtureRef.doc(f.id), { ...f, tournamentId, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }))
    batch.update(tournamentRef, { bracketStatus: 'active', fixtureCount: fixtures.length, roundCount: rounds, drawMode, updatedAt: FieldValue.serverTimestamp() })
    await batch.commit()
    return { created: true, entries: entries.length, rounds, fixtures: fixtures.length, drawMode }
  } catch (error) {
    await tournamentRef.update({ bracketStatus: FieldValue.delete(), bracketType: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }).catch(() => {})
    throw error
  }
})

export const setRoundRobinFixtureWinner = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.')
  if (!isAdmin(request)) throw new HttpsError('permission-denied', 'Admin permission required.')
  const tournamentId = clean(request.data?.tournamentId,128), fixtureId = clean(request.data?.fixtureId,40), winnerEntryId = clean(request.data?.winnerEntryId,80)
  if (!tournamentId || tournamentId.includes('/') || !/^rr\d+-m\d+$/.test(fixtureId) || !winnerEntryId) throw new HttpsError('invalid-argument','Invalid fixture result.')
  const tournamentRef = db.collection('tournaments').doc(tournamentId), fixtureRef = tournamentRef.collection('fixtures').doc(fixtureId)
  await db.runTransaction(async tx => {
    const [tournamentSnap, fixtureSnap] = await Promise.all([tx.get(tournamentRef),tx.get(fixtureRef)])
    if (!tournamentSnap.exists || !fixtureSnap.exists) throw new HttpsError('not-found','Tournament fixture not found.')
    if (tournamentSnap.data().bracketType !== 'round_robin' || tournamentSnap.data().bracketStatus !== 'active') throw new HttpsError('failed-precondition','Round-robin fixtures are not active.')
    const fixture = fixtureSnap.data()
    if (fixture.status === 'completed') throw new HttpsError('already-exists','This fixture already has an approved result.')
    const winner = [fixture.participantA,fixture.participantB].find(p => p?.entryId === winnerEntryId)
    if (!winner) throw new HttpsError('invalid-argument','Winner must be one of the fixture participants.')
    tx.update(fixtureRef,{ winnerEntryId, status:'completed', decidedBy:request.auth.uid, decidedAt:FieldValue.serverTimestamp(), updatedAt:FieldValue.serverTimestamp() })
  })
  return { approved:true }
})
