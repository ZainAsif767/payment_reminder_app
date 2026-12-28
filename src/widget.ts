import { registerPlugin } from '@capacitor/core'
import { App } from '@capacitor/app'
import { useEffect } from 'react'
import { native } from './localAlerts'
import { offset } from './schedule'
import type { Payment } from './payments'

const widget = registerPlugin<{ update(data: { count: number; action: string }): Promise<void> }>(
  'DuewiseWidget',
)
function update(count: number, action: string) {
  if (native) void widget.update({ count, action }).catch(() => undefined)
}
export function clearWidget() {
  update(-1, 'Open Duewise')
}

export function useWidget(items: Payment[] | null, today: string, open: (p: Payment) => void) {
  useEffect(() => {
    if (!native || !items) return
    const upcoming = items
      .filter((p) => !p.paid)
      .map((p) => ({ p, date: offset(p.dueDate, -(p.lead ?? 0)) }))
      .filter((r) => r.date <= offset(today, 6))
      .sort((a, b) => a.date.localeCompare(b.date))
    const first = upcoming[0]?.p
    update(
      upcoming.length,
      !first
        ? 'All caught up'
        : first.person
          ? 'Check a receipt'
          : first.lead != null
            ? 'Review a renewal'
            : 'Review a bill',
    )
    const review = (url?: string) => {
      if (url === 'duewise://review' && first) open(first)
    }
    const listener = App.addListener('appUrlOpen', (event) => review(event.url))
    if (!checkedLaunch) {
      checkedLaunch = true
      void App.getLaunchUrl().then((event) => review(event?.url))
    }
    return () => {
      void listener.then((h) => h.remove())
    }
  }, [items, today, open])
}
let checkedLaunch = false
