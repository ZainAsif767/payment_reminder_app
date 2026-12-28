import type { Payment } from './payments.ts'
import { offset } from './schedule.ts'
export function prices(items: Payment[]) {
  const groups = new Map<string, Payment[]>()
  for (const p of items) {
    if (!p.series || !p.cadence || p.person) continue
    const key = [p.series, p.currency, p.cadence].join(':')
    const list = groups.get(key) ?? []
    list.push(p)
    groups.set(key, list)
  }
  return Array.from(groups.values()).flatMap((rows) => {
    rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    const next = rows.find((p) => !p.paid)
    if (!next || next.amount == null) return []
    const history = rows
      .filter((p) => p.paid && p.dueDate < next.dueDate && p.amount != null)
      .slice(-12)
      .map((p) => p.amount!)
    if (!history.length) return []
    const change = next.amount - history[history.length - 1]
    const low = Math.min(...history),
      high = Math.max(...history)
    if (!change && low === high) return []
    return [
      {
        next,
        change,
        annual: change * { weekly: 52, monthly: 12, yearly: 1 }[next.cadence!],
        low,
        high,
        deadline: offset(next.dueDate, -(next.lead ?? 0)),
      },
    ]
  })
}
