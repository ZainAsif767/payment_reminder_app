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
import { split } from '../src/money.ts'
test('a private split retains the full outlay and isolates notes', () => {
  const bill = { id: 'r', amount: 300, description: 'private' }
  const [out, owed] = split(bill, { person: 'Sam', amount: 120 })
  assert.equal(out.amount, 300)
  assert.equal(owed.linked, out.id)
  assert.equal(out.linked, owed.id)
  assert.notEqual(owed.description, bill.description)
  assert.throws(() => split(bill, { person: 'Sam', amount: 300 }))
})
