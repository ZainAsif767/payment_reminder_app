import { readBill } from '../src/bill.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
test('OCR suggestions preserve evidence and never guess ambiguous dates', () => {
  const draft = readBill('Power Co\nReference: AB-1203\nAmount due PKR 2,082.50\nDue date 04/05/2027')
  assert.equal(draft.amount, '2082.50')
  assert.equal(draft.currency, 'PKR')
  assert.equal(draft.reference, 'AB-1203')
  assert.equal(draft.dueDate, '')
  assert.match(draft.dateLine, /04\/05/)
  assert.equal(readBill('Due 2027-02-29').dueDate, '')
  assert.equal(readBill('Due 28/02/2027').dueDate, '2027-02-28')
})
