import assert from 'node:assert/strict'
import test from 'node:test'
import { alertDates } from '../src/alerts.ts'
test('one quiet alert per local date, excluding settled payments', () => {
  const today = '2027-01-04'
  const p = { dueDate: '2027-01-08', lead: 2 }
  const days = (weekly) =>
    alertDates([p, p, { paid: true, dueDate: today }], today, new Date(2027, 0, 4, 8), {
      time: '09:00',
      weekly,
    }).map((d) => [d.getDate(), d.getHours()])
  assert.deepEqual(days(false), [
    [6, 9],
    [8, 9],
  ])
  assert.deepEqual(days(true), [[4, 9]])
  assert.deepEqual(
    alertDates([{ ...p, paid: true }], today, new Date(), { time: '09:00', weekly: false }),
    [],
  )
})
