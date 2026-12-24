import { deleteDoc, doc, getDoc, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore'
import { backend } from './firebase'
import { db } from './database'

const vapidKey = import.meta.env.VITE_VAPID_KEY
export const configured = Boolean(vapidKey && import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID)

function subscription(uid: string) {
  return doc(db!, 'reminders', uid)
}

export async function hasReminders(uid: string) {
  return (await getDoc(subscription(uid))).exists()
}

export async function enable(uid: string) {
  if (!('Notification' in window) || (await Notification.requestPermission()) !== 'granted') {
    throw new Error('Permission required')
  }
  const { getMessaging, getToken, isSupported } = await import('firebase/messaging')
  if (!(await isSupported())) throw new Error('Unsupported browser')
  const token = await getToken(getMessaging(backend!.app), { vapidKey })
  if (!token) throw new Error('Missing token')
  await setDoc(subscription(uid), {
    token,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    updatedAt: serverTimestamp(),
  })
}

export async function disable(uid: string) {
  await deleteDoc(subscription(uid))
}

export async function removeBrowserToken(uid: string) {
  if (!configured || !('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.getRegistration(
    '/firebase-cloud-messaging-push-scope',
  )
  if (!registration) return
  const { getMessaging, deleteToken, getToken } = await import('firebase/messaging')
  const messaging = getMessaging(backend!.app)
  try {
    if (Notification.permission !== 'granted' || !(await registration.pushManager.getSubscription()))
      return
    const token = await getToken(messaging, { vapidKey })
    const ref = subscription(uid)
    // Another browser may have replaced the opt-in while this one was signed in.
    await runTransaction(db!, async (transaction) => {
      const current = await transaction.get(ref)
      if (current.data()?.token === token) transaction.delete(ref)
    })
  } finally {
    await deleteToken(messaging)
  }
}
