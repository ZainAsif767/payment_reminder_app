import { useState, type FormEvent } from 'react'
import { currencies, type Details, type Payment } from '../../payments'
import Dialog from './Dialog'

export default function PaymentEditor({
  item,
  close,
  save,
  date,
}: {
  item?: Payment
  close: () => void
  save: (details: Details, id?: string) => Promise<void>
  date: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title')).trim()
    if (!title) return setError('Enter a payment name.')
    const value = fields.get('amount')
    setBusy(true)
    try {
      await save(
        {
          title,
          description: String(fields.get('notes')).trim(),
          dueDate: String(fields.get('date')),
          paid: fields.has('paid'),
          amount: value ? Math.round(Number(value) * 100) : null,
          currency: String(fields.get('currency')),
        },
        item?.id,
      )
    } catch {
      setError('Couldn’t save this payment. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <Dialog title={item ? 'Edit payment' : 'Add payment'} close={close} busy={busy}>
      <form onSubmit={submit}>
        <label>
          Payment name
          <span className="field">
            <input
              name="title"
              defaultValue={item?.title}
              placeholder="e.g. Rent"
              maxLength={120}
              required
            />
          </span>
        </label>
        <label>
          Due date
          <span className="field">
            <input
              type="date"
              name="date"
              defaultValue={item?.dueDate ?? date}
              min="1900-01-01"
              max="9999-12-31"
              required
            />
          </span>
        </label>
        <div className="money">
          <label>
            Amount <span>(optional)</span>
            <span className="field">
              <input
                name="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max="999999999.99"
                placeholder="0.00"
                defaultValue={item?.amount ? (item.amount / 100).toFixed(2) : ''}
              />
            </span>
          </label>
          <label>
            Currency
            <select name="currency" defaultValue={item?.currency}>
              {currencies.map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Notes <span>(optional)</span>
          <textarea
            rows={2}
            name="notes"
            defaultValue={item?.description}
            placeholder="Add a description"
            maxLength={1000}
          />
        </label>
        <label className="tick">
          <input type="checkbox" name="paid" defaultChecked={item?.paid} /> Already paid
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button type="button" className="secondary" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : item ? 'Save changes' : 'Add payment'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}
