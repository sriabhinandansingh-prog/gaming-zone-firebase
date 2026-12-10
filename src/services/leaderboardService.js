import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase/config'

export async function getLeaderboard() {
  if (!db) return []
  const q = query(collection(db, 'leaderboard'), orderBy('points', 'desc'), limit(100))
  const snap = await getDocs(q)
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
}
