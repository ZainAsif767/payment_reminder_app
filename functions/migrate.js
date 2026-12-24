// Admin-only, explicitly mapped import. Excluded from deployed functions.
import { readFile } from 'node:fs/promises'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

const [projectId, file, flag] = process.argv.slice(2)
if (!projectId || !file || (flag && flag !== '--apply')) {
  throw new Error('Usage: node functions/migrate.js PROJECT_ID MANIFEST.json [--apply]')
}
const records = JSON.parse(await readFile(file, 'utf8'))
if (!Array.isArray(records) || !records.length)
  throw new Error('Expected a nonempty array of verified mappings')
const app = initializeApp({ projectId })
const db = getFirestore(app)
const batch = db.batch()
const seen = new Set()
let count = 0
let existing = 0

for (const [index, { uid, profileId, paymentId }] of records.entries()) {
  const row = index + 1
  if (
    ![uid, profileId, paymentId].every(
      (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id),
    ) ||
    seen.has(paymentId)
  )
    throw new Error(`Invalid or duplicate mapping at row ${row}`)
  seen.add(paymentId)
  const target = db.collection('accounts').doc(uid).collection('payments').doc(paymentId)
  const [identity, profile, payment, destination] = await Promise.all([
    getAuth(app).getUser(uid),
    db.collection('users').doc(profileId).get(),
    db.collection('payment').doc(paymentId).get(),
    target.get(),
  ])
  const data = payment.data()
  if (identity.disabled || profile.data()?.uid !== uid || data?.user !== '/users/' + profileId) {
    throw new Error(`Ownership mismatch at row ${row}`)
  }
  if (destination.exists) {
    existing++
    continue
  }
  if (
    data.isDeleted !== false ||
    typeof data.paymentStatus !== 'boolean' ||
    typeof data.title !== 'string' ||
    !data.title.trim() ||
    data.title.length > 120 ||
    /[\r\n]/.test(data.title) ||
    typeof data.description !== 'string' ||
    data.description.length > 1000 ||
    !(data.dueDate instanceof Timestamp) ||
    data.dueDate.nanoseconds !== 0 ||
    data.dueDate.seconds % 86400 !== 0 ||
    data.dueDate.toDate().getUTCFullYear() < 1900
  ) {
    throw new Error(`Deleted or malformed payment at row ${row}. Review the source record.`)
  }
  // Atomic, create-only batch. Never copy legacy FCM tokens or arbitrary fields.
  batch.create(target, {
    title: data.title.trim(),
    description: data.description,
    paid: data.paymentStatus,
    dueDate: data.dueDate,
    amount: null,
    currency: 'USD',
  })
  if (++count > 400) throw new Error('Split the manifest into batches of at most 400 new payments.')
}
if (flag === '--apply' && count) await batch.commit()
console.log(
  `${projectId}: ${existing} existing, ${count} ${flag === '--apply' ? 'imported' : 'ready (dry run)'}`,
)
