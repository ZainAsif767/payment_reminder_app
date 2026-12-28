import { useState, useEffect } from 'react'
import { doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore'
import { db } from '../../firebase/database'
import { money, minor } from '../../money'
import { offset } from '../../schedule'
import { project, settlements, type Plan } from '../../forecast'
import { currencies, labelDate, type Payment } from '../../payments'
import Dialog from './Dialog'
import './payday.css'

export default function Payday({
  items,
  today,
  uid,
}: {
  items: Payment[]
  today: string
  uid?: string
}) {
  const [plan, setPlan] = useState<Plan | null | undefined>(() =>
    uid
      ? undefined
      : {
          cash: 170000,
          reserve: 30000,
          currency: 'USD',
          payday: offset(today, 14),
          asOf: today,
          settled: settlements(items, 'USD'),
        },
  )
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (uid)
      return onSnapshot(
        doc(db!, 'accounts', uid, 'settings', 'plan'),
        (s) => setPlan(s.exists() ? (s.data() as Plan) : null),
        () => setError('This account needs the new planning rules. You can still use Payments.'),
      )
  }, [uid])
  async function save(form?: FormData) {
    setBusy(true)
    try {
      let next = null
      if (form) {
        const currency = String(form.get('currency'))
        next = {
          currency,
          cash: minor(String(form.get('cash'))),
          reserve: minor(String(form.get('reserve'))),
          payday: String(form.get('payday')),
          asOf: today,
          settled: settlements(items, currency),
        }
      }
      if (uid) {
        const ref = doc(db!, 'accounts', uid, 'settings', 'plan')
        if (next) await setDoc(ref, next)
        else await deleteDoc(ref)
      } else setPlan(next)
      setEditing(false)
      setError('')
    } catch {
      setError('Check the amounts and your connection.')
    } finally {
      setBusy(false)
    }
  }
  const result = plan && project(items, plan, today)
  const fmt = (value: number) => money(value, plan!.currency)
  const open = () => setEditing(true)
  return (
    <div className="payday">
      {error && !editing && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {plan === undefined ? (
        !error && <p>Loading your plan…</p>
      ) : !plan ? (
        <section className="cash">
          <h2>How much room do you have?</h2>
          <p>Start with your available cash and the amount you want to keep aside.</p>
          <button className="secondary" onClick={open}>
            Set up my plan
          </button>
        </section>
      ) : (
        result && (
          <>
            <section className="cash" aria-live="polite">
              <header>
                <h2>Before {labelDate(plan.payday)}</h2>
                <button onClick={open}>Edit plan</button>
              </header>
              {result.stale ? (
                <>
                  <h3>Refresh your balance</h3>
                  <p>Confirm today’s cash after any payments or receipts.</p>
                </>
              ) : result.margin === null ? (
                <>
                  <h3>Missing amounts</h3>
                  <p>
                    {result.missing.map((p) => p.title).join(', ')} · Enter amounts in Payments to finish
                    the estimate.
                  </p>
                </>
              ) : (
                <>
                  <h3>{fmt(Math.abs(result.margin))}</h3>
                  <p>{result.margin < 0 ? 'below your reserve' : 'available above your reserve'}</p>
                  {result.margin < 0 && (
                    <strong>
                      {plan.cash < plan.reserve
                        ? 'Already below reserve today'
                        : result.gap &&
                          'First shortfall · ' + result.gap.title + ' on ' + labelDate(result.gap.day)}
                    </strong>
                  )}
                </>
              )}
              <div className="figures">
                <span>
                  Cash · {labelDate(plan.asOf)}
                  <b>{fmt(plan.cash)}</b>
                </span>
                <span>
                  Reserve<b>{fmt(plan.reserve)}</b>
                </span>
              </div>
            </section>
            <section className="timeline">
              <header>
                <h2>Projected balance</h2>
                <span>{plan.currency}</span>
              </header>
              {result.margin !== null &&
                result.ledger.map((row) => (
                  <div key={row.id}>
                    <span>
                      <b>{row.title}</b>
                      {labelDate(row.day)}
                    </span>
                    <span>
                      {fmt(row.delta)}
                      <b className={row.balance < plan.reserve ? 'below' : ''}>{fmt(row.balance)}</b>
                    </span>
                  </div>
                ))}
              <p>
                Based on listed bills before payday. Overdue bills count today. Expected income and
                unlisted spending are excluded.{' '}
                {result.other > 0 && result.other + ' bills in other currencies excluded.'}
              </p>
            </section>
          </>
        )
      )}
      {editing && (
        <Dialog title="Your payday plan" busy={busy} close={() => setEditing(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save(new FormData(e.currentTarget))
            }}
          >
            <small>
              Use cash available now, after payments and receipts. Confirm it again whenever your balance
              changes.
            </small>
            <label>
              Currency
              <select name="currency" defaultValue={plan?.currency ?? items[0]?.currency}>
                {currencies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {(['cash', 'reserve'] as const).map((k) => (
              <label key={k}>
                {k === 'cash' ? 'Cash today' : 'Keep in reserve'}
                <span className="field">
                  <input
                    type="number"
                    inputMode="decimal"
                    name={k}
                    required
                    min="0"
                    max="999999999.99"
                    step=".01"
                    defaultValue={plan ? plan[k] / 100 : undefined}
                  />
                </span>
              </label>
            ))}
            <label>
              Next payday
              <span className="field">
                <input
                  type="date"
                  required
                  name="payday"
                  min={offset(today, 1)}
                  max="9999-12-31"
                  defaultValue={plan?.payday ?? offset(today, 14)}
                />
              </span>
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <footer>
              {plan && (
                <button
                  className="secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Clear the plan and saved balance?')) void save()
                  }}
                >
                  Clear plan
                </button>
              )}
              <button disabled={busy} className="primary">
                Save balance
              </button>
            </footer>
          </form>
        </Dialog>
      )}
    </div>
  )
}
