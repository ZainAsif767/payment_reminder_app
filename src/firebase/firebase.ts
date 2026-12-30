import { initializeApp } from 'firebase/app'
import { Capacitor } from '@capacitor/core'
import {
  browserLocalPersistence,
  connectAuthEmulator,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

function connect() {
  if (import.meta.env.MODE === 'demo') return null
  if (!config.apiKey || !config.authDomain || !config.projectId || !config.appId) return null
  const app = initializeApp(config)
  // iOS uses native provider sheets. The browser redirect iframe can stall
  // startup in WKWebView on capacitor://, even for email sign-in.
  const auth = Capacitor.getPlatform() === 'ios'
    ? initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
    : getAuth(app)
  if (emulated) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099')
  }
  return { app, auth }
}

export const emulated = import.meta.env.DEV && config.projectId === 'demo-duewise'
export const backend = connect()
