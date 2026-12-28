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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function change(data?: FormData) {
    setBusy(true)
    try {
      if (data)
        await enableAlerts(uid, items, { time: String(data.get('time')), weekly: data.has('weekly') })
      else await clearAlerts()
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
        onSubmit={(e) => {
          e.preventDefault()
          void change(new FormData(e.currentTarget))
        }}
      >
        <label>
          Remind me around
          <span className="field">
            <input type="time" name="time" required defaultValue={current?.time ?? '09:00'} />
          </span>
        </label>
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
