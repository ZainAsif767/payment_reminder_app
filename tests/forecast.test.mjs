import { examples } from '../src/demo.ts'
import { settlements } from '../src/forecast.ts'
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
test('late income cannot conceal an earlier shortfall or count twice', () => {
  const invoice = { ...rent, id: 'a', person: 'Sam', amount: 30000, received: 10000 }
  const snapshot = { ...plan, settled: '[["a",10000]]' }
  const items = [rent, invoice, { ...rent, lead: 2, id: 'gym', amount: 6000 }]
  const result = project(items, snapshot, today, { expected: { a: rent.dueDate } })
  assert.equal(result.margin, -3000)
  assert.equal(result.balance, 25000)
  assert.equal(project(items, snapshot, today, { skip: ['gym'], purchase: 1500 }).margin, 1500)
  assert.equal(project(items, snapshot, today).balance, 5000)
})
test('the interactive rent example exposes a shortfall despite a positive ending balance', () => {
  const items = examples(today)
  const snapshot = { ...plan, cash: 5600000, reserve: 800000, settled: settlements(items, 'PKR') }
  const result = project(items, snapshot, today, {
    expected: { share: '2027-01-11', design: '2027-01-10' },
  })
  assert.equal(result.low, 500000)
  assert.equal(result.balance, 4500000)
  assert.equal(result.gap.title, 'Home internet')
  assert.equal(result.margin, -300000)
})
