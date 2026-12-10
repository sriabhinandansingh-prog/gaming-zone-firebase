import { httpsCallable } from 'firebase/functions'
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore'
import { db, functions } from '../firebase/config'

function call(name, payload) {
  if (!functions) throw new Error('Firebase is not configured.')
  return httpsCallable(functions, name)(payload).then((result) => result.data)
}
export const createMatch = (payload) => call('createMatch', payload)
export const submitMatchResult = (payload) => call('submitMatchResult', payload)
export const reportMatch = (payload) => call('reportMatch', payload)
export const reviewMatchResult = (payload) => call('reviewMatchResult', payload)
export const listPendingMatchResults = () => call('listPendingMatchResults', {}).then((data) => data.items || [])
export async function getMyMatches(uid) {
  if (!db) return []
  const q = query(collection(db, 'matches'), where('participantUserIds', 'array-contains', uid), orderBy('startAt', 'asc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}
