import { useState } from 'react'
import type { Payment } from '../../payments'
import { clearAlerts, enableAlerts, preference } from '../../localAlerts'
import Dialog from './Dialog'
export default function PhoneReminders({
  uid,
  items,
  close,
}: {
  uid: string
  items: Payment[]
  close: () => void
}) {
  const current = preference(uid)
  const [hour, minute] = (current?.time ?? '09:00').split(':')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function change(data?: FormData) {
    setBusy(true)
    try {
      if (data) {
        const part = (key: string) => String(data.get(key)).padStart(2, '0')
        await enableAlerts(uid, items, {
          time: part('hour') + ':' + part('minute'),
          weekly: data.has('weekly'),
        })
      } else await clearAlerts()
      close()
    } catch {
      setError('Check notification access in your device settings and try again.')
      setBusy(false)
    }
  }
  return (
    <Dialog title="Private reminders" close={close} busy={busy}>
      <p>
        Get a quiet reminder on this device for bills, repayments and renewal decisions. Names and
        amounts stay hidden.
      </p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (!e.currentTarget.checkValidity()) {
            setError('Enter an hour from 00 to 23 and minutes from 00 to 59.')
            return
          }
          void change(new FormData(e.currentTarget))
        }}
      >
        <div role="group" aria-label="Reminder time">
          <label htmlFor="reminder-hour">Remind me around</label>
          <div className="field time-field">
            <input
              id="reminder-hour"
              aria-label="Hours"
              name="hour"
              defaultValue={hour}
              inputMode="numeric"
              required
              maxLength={2}
              pattern="[01]?[0-9]|2[0-3]"
              onFocus={(event) => event.target.select()}
            />
            <span>:</span>
            <input
              aria-label="Minutes"
              name="minute"
              defaultValue={minute}
              inputMode="numeric"
              required
              maxLength={2}
              pattern="[0-5]?[0-9]"
              onFocus={(event) => event.target.select()}
            />
            <small>24-hour time</small>
          </div>
        </div>
        <label className="tick">
          <input name="weekly" type="checkbox" defaultChecked={current?.weekly} />
          Group into a Monday review
        </label>
        <small>
          Up to 60 upcoming reminders. Open Duewise after changing time zones or editing on another
          device to refresh them.
        </small>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <footer>
          {current && (
            <button className="secondary" type="button" disabled={busy} onClick={() => change()}>
              Turn off
            </button>
          )}
          <button className="primary" disabled={busy}>
            {current ? 'Save changes' : 'Enable reminders'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}
