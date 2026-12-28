import type { Payment } from './payments.ts'
import { offset } from './schedule.ts'
export type Preference = { time: string; weekly: boolean }
export function alertDates(items: Payment[], today: string, now: Date, pref: Preference) {
  const days = new Set<string>()
  const [hour, minute] = pref.time.split(':').map(Number)
  const local = (day: string) => {
    const [y, m, d] = day.split('-').map(Number)
    return new Date(y, m - 1, d, hour, minute)
  }
  for (const item of items) {
    if (item.paid) continue
    for (const target of [item.dueDate, offset(item.dueDate, -(item.lead ?? 0))]) {
      let day = target < today ? today : target
      if (pref.weekly) day = offset(day, -((local(day).getDay() + 6) % 7))
      if (day < today) day = today
      if (local(day) <= now) day = offset(day, 1)
      days.add(day)
    }
  }
  return [...days].sort().slice(0, 60).map(local)
}
