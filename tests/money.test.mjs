import test from 'node:test'
import assert from 'node:assert/strict'
import { minor, receive, remaining, followUp } from '../src/money.ts'
test('partial receipts leave the original amount intact and cannot overpay', () => {
  const p = { amount: minor('103.01'), person: 'Ali', title: 'Rent', currency: 'USD' }
  const next = receive(p, minor('100.1'))
  assert.equal(remaining(next), 291)
  assert.match(followUp(next), /2.91/)
  assert.throws(() => receive(next, 292))
  assert.equal(receive(next, 291).paid, true)
  assert.throws(() => minor('1.001'))
})
