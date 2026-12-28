import type { Payment } from './payments.ts'
export function minor(input: string) {
  const [major, cents = ''] = input.split('.')
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(input))
    throw new RangeError('Use an amount with up to two decimals.')
  return Number(major) * 100 + Number(cents.padEnd(2, '0'))
}
export function money(amount: number, currency: string) {
  return (amount / 100).toLocaleString('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: amount % 100 ? 2 : 0,
  })
}
export function remaining(item: Payment) {
  return (item.amount ?? 0) - (item.received ?? 0)
}
export function receive(item: Payment, cents: number) {
  if (!item.person || !Number.isSafeInteger(cents) || cents < 1 || cents > remaining(item))
    throw new RangeError('Check the amount received.')
  return { ...item, received: (item.received ?? 0) + cents, paid: cents === remaining(item) }
}
export type Share = { person: string; amount: number; dueDate: string }
export function split(bill: Payment, share: Share): Payment[] {
  if (!bill.amount || share.amount <= 0 || share.amount >= bill.amount || !share.person.trim())
    throw new RangeError('Enter a name and a share smaller than the full bill.')
  const id = bill.id + '-share'
  return [
    { ...bill, linked: id },
    {
      id,
      linked: bill.id,
      ...share,
      received: 0,
      title: bill.title,
      currency: bill.currency,
      description: 'Shared bill',
      paid: false,
    },
  ]
}

export function followUp(p: Payment) {
  return (
    'Hi ' +
    p.person +
    ', just checking in on ' +
    p.title +
    '. There’s ' +
    money(remaining(p), p.currency) +
    ' outstanding. Could you let me know when to expect it? Thanks!'
  )
}
