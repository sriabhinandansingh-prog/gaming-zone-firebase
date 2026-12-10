import { httpsCallable } from 'firebase/functions'
import { collection, getDocs } from 'firebase/firestore'
import { db, functions } from '../firebase/config'
function call(name,payload){ if(!functions) throw new Error('Firebase is not configured.'); return httpsCallable(functions,name)(payload).then(r=>r.data) }
export const generateRoundRobinFixtures = payload => call('generateRoundRobinFixtures',payload)
export const setRoundRobinFixtureWinner = payload => call('setRoundRobinFixtureWinner',payload)
export async function getRoundRobinFixtures(tournamentId){ if(!db) return []; const snap=await getDocs(collection(db,'tournaments',tournamentId,'fixtures')); return snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.round-b.round||a.matchNumber-b.matchNumber) }
