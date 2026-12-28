import { useState } from 'react'
import { labelDate, type Payment } from '../../payments'
import { minor, remaining, money, followUp } from '../../money'
import Dialog from './Dialog'
export default function Receipt({
  item,
  close,
  record,
  reschedule,
  children,
}: {
  children?: React.ReactNode
  item: Payment
  close: () => void
  record: (amount: number) => Promise<void>
  reschedule: (date: string) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [draft, setDraft] = useState(() => followUp(item))
  async function submit(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
      close()
    } catch {
      setMessage('Check the amount or reopen to see the latest balance.')
      setBusy(false)
    }
  }
  return (
    <Dialog title={item.title} busy={busy} close={close}>
      <p>
        {item.person} · {money(item.received!, item.currency)} received of{' '}
        {money(item.amount!, item.currency)}
        <br />
        Originally due {labelDate(item.promised ?? item.dueDate)}
      </p>
      {children}
      {!item.paid && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              void submit(() => record(minor(String(data.get('credit')))))
            }}
          >
            <label>
              Received today ({item.currency})
              <span className="field">
                <input
                  name="credit"
                  type="number"
                  inputMode="decimal"
                  required
                  min=".01"
                  step=".01"
                  max={remaining(item) / 100}
                  defaultValue={remaining(item) / 100}
                />
              </span>
            </label>
            <button className="primary" disabled={busy}>
              Record receipt
            </button>
          </form>
          <details>
            <summary>Change expected date</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                void submit(() => reschedule(String(data.get('due'))))
              }}
            >
              <label>
                Expected on
                <span className="field">
                  <input
                    name="due"
                    type="date"
                    defaultValue={item.dueDate}
                    min="1900-01-01"
                    max="9999-12-31"
                    required
                  />
                </span>
              </label>
              <button disabled={busy} className="secondary">
                Update date
              </button>
            </form>
          </details>
          <details>
            <summary>Draft a follow-up</summary>
            <textarea
              aria-label="Follow-up message"
              rows={5}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <footer>
              <button
                className="secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(draft)
                    setMessage('Copied')
                  } catch {
                    setMessage('Select the message to copy it manually.')
                  }
                }}
              >
                Copy
              </button>
              {typeof navigator.share === 'function' && (
                <button
                  className="primary"
                  onClick={() =>
                    navigator.share({ text: draft }).catch(() => setMessage('Sharing dismissed.'))
                  }
                >
                  Share…
                </button>
              )}
            </footer>
          </details>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </Dialog>
  )
}
