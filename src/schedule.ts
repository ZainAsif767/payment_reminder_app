export function safeLink(value?: string) {
  try {
    const url = new URL(value || '')
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
  } catch {
    return ''
  }
}

export type Cadence = 'weekly' | 'monthly' | 'yearly'
export type Repeat = { cadence: Cadence; count: number }

export function offset(date: string, days: number) {
  const d = new Date(date)
  d.setUTCDate(d.getUTCDate() + days)
  if (d.getUTCFullYear() > 9999) throw new RangeError('Last payment falls after 9999.')
  return d.toISOString().slice(0, 10)
}

// Always use the original anchor, including after a short month or a leap day.
export function dates(first: string, { cadence, count }: Repeat) {
  if (!Number.isInteger(count) || count < 2 || count > 52)
    throw new RangeError('Choose 2 to 52 payments.')
  const [year, month, day] = first.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => {
    if (cadence === 'weekly') return offset(first, i * 7)
    const m = month - 1 + i * (cadence === 'yearly' ? 12 : 1)
    const last = new Date(Date.UTC(year, m + 1, 0)).getUTCDate()
    const d = new Date(Date.UTC(year, m, Math.min(day, last)))
    if (d.getUTCFullYear() > 9999) throw new RangeError('Last payment falls after 9999.')
    return d.toISOString().slice(0, 10)
  })
}
