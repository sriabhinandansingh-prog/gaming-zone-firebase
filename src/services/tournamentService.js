import { collection, getDocs, query, where, orderBy, limit, doc, getDoc } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { db, functions } from '../firebase/config'

export async function getOpenTournaments() {
  if (!db) return []
  const q = query(collection(db, 'tournaments'), where('status', '==', 'open'), orderBy('startAt', 'asc'), limit(50))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export async function getTournament(tournamentId) {
  if (!db) throw new Error('Firebase is not configured.')
  const snap = await getDoc(doc(db, 'tournaments', tournamentId))
  if (!snap.exists()) throw new Error('Tournament not found.')
  return { id: snap.id, ...snap.data() }
}

export async function createTournament(payload) {
  if (!functions) throw new Error('Firebase is not configured.')
  return httpsCallable(functions, 'createTournament')(payload).then((r) => r.data)
}

export async function registerForTournament(payload) {
  if (!functions) throw new Error('Firebase is not configured.')
  return httpsCallable(functions, 'registerForTournament')(payload).then((r) => r.data)
}
