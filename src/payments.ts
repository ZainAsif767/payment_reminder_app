import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { db } from './firebase/database'

export const currencies = ['USD', 'EUR', 'GBP', 'PKR', 'INR', 'CAD', 'AUD']
export interface Payment {
  id: string
  title: string
  description: string
  dueDate: string
  paid: boolean
  amount: number | null // minor units
  currency: string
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
            const data = record.data()
            return {
              ...data,
              id: record.id,
              dueDate: data.dueDate.toDate().toISOString().slice(0, 10),
            } as Payment
          }),
        )
      },
      () => setFailed(true),
    )
  }, [uid])

  async function save(details: Details, id?: string) {
    if (!uid) {
      const next = { ...details, id: id ?? crypto.randomUUID() }
      setItems((rows) => [...(rows ?? []).filter((item) => item.id !== id), next])
      return
    }
    const payments = collection(db!, 'accounts', uid, 'payments')
    const data = { ...details, dueDate: new Date(details.dueDate) }
    if (id) await updateDoc(doc(payments, id), data)
    else await addDoc(payments, data)
  }

  async function change(id: string, paid?: boolean) {
    if (!uid) {
      setItems((rows) =>
        paid === undefined
          ? (rows ?? []).filter((item) => item.id !== id)
          : (rows ?? []).map((item) => (item.id === id ? { ...item, paid } : item)),
      )
      return
    }
    const ref = doc(db!, 'accounts', uid, 'payments', id)
    if (paid === undefined) await deleteDoc(ref)
    else await updateDoc(ref, { paid })
  }

  return { items, failed, save, change }
}
