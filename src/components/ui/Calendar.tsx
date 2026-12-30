import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { dayKey, labelDate, type Payment } from '../../payments'

export default function Calendar({
  items,
  date,
  choose,
  today,
  minimum,
}: {
  items: Payment[]
  date: string
  choose: (day: string) => void
  today: string
  minimum?: string
}) {
  const first = minimum ?? '1900-01-01'
  const shortcut = today < first ? first : today
  const [month, setMonth] = useState(
    () => new Date((minimum && date ? date : shortcut) + 'T12:00:00'),
  )
  const [jump, setJump] = useState<string | null>(null)
  const year = month.getFullYear()
  const index = month.getMonth()
  const offset = new Date(year, index, 1).getDay()
  const days = new Date(year, index + 1, 0).getDate()
  const marked = new Set(items.filter((item) => !item.paid).map((item) => item.dueDate))
  function move(by: number) {
    setMonth(new Date(year, index + by, 1))
    if (!minimum) choose('')
  }
  return (
    <aside className="calendar" aria-label={minimum ? 'Choose date' : 'Payment calendar'}>
      {!minimum && <img src="/hills.webp" alt="" />}
      <div className="calendar-body">
        <header>
          <h2 aria-live="polite">
            {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <button
            type="button"
            className="icon"
            disabled={dayKey(month).slice(0, 7) <= first.slice(0, 7)}
            aria-label="Previous month"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            className="icon"
            disabled={year === 9999 && index === 11}
            aria-label="Next month"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </header>
        <div className="days">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
            <span key={day}>{day}</span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <i key={i} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const key = dayKey(new Date(year, index, i + 1))
            return (
              <button
                key={key}
                type="button"
                disabled={key < first}
                data-initial-focus={minimum && date === key ? true : undefined}
                aria-label={labelDate(key) + (marked.has(key) ? ', unpaid' : '')}
                aria-current={today === key ? 'date' : undefined}
                aria-pressed={date === key}
                className={marked.has(key) ? 'marked' : ''}
                onClick={() => choose(!minimum && key === date ? '' : key)}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        <footer>
          {minimum ? (
            <label className="jump-year">
              Year
              <input
                inputMode="numeric"
                value={jump ?? String(year)}
                maxLength={4}
                onFocus={(event) => event.target.select()}
                onChange={({ target }) => {
                  const text = target.value.replace(/[^0-9]/g, '')
                  setJump(text)
                  if (text.length === 4 && Number(text) >= Number(first.slice(0, 4))) {
                    const next = new Date(Number(text), index, 1)
                    setMonth(dayKey(next) < first ? new Date(first + 'T12:00:00') : next)
                  }
                }}
                onBlur={() => setJump(null)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    event.currentTarget.blur()
                  }
                }}
              />
            </label>
          ) : (
            <span>Unpaid</span>
          )}
          <button
            type="button"
            onClick={() => {
              setMonth(new Date())
              choose(shortcut)
            }}
          >
            {shortcut === today ? 'Today' : labelDate(shortcut)}
          </button>
        </footer>
      </div>
    </aside>
  )
}
