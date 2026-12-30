import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { dayKey, labelDate, type Payment } from '../../payments'
import { PencilRing } from './almanac/PencilRing'
import { paintingForMonth } from './almanac/paintings'
import './almanac/almanac.css'
import './calendar.css'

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
  const now = new Date(today + 'T12:00:00')
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const year = month.getFullYear()
  const index = month.getMonth()
  const turn = (year - now.getFullYear()) * 12 + index - now.getMonth()
  const painting = paintingForMonth(turn)
  const offset = month.getDay()
  const days = new Date(year, index + 1, 0).getDate()
  const marked = new Set(items.filter((item) => !item.paid).map((item) => item.dueDate))
  function move(by: number) {
    setMonth(new Date(year, index + by, 1))
    choose('')
  }
  return (
    <aside className="calendar" aria-label="Payment calendar">
      <div className="alm-binding" aria-hidden="true">
        {Array.from({ length: 17 }, (_, i) => <i key={i} />)}
      </div>
      <img key={turn} src={painting.src} style={{ objectPosition: painting.position }} alt="" draggable="false" />
      <div className="calendar-body">
        <header>
          <button className="icon" aria-label="Previous month" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <h2 aria-live="polite">
            {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <button className="icon" aria-label="Next month" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </header>
        <div className="days">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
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
                {today === key && <PencilRing className="calendar-ring" />}
              </button>
            )
          })}
        </div>
        <footer>
          <span>Unpaid</span>
          {date && (
            <a href="#payment-list">
              View list <ArrowDown aria-hidden="true" />
            </a>
          )}
          <button
            aria-label="Today’s payments"
            onClick={() => {
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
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
