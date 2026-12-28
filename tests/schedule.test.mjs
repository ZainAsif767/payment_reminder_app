import test from 'node:test'
import assert from 'node:assert/strict'
import { dates } from '../src/schedule.ts'
test('short months never shift the anchor', () => {
  assert.deepEqual(dates('2028-01-31', { cadence: 'monthly', count: 3 }), [
    '2028-01-31',
    '2028-02-29',
    '2028-03-31',
  ])
  assert.equal(dates('2028-02-29', { cadence: 'yearly', count: 5 })[4], '2032-02-29')
  assert.equal(dates('2026-12-31', { cadence: 'weekly', count: 2 })[1], '2027-01-07')
  assert.throws(() => dates('9999-12-31', { cadence: 'monthly', count: 2 }))
  assert.throws(() => dates('2026-01-01', { cadence: 'weekly', count: 53 }))
})
import { safeLink, offset } from '../src/schedule.ts'
test('renewal links and local calendar deadlines', () => {
  assert.equal(safeLink('javascript:alert(1)'), '')
  assert.equal(safeLink('https://user@site.test'), '')
  assert.equal(safeLink('https://site.test'), 'https://site.test/')
  assert.equal(offset('2028-03-01', -1), '2028-02-29')
})
