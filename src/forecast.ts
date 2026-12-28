import type { Payment } from './payments.ts'
export type Plan = {
  cash: number
  reserve: number
  currency: string
  payday: string
  asOf: string
  settled: string
}

// Invalidate a manual cash snapshot whenever a settlement changes.
export function settlements(items: Payment[], currency: string) {
  return JSON.stringify(
    items
      .filter((p) => p.currency === currency && (p.paid || p.received))
      .map((p) => [p.id, p.person ? p.received : p.amount])
      .sort(([a], [b]) => String(a).localeCompare(String(b))),
  )
}
export type Trial = { purchase?: number; expected?: Record<string, string>; skip?: string[] }
export function project(items: Payment[], plan: Plan, today: string, trial: Trial = {}) {
  const open = items.filter((p) => !p.paid && p.dueDate < plan.payday)
  const bills = open.filter(
    (p) => p.currency === plan.currency && !p.person && !(p.lead != null && trial.skip?.includes(p.id)),
  )
  const missing = bills.filter((p) => p.amount == null)
  const entries = bills
    .filter((p) => p.amount != null)
    .map((p) => ({
      id: p.id,
      title: p.title,
      day: p.dueDate < today ? today : p.dueDate,
      delta: -p.amount!,
    }))
  if (trial.purchase)
    entries.push({ id: 'trial-spend', title: 'What-if purchase', day: today, delta: -trial.purchase })
  for (const p of open) {
    const day = trial.expected?.[p.id]
    if (p.person && p.currency === plan.currency && day && day >= today && day < plan.payday)
      entries.push({
        id: p.id,
        title: p.person + ' · hypothetical',
        day,
        delta: p.amount! - p.received!,
      })
  }
  entries.sort((a, b) => a.day.localeCompare(b.day) || a.delta - b.delta)
  let balance = plan.cash,
    low = balance
  const ledger = entries.map((row) => {
    balance += row.delta
    low = Math.min(balance, low)
    return { ...row, balance }
  })
  const stale =
    plan.asOf !== today || plan.payday <= today || plan.settled !== settlements(items, plan.currency)
  const margin = missing.length || stale || !Number.isSafeInteger(low) ? null : low - plan.reserve
  return {
    ledger,
    margin,
    low,
    balance,
    stale,
    missing,
    gap: ledger.find((r) => r.balance < plan.reserve),
    other: open.filter((p) => p.currency !== plan.currency && !p.person).length,
  }
}
