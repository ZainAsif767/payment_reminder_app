import { useEffect, useState } from 'react'
import { auth } from '../../content'
import { configured, disable, enable, hasReminders } from '../../firebase/reminders'
import Dialog from './Dialog'
import { Pending } from './Loading'

export default function ReminderSettings({
  uid,
  close,
  leaveDemo,
}: {
  uid?: string
  close: () => void
  leaveDemo: () => void
}) {
  const [enabled, setEnabled] = useState<boolean>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (uid)
      hasReminders(uid)
        .then(setEnabled)
        .catch(() => setError('Couldn’t load reminder settings. Try again later.'))
  }, [uid])
  async function change(on: boolean) {
    if (!uid) return
    setBusy(true)
    setError('')
    try {
      if (on) await enable(uid)
      else await disable(uid)
      setEnabled(on)
      if (on) close()
    } catch {
      setError(
        on
          ? 'Couldn’t turn on reminders. Check notification permissions and your connection.'
          : 'Couldn’t turn off reminders. Check your connection.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog title="Daily reminders" close={close} busy={busy}>
      <p>
        Get one browser notification a day if you have unpaid bills due today or earlier. Payment details
        stay out of notifications.
      </p>
      {!uid ? (
        <>
          <p>Sign in to use notifications. The demo never sends reminders.</p>
          <footer>
            <button className="primary" onClick={leaveDemo}>{auth.signin.action}</button>
          </footer>
        </>
      ) : (
        <>
          {!configured && <p>Notifications haven’t been configured for this site.</p>}
          {enabled === undefined && !error && <Pending>Checking reminder settings…</Pending>}
          {enabled !== undefined && (
            <p>
              {enabled
                ? 'Reminders are on. Enabling them here replaces the previous browser.'
                : 'Reminders are off.'}
            </p>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {enabled !== undefined && (
            <footer>
              {enabled && (
                <button disabled={busy} className="secondary" onClick={() => change(false)}>
                  Turn off
                </button>
              )}
              {configured && (
                <button disabled={busy} className="primary" onClick={() => change(true)}>
                  Enable on this browser
                </button>
              )}
            </footer>
          )}
        </>
      )}
    </Dialog>
  )
}
