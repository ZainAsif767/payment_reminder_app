import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { backend, emulated } from './firebase'

export const db = backend ? getFirestore(backend.app) : null
if (db && emulated) connectFirestoreEmulator(db, '127.0.0.1', 8080)
