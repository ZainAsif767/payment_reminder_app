import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { sendReminders } from '../functions/reminders.js'

const require = createRequire(new URL('../functions/package.json', import.meta.url))
const { initializeApp, deleteApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')

test('import requires verified mapping, never overwrites and produces one generic reminder', async (t) => {
  for (const host of [process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_AUTH_EMULATOR_HOST]) {
    assert.match(host, /^127\.0\.0\.1:\d+$/)
  }
  const projectId = 'demo-duewise'
  const app = initializeApp({ projectId })
  const db = getFirestore(app)
  const dir = mkdtempSync(join(tmpdir(), 'duewise-'))
  t.after(async () => {
    rmSync(dir, { recursive: true })
    await deleteApp(app)
  })
  const file = join(dir, 'map.json')
  const run = (...flags) =>
    execFileSync(process.execPath, ['functions/migrate.js', projectId, file, ...flags], {
      encoding: 'utf8',
      stdio: 'pipe',
    })
  const { uid } = await getAuth(app).createUser({})
  const profile = await db.collection('users').add({ uid, fcmToken: 'do-not-copy' })
  const payment = await db.collection('payment').add({
    title: 'Test',
    description: '',
    paymentStatus: false,
    user: '/users/' + profile.id,
    dueDate: new Date('2025-02-10'),
    isDeleted: false,
  })
  const mapping = { uid, profileId: profile.id, paymentId: payment.id }
  const target = db.doc(`accounts/${uid}/payments/${payment.id}`)
  writeFileSync(file, JSON.stringify([{ ...mapping, profileId: 'unknown' }]))
  assert.throws(() => run('--apply'), /Ownership mismatch/)
  writeFileSync(file, JSON.stringify([mapping]))
  assert.match(run(), /1 ready/)
  assert.equal((await target.get()).exists, false)
  assert.match(run('--apply'), /1 imported/)
  assert.equal((await target.get()).get('paid'), false)
  assert.equal((await db.doc('reminders/' + uid).get()).exists, false)

  const sent = []
  const messaging = { send: async (message) => sent.push(message) }
  await db.doc('reminders/' + uid).set({ token: uid, zone: 'Asia/Karachi' })
  await sendReminders(db, messaging, new Date('2025-02-09T20:00:00Z'))
  assert.equal(sent.filter((message) => message.token === uid).length, 1)
  await target.update({ paid: true })
  assert.match(run('--apply'), /1 existing, 0 imported/)
  assert.equal((await target.get()).get('paid'), true)
  await sendReminders(db, messaging)
  assert.equal(sent.filter((message) => message.token === uid).length, 1)
})
