import { Monitor, Moon, Sun } from 'lucide-react'
import { appearance, useAppearance } from '../../appearance'

const choices = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
] as const

export default function Appearance({ compact = false }: { compact?: boolean }) {
  const choice = useAppearance()
  if (compact) {
    const { Icon, label } = choices.find((option) => option.value === choice) ?? choices[0]
    return (
      <label className="appearance-select">
        <Icon aria-hidden="true" /> {label}
        <select
          aria-label="Appearance"
          value={choice}
          onChange={(event) => appearance.set(choices[event.target.selectedIndex].value)}
        >
          {choices.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <fieldset className="appearance">
      <legend>
        Appearance <small>On this device</small>
      </legend>
      <div>
        {choices.map(({ value, label, Icon }) => (
          <label key={value}>
            <input
              type="radio"
              name="appearance"
              value={value}
              checked={choice === value}
              onChange={() => appearance.set(value)}
            />
            <Icon aria-hidden="true" /> {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
