import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, runTransaction, type DocumentData } from 'firebase/firestore'
import { db } from './firebase/database'

import { split, type Share, receive } from './money'
import { dates, type Cadence, type Repeat } from './schedule'

export const currencies = ['USD', 'EUR', 'GBP', 'PKR', 'INR', 'CAD', 'AUD']
export interface Payment {
  id: string
  title: string
  description: string
  dueDate: string
  paid: boolean
  amount: number | null // minor units
  currency: string
  linked?: string
  person?: string
  received?: number
  promised?: string
  lead?: number
  manage?: string
  series?: string
  cadence?: Cadence
}
export type Details = Omit<Payment, 'id'>

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function labelDate(key: string) {
  return new Date(key).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function status(item: Payment, today: string) {
  return item.paid
    ? 'Paid'
    : item.dueDate < today
      ? 'Overdue'
      : item.dueDate === today
        ? 'Due today'
        : 'Upcoming'
}

function unpack(data: DocumentData, id: string): Payment {
  return { ...data, id, dueDate: data.dueDate.toDate().toISOString().slice(0, 10) } as Payment
}

function equal(a: Payment, b: Payment) {
  return (
    Object.keys(a).length === Object.keys(b).length &&
    (Object.keys(a) as (keyof Payment)[]).every((k) => a[k] === b[k])
  )
}

function samples(): Payment[] {
  const now = new Date()
  const rows: [string, string, number, number, boolean][] = [
    ['Electricity bill', 'Apartment utilities', 8240, -2, false],
    ['Internet', 'Home broadband', 5999, 0, false],
    ['Studio rent', 'Monthly lease', 125000, 3, false],
    ['Gym membership', 'Fitness club', 4500, 6, false],
    ['Car insurance', 'Quarterly premium', 31800, 12, false],
    ['Music subscription', 'Family plan', 1699, -5, true],
    ['Phone bill', 'Mobile plan', 2800, -8, true],
  ]
  return rows.map(([title, description, amount, days, paid]) => ({
    id: title,
    ...(title === 'Car insurance' ? { title: 'Design invoice', person: 'Alex', received: 10000 } : {}),
    ...(title === 'Gym membership' ? { lead: 5 } : {}),
    title,
    description,
    amount,
    currency: 'USD',
    paid,
    dueDate: dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)),
  }))
}

export function usePayments(uid?: string) {
  const [items, setItems] = useState<Payment[] | null>(() => (uid ? null : samples()))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!uid || !db) return
    return onSnapshot(
      collection(db, 'accounts', uid, 'payments'),
      (snapshot) => {
        setItems(
          snapshot.docs.map((record) => {
            return unpack(record.data(), record.id)
          }),
        )
      },
      () => setFailed(true),
    )
  }, [uid])

  // Atomically create a schedule or update exactly the version the user saw.
  // Stable IDs make retries harmless even if the first acknowledgement was lost.
  async function commit(next: Payment[], previous?: Payment) {
    if (!uid) {
      setItems((rows) => [
        ...(rows ?? []).filter((row) => row.id !== previous?.id && !next.some((p) => p.id === row.id)),
        ...next,
      ])
      return
    }
    const payments = collection(db!, 'accounts', uid, 'payments')
    await runTransaction(db!, async (tx) => {
      const records = await Promise.all(
        (previous ? [previous] : next).map((row) => tx.get(doc(payments, row.id))),
      )
      if (previous) {
        const old = records[0].data()
        if (!old || !equal(previous, unpack(old, previous.id))) throw Error('Changed elsewhere')
        if (previous.person) {
          const ref = doc(db!, 'confirmations', uid, 'bills', previous.id)
          const invitation = await tx.get(ref)
          if (invitation.exists()) {
            if (!next.length || invitation.data().expires.toMillis() <= Date.now()) tx.delete(ref)
            else if (previous.received !== next[0].received)
              tx.update(ref, {
                state: next[0].paid ? 'received' : 'open',
                amount: next[0].amount! - next[0].received!,
              })
          }
        }
        if (!next.length) tx.delete(records[0].ref)
      } else if (records.some((r) => r.exists())) {
        if (records.every((r, i) => r.exists() && equal(next[i], unpack(r.data()!, r.id)))) return
        throw Error('Already saved')
      }
      for (const { id, ...data } of next)
        tx.set(doc(payments, id), { ...data, dueDate: new Date(data.dueDate) })
    })
  }

  async function save(
    details: Details,
    previous?: Payment,
    repeat?: Repeat,
    draft = crypto.randomUUID() as string,
    share?: Share,
  ) {
    if (previous) {
      const edited = { ...previous, ...details }
      if (details.lead == null) delete edited.lead
      if (!details.manage) delete edited.manage
      return commit([edited], previous)
    }
    if (share) return commit(split({ ...details, id: draft + '-0' }, share))
    const days = repeat ? dates(details.dueDate, repeat) : [details.dueDate]
    return commit(
      days.map((dueDate, i) => ({
        ...details,
        dueDate,
        paid: i === 0 && details.paid,
        id: draft + '-' + i,
        ...(repeat ? { series: draft, cadence: repeat.cadence } : {}),
      })),
    )
  }

  async function change(item: Payment, paid?: boolean) {
    return commit(paid === undefined ? [] : [{ ...item, paid }], item)
  }

  async function record(item: Payment, cents: number) {
    return commit([receive(item, cents)], item)
  }
  return { items, failed, save, change, record }
}
