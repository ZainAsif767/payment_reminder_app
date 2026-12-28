import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { LocalNotifications as local } from '@capacitor/local-notifications'
import { useEffect } from 'react'
import { dayKey, type Payment } from './payments'
import { alertDates, type Preference } from './alerts'
export const native = Capacitor.isNativePlatform()
const key = 'duewise.reminder'
export function preference(uid: string): Preference | null {
  try {
    const p = JSON.parse(localStorage.getItem(key) || 'null')
    return p?.uid === uid ? p.pref : null
  } catch {
    return null
  }
}
let queue = Promise.resolve()
function serialize(action: () => Promise<void>) {
  const task = queue.then(action)
  queue = task.catch(() => undefined)
  return task
}
export function clearAlerts() {
  if (!native) return Promise.resolve()
  return serialize(async () => {
    localStorage.removeItem(key)
    await local.cancelAll()
    await local.removeAllDeliveredNotifications()
  })
}
async function rebuild(items: Payment[], pref: Preference | null) {
  await local.cancelAll()
  if (!pref) return
  if ((await local.checkPermissions()).display !== 'granted') throw Error('Permission required')
  const notifications = alertDates(items, dayKey(), new Date(), pref).map((at, i) => ({
    id: 100 + i,
    title: 'Duewise',
    body: pref.weekly ? 'Your weekly review is ready.' : 'You have a deadline to review.',
    schedule: { at },
    isExactNotification: false,
  }))
  if (notifications.length) await local.schedule({ notifications })
}
export async function enableAlerts(uid: string, items: Payment[], pref: Preference) {
  if ((await local.requestPermissions()).display !== 'granted') throw Error('Permission required')
  return serialize(async () => {
    await rebuild(items, pref)
    localStorage.setItem(key, JSON.stringify({ uid, pref }))
  })
}
export function useAlerts(uid: string | undefined, items: Payment[] | null, today: string) {
  useEffect(() => {
    if (!native || !uid || !items) return
    const refresh = () => {
      void serialize(() => rebuild(items, preference(uid))).catch(() => undefined)
    }
    refresh()
    const handle = App.addListener('resume', refresh)
    return () => {
      void handle.then((h) => h.remove())
    }
  }, [uid, items, today])
}
