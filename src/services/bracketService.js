import { httpsCallable } from 'firebase/functions'
import { collection, getDocs } from 'firebase/firestore'
import { db, functions } from '../firebase/config'

function call(name, payload) {
  if (!functions) throw new Error('Firebase is not configured.')
  return httpsCallable(functions, name)(payload).then((result) => result.data)
}
export const generateTournamentBracket = (payload) => call('generateTournamentBracket', payload)
export const setBracketMatchWinner = (payload) => call('setBracketMatchWinner', payload)
export async function getTournamentBracket(tournamentId) {
  if (!db) return []
  const snap = await getDocs(collection(db, 'tournaments', tournamentId, 'bracket'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.round - b.round || a.matchNumber - b.matchNumber)
}
