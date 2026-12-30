import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PencilRing } from './PencilRing'
import { paintingForMonth } from './paintings'
import pencil from './pencil.svg'
import './almanac.css'

const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })

function Sheet({ today, offset, previous }: { today: Date; offset: number; previous?: boolean }) {
  const year = today.getFullYear()
  const month = today.getMonth() + offset
  const first = new Date(year, month, 1)
  const days = new Date(year, month + 1, 0).getDate()
  const painting = paintingForMonth(offset)
  const ring = offset ? 10 + first.getMonth() : today.getDate()
  const checks = [4, 13, 22].map((day) => day + first.getDay() % 4)
  const rows = Math.ceil((first.getDay() + days) / 7)

  return (
    <div className="alm-sheet" aria-hidden={previous}>
      <img src={painting.src} style={{ objectPosition: painting.position }} alt="" draggable="false" />
      <div className="alm-month">{monthName.format(first)}</div>
      <div className="alm-week">{week.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="alm-dates" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
        {Array.from({ length: rows * 7 }, (_, index) => {
          const day = index - first.getDay() + 1
          return (
            <div key={index} aria-current={!offset && day === ring ? 'date' : undefined}>
              {day > 0 && day <= days && day}
              {day === ring && <PencilRing className="alm-ring" />}
              {checks.includes(day) && Math.abs(day - ring) > 1 && (
                <svg className="alm-tick" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#ce4119" d="M1 11Q1 8 4 10L8 15Q14 7 23 2Q15 10 9 20Q8 22 6 19Z" />
                </svg>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Almanac() {
  const [today] = useState(() => new Date())
  const [{ current, previous }, setMonth] = useState<{ current: number; previous?: number }>({ current: 0 })
  function move(step: number) {
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setMonth(({ current }) => ({ current: current + step, previous: instant ? undefined : current }))
  }

  return (
    <aside className="alm-desk" aria-label="Illustrated calendar">
      <div className="alm-scene">
        <div
          className="alm-book"
          onAnimationEnd={(event) => {
            if (event.animationName === 'alm-lift') setMonth({ current })
          }}
        >
          <div className="alm-binding" aria-hidden="true">
            {Array.from({ length: 17 }, (_, i) => <i key={i} />)}
          </div>
          <Sheet key={current} today={today} offset={current} />
          {previous !== undefined && (
            <div
              className={current > previous ? 'alm-forward' : 'alm-back'}
              key={`flip-${current}`}
            >
              <Sheet today={today} offset={previous} previous />
            </div>
          )}
          <div className="alm-controls">
            <button type="button" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft /></button>
            <span aria-live="polite">{monthName.format(new Date(today.getFullYear(), today.getMonth() + current, 1))}</span>
            <button type="button" aria-label="Next month" onClick={() => move(1)}><ChevronRight /></button>
          </div>
        </div>
        <img className="alm-pencil" src={pencil} alt="" draggable="false" />
      </div>
    </aside>
  )
}
