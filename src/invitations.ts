import { useState, useEffect } from 'react'
import { collection, onSnapshot, Timestamp } from 'firebase/firestore'
import { db } from './firebase/database'
export type Invite = {
  state: 'open' | 'disputed' | 'sent' | 'received'
  email: string
  expires: Timestamp
  title: string
  currency: string
  amount: number
}

export function useInvitations(uid?: string) {
  const [invites, setInvites] = useState<Map<string, Invite>>(new Map())
  useEffect(() => {
    if (uid)
      return onSnapshot(
        collection(db!, 'confirmations', uid, 'bills'),
        (snap) => setInvites(new Map(snap.docs.map((d) => [d.id, d.data() as Invite]))),
        () => setInvites(new Map()),
      )
  }, [uid])
  return invites
}
