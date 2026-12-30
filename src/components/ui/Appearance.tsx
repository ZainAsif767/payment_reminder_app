import { Monitor, Moon, Sun } from 'lucide-react'
import { appearance, useAppearance } from '../../appearance'

const choices = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
] as const

export default function Appearance({ compact = false }: { compact?: boolean }) {
  const choice = useAppearance()
  return (
    <fieldset className={compact ? 'appearance compact' : 'appearance'} aria-label="Appearance">
      {!compact && (
        <legend>
          Appearance <small>On this device</small>
        </legend>
      )}
      <div>
        {choices.map(({ value, label, Icon }) => (
          <label key={value} title={compact ? label : undefined}>
            <input
              type="radio"
              aria-label={label}
              name="appearance"
              value={value}
              checked={choice === value}
              onChange={() => appearance.set(value)}
            />
            <Icon aria-hidden="true" /> {!compact && label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
