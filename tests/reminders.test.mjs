import { test } from 'node:test'
import assert from 'node:assert/strict'
import { todayIn, sendReminders } from '../functions/reminders.js'

const now = new Date('2026-12-31T21:00Z')
test('uses the local calendar day across the year boundary', () => {
  assert.equal(todayIn('Asia/Karachi', now).toISOString(), '2027-01-01T00:00:00.000Z')
  assert.equal(todayIn('America/New_York', now).toISOString(), '2026-12-31T00:00:00.000Z')
})

test('sends one generic message for an account with due payments, skipping empty accounts', async () => {
  const sent = []
  const docs = ['due', 'empty'].map((id) => ({ id, data: () => ({ token: id, zone: 'UTC' }) }))
  const db = {
    collection(name) {
      if (name === 'reminders') return this
      assert.equal(name, 'accounts')
      return {
        doc(id) {
          return {
            collection(key) {
              assert.equal(key, 'payments')
              return this
            },
            where(key, op, value) {
              if (key === 'paid') assert.deepEqual([op, value], ['==', false])
              else assert.deepEqual([key, op, value], ['dueDate', '<=', new Date('2026-12-31')])
              return this
            },
            limit(n) {
              assert.equal(n, 1)
              return this
            },
            async get() {
              return { empty: id === 'empty' }
            },
          }
        },
      }
    },
    orderBy() {
      return this
    },
    limit() {
      return this
    },
    async get() {
      return { docs, size: docs.length }
    },
  }
  await sendReminders(db, { send: (msg) => sent.push(msg) }, now)
  assert.deepEqual(sent, [
    { token: 'due', data: { type: 'payment-due' }, webpush: { headers: { TTL: '3600' } } },
  ])
})
