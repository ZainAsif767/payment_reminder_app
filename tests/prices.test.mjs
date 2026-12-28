import assert from 'node:assert/strict'
import test from 'node:test'
import { prices } from '../src/prices.ts'
test('compare against paid history only within one currency and cadence', () => {
  const next = {
    currency: 'PKR',
    series: 'gym',
    cadence: 'monthly',
    amount: 250000,
    lead: 2,
    dueDate: '2027-02-01',
  }
  const last = { ...next, amount: 200000, paid: true, dueDate: '2027-01-01' }
  const [result] = prices([next, last, { ...last, currency: 'USD', amount: 50 }])
  assert.equal(result.annual, 600000)
  assert.equal(result.deadline, '2027-01-30')
  assert.deepEqual(prices([next]), [])
  assert.equal(prices([last, next, { ...last, dueDate: '2026-12-01', amount: 170000 }])[0].low, 170000)
})
