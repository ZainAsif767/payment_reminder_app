import test from 'node:test'
import assert from 'node:assert/strict'
import { project } from '../src/forecast.ts'
const today = '2027-01-02'
const plan = {
  cash: 56000,
  reserve: 8000,
  currency: 'PKR',
  payday: '2027-01-15',
  asOf: today,
  settled: '[]',
}
const rent = { title: 'Rent', dueDate: '2027-01-06', amount: 45000, currency: 'PKR' }
test('ignore unconfirmed receipts, payday itself and other currencies', () => {
  const result = project(
    [rent, { ...rent, person: 'Sam' }, { ...rent, dueDate: plan.payday }, { ...rent, currency: 'USD' }],
    plan,
    today,
  )
  assert.equal(result.margin, 3000)
  assert.equal(result.other, 1)
  assert.equal(project([{ ...rent, amount: null }], plan, today).margin, null)
  assert.equal(project([{ ...rent, paid: true }], plan, today).margin, null)
  assert.equal(project([rent], plan, '2027-01-03').stale, true)
})
