import { after, beforeEach, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  deleteDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  setLogLevel,
} from 'firebase/firestore'

setLogLevel('silent')
const env = await initializeTestEnvironment({
  projectId: 'demo-duewise',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
})
after(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const owner = env.authenticatedContext('alice').firestore()
const other = env.authenticatedContext('bob').firestore()
const guest = env.unauthenticatedContext().firestore()
const payments = 'accounts/alice/payments'
const path = payments + '/one'
const payment = {
  title: 'Rent',
  description: '',
  paid: false,
  dueDate: new Date('2027-02-01'),
  amount: null,
  currency: 'USD',
}
const optIn = { token: 'a'.repeat(100), updatedAt: serverTimestamp(), zone: 'UTC' }

test('owner can manage payments and their reminder subscription', async () => {
  await assertSucceeds(setDoc(doc(owner, path), payment))
  await assertSucceeds(getDocs(collection(owner, payments)))
  await assertSucceeds(updateDoc(doc(owner, path), { paid: true, amount: 10 }))
  await assertSucceeds(deleteDoc(doc(owner, path)))
  const reminder = doc(owner, 'reminders/alice')
  await assertSucceeds(setDoc(reminder, optIn))
  await assertSucceeds(getDoc(reminder))
  await assertSucceeds(deleteDoc(reminder))
})

test('other users and guests cannot access payment or token data', async () => {
  await setDoc(doc(owner, path), payment)
  await setDoc(doc(owner, 'reminders/alice'), optIn)
  for (const client of [guest, other]) {
    for (const id of [path, 'reminders/alice']) {
      await assertFails(getDoc(doc(client, id)))
      await assertFails(deleteDoc(doc(client, id)))
    }
    await assertFails(getDocs(collection(client, payments)))
    await assertFails(setDoc(doc(client, payments + '/two'), payment))
    await assertFails(updateDoc(doc(client, path), { paid: true }))
    await assertFails(setDoc(doc(client, 'reminders/alice'), optIn))
  }
})

test('reject invalid fields, token listing and legacy collection access', async () => {
  for (const data of [
    { title: ' ' },
    { paid: 1 },
    { user: 'bob' },
    { amount: -1 },
    { amount: 1.1 },
    { description: 'x'.repeat(1001) },
    { dueDate: null },
    { dueDate: new Date('2026-10-10T13:00Z') },
  ]) {
    await assertFails(setDoc(doc(owner, path), { ...payment, ...data }))
  }
  await assertFails(setDoc(doc(owner, 'reminders/alice'), { ...optIn, admin: true }))
  for (const name of ['reminders', 'payment', 'users', 'payments']) {
    await assertFails(getDocs(collection(owner, name)))
    await assertFails(setDoc(doc(owner, name + '/one'), payment))
  }
})
test('a recurrence requires a bounded identifier and known cadence', async () => {
  const ref = doc(owner, path)
  await assertSucceeds(setDoc(ref, { ...payment, series: 'a-1', cadence: 'monthly' }))
  await assertFails(updateDoc(ref, { cadence: 'invalid' }))
  await assertFails(updateDoc(ref, { series: '../escape' }))
})
test('promises require internally consistent minor units', async () => {
  const ref = doc(owner, path)
  await assertSucceeds(setDoc(ref, { ...payment, amount: 100, person: 'Ali', received: 1 }))
  await assertFails(updateDoc(ref, { paid: true }))
  await assertFails(updateDoc(ref, { received: 101 }))
  await assertFails(updateDoc(ref, { received: -1 }))
  await assertSucceeds(updateDoc(ref, { received: 100, paid: true }))
})
test('profiles are private, cannot be listed and only accept bounded photo choices', async () => {
  const path = 'accounts/alice/settings/profile'
  const profile = { name: 'Alice', photo: 'google' }
  const ref = doc(owner, path)
  await assertSucceeds(setDoc(ref, profile))
  await assertSucceeds(getDoc(ref))
  await assertSucceeds(updateDoc(ref, { photo: 'initials' }))
  await assertSucceeds(updateDoc(ref, { photo: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(90000) }))
  for (const client of [guest, other]) {
    await assertFails(getDoc(doc(client, path)))
    await assertFails(setDoc(doc(client, path), profile))
    await assertFails(deleteDoc(doc(client, path)))
  }
  await assertFails(getDocs(collection(owner, 'accounts/alice/settings')))
  for (const invalid of [
    { name: ' ' },
    { name: 'x'.repeat(81) },
    { role: 'admin' },
    { photo: 'https://example.test/avatar' },
    { photo: 'data:image/svg+xml;base64,AAAA' },
    { photo: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(96000) },
  ]) {
    await assertFails(updateDoc(ref, invalid))
  }
  await assertSucceeds(deleteDoc(ref))
})

test('cash snapshots are private and bounded', async () => {
  const ref = 'accounts/alice/settings/plan'
  const data = {
    cash: 1000,
    reserve: 200,
    asOf: '2027-03-01',
    payday: '2027-03-15',
    currency: 'PKR',
    settled: '[]',
  }
  await assertSucceeds(setDoc(doc(owner, ref), data))
  await assertFails(updateDoc(doc(owner, ref), { cash: -1 }))
  await assertFails(getDoc(doc(other, ref)))
  await assertFails(setDoc(doc(guest, ref), data))
})
test('one verified recipient may report sent but cannot read other bills or settle a debt', async () => {
  const ref = 'confirmations/alice/bills/one'
  const recipient = env
    .authenticatedContext('sam', { email: 'sam@test.net', email_verified: true })
    .firestore()
  const unverified = env
    .authenticatedContext('evil', { email: 'sam@test.net', email_verified: false })
    .firestore()
  const data = {
    title: payment.title,
    currency: 'USD',
    amount: 100,
    state: 'open',
    email: 'sam@test.net',
    expires: new Date(Date.now() + 3600000),
  }
  await setDoc(doc(owner, path), { ...payment, person: 'Sam', amount: 120, received: 20 })
  await assertFails(setDoc(doc(owner, ref), { ...data, amount: 120 }))
  await assertFails(setDoc(doc(owner, ref), { ...data, expires: new Date(Date.now() + 864000000) }))
  await assertSucceeds(setDoc(doc(owner, ref), data))
  for (const client of [unverified, other, guest]) await assertFails(getDoc(doc(client, ref)))
  await assertSucceeds(getDoc(doc(recipient, ref)))
  await assertFails(getDoc(doc(recipient, path)))
  await assertFails(getDocs(collection(recipient, 'confirmations/alice/bills')))
  await assertFails(updateDoc(doc(recipient, ref), { state: 'received' }))
  await assertFails(updateDoc(doc(recipient, ref), { state: 'sent', amount: 200 }))
  await assertSucceeds(updateDoc(doc(recipient, ref), { state: 'sent' }))
  await assertSucceeds(updateDoc(doc(owner, ref), { state: 'disputed' }))
  await assertSucceeds(deleteDoc(doc(owner, ref)))
  await assertFails(getDoc(doc(recipient, ref)))
})
