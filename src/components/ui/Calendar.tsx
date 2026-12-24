import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { dayKey, labelDate, type Payment } from '../../payments'

export default function Calendar({
  items,
  date,
  choose,
  today,
}: {
  items: Payment[]
  date: string
  choose: (day: string) => void
  today: string
}) {
  const [month, setMonth] = useState(() => new Date())
  const year = month.getFullYear()
  const index = month.getMonth()
  const offset = new Date(year, index, 1).getDay()
  const days = new Date(year, index + 1, 0).getDate()
  const marked = new Set(items.filter((item) => !item.paid).map((item) => item.dueDate))
  function move(by: number) {
    setMonth(new Date(year, index + by, 1))
    choose('')
  }
  return (
    <aside className="calendar" aria-label="Payment calendar">
      <img src="/hills.webp" alt="" />
      <div className="calendar-body">
        <header>
          <h2 aria-live="polite">
            {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <button className="icon" aria-label="Previous month" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button className="icon" aria-label="Next month" onClick={() => move(1)}>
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
                aria-label={labelDate(key) + (marked.has(key) ? ', unpaid' : '')}
                aria-current={today === key ? 'date' : undefined}
                aria-pressed={date === key}
                className={marked.has(key) ? 'marked' : ''}
                onClick={() => choose(key === date ? '' : key)}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        <footer>
          <span>Unpaid</span>
          <button
            onClick={() => {
              setMonth(new Date())
              choose(today)
            }}
          >
            Today
          </button>
        </footer>
      </div>
    </aside>
  )
}
