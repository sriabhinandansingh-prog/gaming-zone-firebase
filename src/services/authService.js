import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

export async function signUp({ name, email, password }) {
  if (!auth || !db) throw new Error('Firebase is not configured. Add your .env values first.')
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName: name })
  await setDoc(doc(db, 'users', credential.user.uid), {
    uid: credential.user.uid, name, email, role: 'player', createdAt: serverTimestamp(), avatarUrl: '',
  })
  return credential.user
}
export async function signIn({ email, password }) {
  if (!auth) throw new Error('Firebase is not configured. Add your .env values first.')
  return (await signInWithEmailAndPassword(auth, email, password)).user
}
export async function logOut() {
  if (!auth) return
  await signOut(auth)
}
