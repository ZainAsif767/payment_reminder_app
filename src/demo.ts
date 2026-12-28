import type { Payment } from './payments.ts'
import { offset } from './schedule.ts'

// The sample plan opens with 56,000 PKR in cash and an 8,000 reserve.
// Move the rent share a week later to expose the 3,000 shortfall.
export function examples(today: string): Payment[] {
  function bill(
    id: string,
    title: string,
    amount: number,
    days: number,
    extra: Partial<Payment> = {},
  ): Payment {
    return {
      id,
      title,
      description: '',
      amount: amount * 100,
      currency: 'PKR',
      dueDate: offset(today, days),
      paid: false,
      ...extra,
    }
  }
  return [
    bill('rent', 'Apartment rent', 45000, 4, { linked: 'share' }),
    bill('share', 'Rent share', 15000, 2, { person: 'Sara', linked: 'rent', received: 0 }),
    bill('internet', 'Home internet', 6000, 6),
    bill('design', 'Design invoice', 30000, 8, { person: 'Alex', received: 0 }),
    bill('renew', 'Studio membership', 5000, 10, { lead: 7, series: 'studio', cadence: 'monthly' }),
    bill('last', 'Studio membership', 4500, -20, { paid: true, series: 'studio', cadence: 'monthly' }),
    bill('phone', 'Phone bill', 2000, -3, { paid: true }),
  ]
}
