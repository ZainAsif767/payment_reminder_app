import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase/database'

export type Profile = { name: string; photo: string }

export function googlePhoto(user: User) {
  const google = user.providerData.find((provider) => provider.providerId === 'google.com')
  const url = google && (google.photoURL || user.photoURL)
  return url?.startsWith('https://lh3.googleusercontent.com/') ? url : undefined
}

export function useProfile(user: User | null) {
  const [saved, setSaved] = useState<Profile | null>()
  const [failed, setFailed] = useState(false)
  const uid = user?.uid
  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      doc(db!, 'accounts', uid, 'settings', 'profile'),
      (snap) => setSaved(snap.exists() ? (snap.data() as Profile) : null),
      () => setFailed(true),
    )
  }, [uid])
  const profile = saved ?? {
    name: user?.displayName || user?.email?.split('@')[0] || 'Duewise user',
    photo: saved === null ? 'google' : 'initials',
  }
  return { profile, failed, loading: !!uid && saved === undefined && !failed }
}

export function saveProfile(user: User, profile: Profile) {
  return setDoc(doc(db!, 'accounts', user.uid, 'settings', 'profile'), profile)
}

// Re-encode the center square. The original file and camera metadata stay on this device.
export async function thumbnail(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw Error('file')
  const image = await createImageBitmap(file)
  try {
    const side = Math.min(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const context = canvas.getContext('2d')!
    context.fillStyle = '#edf5ef'
    context.fillRect(0, 0, 256, 256)
    context.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    )
    const photo = canvas.toDataURL('image/jpeg', 0.86)
    return photo.length <= 96000 ? photo : canvas.toDataURL('image/jpeg', 0.65)
  } finally {
    image.close()
  }
}
