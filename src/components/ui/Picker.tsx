import { useId, useState, type ReactNode } from 'react'
import { CalendarDays, Check, ChevronDown } from 'lucide-react'
import { currencies, dayKey, labelDate } from '../../payments'
import Calendar from './Calendar'
import Dialog from './Dialog'
import './picker.css'

type Option = { value: string; label: string }

function Picker({
  label,
  display,
  name,
  value,
  disabled,
  children,
  date,
}: {
  label: string
  display: string
  name?: string
  value: string
  disabled?: boolean
  date?: boolean
  children: (dismiss: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const dismiss = () => setOpen(false)
  return (
    <div className={date ? 'picker date-picker' : 'picker'}>
      <label htmlFor={id}>{label}</label>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={id}
        type="button"
        disabled={disabled}
        className="field picker-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label + ', ' + display}
        onClick={() => setOpen(true)}
      >
        {display}
        {date ? <CalendarDays aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
      </button>
      {open && (
        <Dialog title={label} close={dismiss} className="picker-sheet">
          {children(dismiss)}
        </Dialog>
      )}
    </div>
  )
}

export function Choice({
  label,
  value,
  options,
  onChange,
  disabled,
  name,
}: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  disabled?: boolean
  name?: string
}) {
  const current = options.find((option) => option.value === value) ?? options[0]
  return (
    <Picker
      label={label}
      value={current.value}
      name={name}
      display={current.label}
      disabled={disabled}
    >
      {(dismiss) => (
        <div
          className="picker-options"
          onKeyDown={(event) => {
            const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
            const i = buttons.indexOf(event.target as HTMLButtonElement)
            const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }
            if (Object.prototype.hasOwnProperty.call(next, event.key)) {
              event.preventDefault()
              buttons[
                (next[event.key as keyof typeof next] + buttons.length) % buttons.length
              ].focus()
            }
          }}
        >
          {options.map((option) => (
            <button
              type="button"
              key={option.value}
              data-initial-focus={current === option || undefined}
              aria-pressed={current === option}
              onClick={() => {
                onChange(option.value)
                dismiss()
              }}
            >
              {option.label}
              {current === option && <Check aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </Picker>
  )
}

const currencyOptions = currencies.map((value) => ({ value, label: value }))

export function CurrencyField({ initial, locked }: { initial?: string; locked?: boolean }) {
  const [value, setValue] = useState(initial ?? currencies[0])
  return (
    <Choice
      label="Currency"
      name="currency"
      value={value}
      options={currencyOptions}
      disabled={locked}
      onChange={setValue}
    />
  )
}

export function DateField({
  label,
  name,
  initial,
  min = '1900-01-01',
}: {
  label: string
  name: string
  initial: string
  min?: string
}) {
  const [date, setDate] = useState(initial >= min && initial <= '9999-12-31' ? initial : '')
  return (
    <Picker
      label={label}
      name={name}
      value={date}
      display={date ? labelDate(date) : 'Choose date'}
      date
    >
      {(dismiss) => (
        <Calendar
          items={[]}
          date={date}
          today={dayKey()}
          minimum={min}
          choose={(next) => {
            setDate(next)
            dismiss()
          }}
        />
      )}
    </Picker>
  )
}
