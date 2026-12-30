import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { currencies, type Details, type Payment } from '../../payments'
import { safeLink, offset, type Repeat, type Cadence } from '../../schedule'
import { type Share, minor } from '../../money'
import { ScanLine } from 'lucide-react'
import type { readBill } from '../../bill'
import Dialog from './Dialog'

export default function PaymentEditor({
  item,
  items,
  close,
  save,
  date,
  incoming = false,
  initialScan,
  defaultCurrency,
}: {
  defaultCurrency?: string
  initialScan?: ReturnType<typeof readBill>
  incoming?: boolean
  item?: Payment
  items: Payment[]
  close: () => void
  save: (
    details: Details,
    item?: Payment,
    repeat?: Repeat,
    draft?: string,
    share?: Share,
  ) => Promise<void>
  date: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [draft] = useState(() => crypto.randomUUID())
  const [cadence, setCadence] = useState('')
  const [renew, setRenew] = useState(item?.lead != null)
  const revealTiming = useRef(false)
  const renewalTiming = useRef<HTMLLabelElement>(null)
  useLayoutEffect(() => {
    if (renew && revealTiming.current) {
      renewalTiming.current?.scrollIntoView({ block: 'nearest' })
      revealTiming.current = false
    }
  }, [renew])
  const [split, setSplit] = useState(false)
  const [scan, setScan] = useState<ReturnType<typeof readBill> | undefined>(initialScan)
  const [reading, setReading] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  async function load(file: File) {
    setReading(true)
    setError('')
    try {
      const data = await (await import('../../ocr')).scan(file)
      setScan(data)
    } catch {
      setError(
        'Couldn’t read this image. Try a cropped PNG or JPG under 10 MB, or enter details manually.',
      )
    } finally {
      setReading(false)
    }
  }
  const duplicate =
    scan &&
    items.some(
      (p) =>
        p.dueDate === scan.dueDate &&
        p.amount === Number(scan.amount) * 100 &&
        (!scan.currency || p.currency === scan.currency),
    )
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title')).trim()
    if (!title) return setError('Enter a payment name.')
    const value = fields.get('amount')
    const link = String(fields.get('manage') ?? '').trim()
    if (link && !safeLink(link)) return setError('Use an HTTPS link without login details.')
    const person = String(fields.get('person') ?? '').trim()
    if (incoming && !person) return setError('Enter a name.')
    setBusy(true)
    try {
      await save(
        {
          ...(incoming ? { person, received: 0 } : {}),
          ...(renew ? { lead: Number(fields.get('lead')), ...(link ? { manage: link } : {}) } : {}),
          title,
          description: String(fields.get('notes')).trim(),
          dueDate: String(fields.get('date')),
          paid: fields.has('paid'),
          amount: value ? minor(String(value)) : null,
          currency: String(fields.get('currency')),
        },
        item,
        cadence ? { cadence: cadence as Cadence, count: Number(fields.get('count')) } : undefined,
        draft,
        split
          ? {
              person,
              amount: minor(String(fields.get('share'))),
              dueDate: String(fields.get('expected')),
            }
          : undefined,
      )
    } catch (err) {
      if (err instanceof RangeError) {
        setBusy(false)
        return setError(err.message)
      }
      setError('Couldn’t save. Check the dates and connection, then reopen if this payment changed.')
      setBusy(false)
    }
  }

  return (
    <Dialog
      title={incoming ? 'Money owed to you' : item ? 'Edit payment' : 'Add payment'}
      close={close}
      busy={busy}
    >
      {!item && !incoming && (
        <div className="scanner">
          <input
            hidden
            ref={picker}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void load(f)
            }}
          />
          <button
            type="button"
            disabled={reading}
            onClick={() => picker.current?.click()}
            aria-describedby="scan-hint"
          >
            <ScanLine aria-hidden="true" />
            {reading ? 'Reading on device…' : 'Scan a bill image'}
          </button>
          <small id="scan-hint">English · Only reviewed fields are saved.</small>
          {scan && (
            <>
              <small>
                {scan.amountLine || 'Check the amount'}
                {!scan.currency && ' · Confirm currency'}
              </small>
              <small>
                {scan.dateLine} {!scan.dueDate && ' · Unclear date. Enter it below.'}
              </small>
              {duplicate && <strong>Possible duplicate. Check your payments first.</strong>}
            </>
          )}
        </div>
      )}
      <form className="payment-fields" key={scan ? JSON.stringify(scan) : 'manual'} onSubmit={submit}>
        {incoming && (
          <label>
            Who owes you?
            <span className="field">
              <input name="person" maxLength={80} required placeholder="Client or friend" />
            </span>
          </label>
        )}
        <label>
          Payment name
          <span className="field">
            <input
              name="title"
              defaultValue={item?.title ?? scan?.title}
              placeholder="e.g. Rent"
              maxLength={120}
              required
            />
          </span>
        </label>
        <label className="due-date">
          Due date
          <span className="field">
            <input
              type="date"
              name="date"
              defaultValue={item?.dueDate ?? scan?.dueDate ?? date}
              min="1900-01-01"
              max="9999-12-31"
              required
            />
          </span>
        </label>
        {!incoming &&
          (!item ? (
            <div className="repeat-fields">
              <label>
                Repeat
                <select disabled={split} value={cadence} onChange={(e) => setCadence(e.target.value)}>
                  <option value="">Once</option>
                  {['weekly', 'monthly', 'yearly'].map((c) => (
                    <option key={c} value={c}>
                      {c[0].toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              {cadence && (
                <label>
                  Total payments
                  <span className="field">
                    <input
                      type="number"
                      name="count"
                      min={2}
                      max={52}
                      required
                      defaultValue={cadence === 'yearly' ? 2 : 12}
                    />
                  </span>
                </label>
              )}
            </div>
          ) : (
            item.series && <small>Editing this {item.cadence} occurrence only.</small>
          ))}
        <div className="money">
          <label>
            Amount {!incoming && !split && <span>(optional)</span>}
            <span className="field">
              <input
                name="amount"
                required={incoming || split}
                readOnly={!!item?.linked}
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max="999999999.99"
                placeholder="0.00"
                defaultValue={item?.amount ? (item.amount / 100).toFixed(2) : (scan?.amount ?? '')}
              />
            </span>
          </label>
          <label>
            Currency
            <select name="currency" defaultValue={item?.currency ?? scan?.currency ?? defaultCurrency}>
              {(item?.linked ? [item.currency] : currencies).map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </label>
        </div>
        {!item && !incoming && !cadence && (
          <label className="tick">
            <input type="checkbox" checked={split} onChange={(e) => setSplit(e.target.checked)} />
            Someone owes me a share
          </label>
        )}
        {split && (
          <>
            <small>Enter the full bill above. Their share appears in People and stays private.</small>
            <label>
              Name
              <span className="field">
                <input name="person" maxLength={80} required />
              </span>
            </label>
            <label>
              Their share
              <span className="field">
                <input
                  name="share"
                  type="number"
                  inputMode="decimal"
                  required
                  min=".01"
                  step=".01"
                  max="999999999.99"
                />
              </span>
            </label>
            <label>
              Expected back on
              <span className="field">
                <input
                  type="date"
                  name="expected"
                  defaultValue={date}
                  required
                  min="1900-01-01"
                  max="9999-12-31"
                />
              </span>
            </label>
          </>
        )}
        {!incoming && (
          <label className="tick">
            <input
              type="checkbox"
              checked={renew}
              onChange={(e) => {
                revealTiming.current = e.target.checked
                setRenew(e.target.checked)
              }}
            />
            Remind me before renewal
          </label>
        )}
        {renew && (
          <>
            <label ref={renewalTiming}>
              Days before renewal to decide
              <span className="field">
                <input
                  type="number"
                  required
                  name="lead"
                  min={0}
                  max={90}
                  defaultValue={item?.lead ?? 3}
                />
              </span>
            </label>
            <label>
              Manage subscription <span>(optional)</span>
              <span className="field">
                <input
                  type="url"
                  placeholder="https://"
                  name="manage"
                  maxLength={500}
                  defaultValue={item?.manage}
                />
              </span>
            </label>
            {item && (
              <small>
                Current deadline · {offset(item.dueDate, -(item.lead ?? 3))}{' '}
                {safeLink(item.manage) && (
                  <a href={safeLink(item.manage)} target="_blank" rel="noopener noreferrer">
                    Open provider ↗
                  </a>
                )}
              </small>
            )}
          </>
        )}
        <label>
          Notes <span>(optional)</span>
          <textarea
            rows={2}
            name="notes"
            defaultValue={item?.description ?? (scan?.reference ? 'Reference ' + scan.reference : '')}
            placeholder="Add a description"
            maxLength={1000}
          />
        </label>
        {!incoming && (
          <label className="tick">
            <input type="checkbox" name="paid" defaultChecked={item?.paid} /> Already paid{' '}
            {cadence && '(first payment only)'}
          </label>
        )}
        {scan && (
          <label className="tick">
            <input type="checkbox" required />I checked these details and any duplicates
          </label>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button type="button" className="secondary" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy || reading}>
            {busy ? 'Saving…' : incoming ? 'Save promise' : item ? 'Save changes' : 'Add payment'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}
