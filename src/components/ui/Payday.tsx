import { useState, useEffect } from 'react'
import { ArrowDownRight, Pencil, RotateCcw, TriangleAlert } from 'lucide-react'
import { doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore'
import { db } from '../../firebase/database'
import { money, minor } from '../../money'
import { ledger } from '../../content'
import { offset } from '../../schedule'
import { project, settlements, type Plan, type Trial } from '../../forecast'
import { Choice, CurrencyField, DateField } from './Picker'
import { labelDate, type Payment } from '../../payments'
import Dialog from './Dialog'
import { PlanSkeleton } from './Loading'
import './payday.css'

const ledgerColumns = ['Payment', 'Amount', 'Balance'] as const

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
          cash: 5600000,
          reserve: 800000,
          currency: 'PKR',
          payday: offset(today, 13),
          asOf: today,
          settled: settlements(items, 'PKR'),
        },
  )
  const [clearing, setClearing] = useState(false)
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
        if (String(form.get('payday')) <= today) return setError('Choose a payday after today.')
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
      setTrial(null)
      setError('')
    } catch {
      setError('Check the amounts and your connection.')
    } finally {
      setBusy(false)
    }
  }
  const [trial, setTrial] = useState<Trial | null>(null)
  const baseline = plan && project(items, plan, today)
  const result = plan && trial ? project(items, plan, today, trial) : baseline
  const fmt = (value: number) => money(value, plan!.currency)
  const margin = result?.margin == null ? '' : fmt(Math.abs(result.margin))
  const marginLabel = result?.margin === 0
    ? ledger.atReserve
    : result?.margin != null && result.margin < 0
      ? 'below your reserve at the lowest point'
      : 'above your reserve at the lowest point'
  function scenarioDate(due: string, days: number) {
    const start = due < today ? today : due
    if (!plan || start > offset('9999-12-31', -days)) return
    const date = offset(start, days)
    return date < plan.payday ? date : undefined
  }
  const demoShare = !uid && trial && items.find((p) => p.id === 'share')
  const suggestDelay = demoShare && !demoShare.paid && demoShare.currency === plan?.currency &&
    trial?.expected?.share === demoShare.dueDate &&
    scenarioDate(demoShare.dueDate, 7)
  const open = () => setEditing(true)
  return (
    <div className="payday">
      {error && !editing && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {plan === undefined ? (
        !error && <PlanSkeleton />
      ) : !plan ? (
        <section className="cash setup">
          <h2>How much room do you have?</h2>
          <p>Start with your available cash and the amount you want to keep aside.</p>
          <button className="secondary" onClick={open}>
            Set up my plan
          </button>
        </section>
      ) : (
        result && (
          <>
            <div className="worksheet">
              <section className="cash" aria-live="polite">
                <header>
                  <h2>Before {labelDate(plan.payday)}</h2>
                  <button onClick={open}>
                    <Pencil aria-hidden="true" /> Edit plan
                  </button>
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
                      {result.missing.map((p) => p.title).join(', ')} · Enter amounts in Payments to
                      finish the estimate.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="margin" data-long={margin.length > 11}>
                      {margin}
                    </h3>
                    <p>
                      {trial && <b>Simulation · </b>}
                      {marginLabel}
                    </p>
                    {result.margin < 0 && (
                      <strong>
                        <TriangleAlert aria-hidden="true" />
                        <span>
                          {plan.cash < plan.reserve
                            ? 'Already below reserve today'
                            : result.gap &&
                              'First shortfall · ' + result.gap.title + ' on ' + labelDate(result.gap.day)}
                        </span>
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
              {baseline?.margin != null && (
                <section className="trial">
                  <header>
                    <h2>What if…</h2>
                    <button
                      aria-expanded={!!trial}
                      onClick={() =>
                        setTrial(
                          trial
                            ? null
                            : uid
                              ? {}
                              : {
                                  expected: Object.fromEntries(
                                    items.filter((p) => p.person).map((p) => [p.id, p.dueDate]),
                                  ),
                                },
                        )
                      }
                    >
                      {trial ? (
                        <>Reset <RotateCcw aria-hidden="true" /></>
                      ) : (
                        <>Try a scenario <ArrowDownRight aria-hidden="true" /></>
                      )}
                    </button>
                  </header>
                  {trial ? (
                    <div className="scenario">
                      <p>
                        {suggestDelay && 'Try moving Sara’s payment seven days later. '}
                        {baseline.margin < 0 ? 'Original shortfall ' : 'Original margin '}
                        <span>{fmt(Math.abs(baseline.margin))}</span>. This preview won’t change your payments.
                      </p>
                      <label>
                        Spend today ({plan.currency})
                        <span className="field">
                          <input
                            type="number"
                            min="0"
                            step=".01"
                            max="999999999.99"
                            inputMode="decimal"
                            placeholder="0.00"
                            onChange={(e) =>
                              setTrial({
                                ...trial,
                                purchase:
                                  e.target.validity.valid && e.target.value
                                    ? Math.round(Number(e.target.value) * 100)
                                    : 0,
                              })
                            }
                          />
                        </span>
                      </label>
                      {items
                        .filter(
                          (p) => !p.paid && p.dueDate < plan.payday && p.currency === plan.currency,
                        )
                        .map((p) =>
                          p.person ? (
                            <Choice
                              key={p.id}
                              label={p.person + ' pays ' + fmt(p.amount! - p.received!)}
                              value={trial.expected?.[p.id] ?? ''}
                              onChange={(value) =>
                                setTrial({
                                  ...trial,
                                  expected: { ...trial.expected, [p.id]: value },
                                })
                              }
                              options={[
                                { value: '', label: 'After payday or unknown' },
                                ...[0, 3, 7].flatMap((n) => {
                                  const value = scenarioDate(p.dueDate, n)
                                  if (!value) return []
                                  const label = labelDate(value) + (n ? ' · +' + n + ' days' : '')
                                  return [{ value, label }]
                                }),
                              ]}
                            />
                          ) : p.lead != null ? (
                            <label key={p.id} className="tick">
                              <input
                                type="checkbox"
                                checked={!!trial.skip?.includes(p.id)}
                                onChange={(e) =>
                                  setTrial({
                                    ...trial,
                                    skip: e.target.checked
                                      ? [...(trial.skip ?? []), p.id]
                                      : trial.skip?.filter((id) => id !== p.id),
                                  })
                                }
                              />
                              Skip {p.title} · {fmt(p.amount ?? 0)}
                            </label>
                          ) : null,
                        )}
                      {result.margin !== null && (
                        <strong aria-live="polite">
                          {margin} {marginLabel}
                        </strong>
                      )}
                    </div>
                  ) : (
                    <p>Try a purchase, a late repayment or skipping a renewal.</p>
                  )}
                </section>
              )}
            </div>
            <section className="timeline">
              <header>
                <h2>{trial ? 'Simulated' : 'Projected'} balance</h2>
                <span>{plan.currency}</span>
              </header>
              {result.margin !== null && result.ledger.length > 0 && (
                <div className="columns">
                  {ledgerColumns.map((label) => <span key={label}>{label}</span>)}
                </div>
              )}
              {result.margin !== null &&
                result.ledger.map((row) => (
                  <div key={row.id} className="entry">
                    <span>
                      <b>{row.title}</b>
                      <time dateTime={row.day}>{labelDate(row.day)}</time>
                    </span>
                    <span>{row.delta > 0 && '+'}{fmt(row.delta)}</span>
                    <b className={row.balance < plan.reserve ? 'below' : ''}>{fmt(row.balance)}</b>
                  </div>
                ))}
              {result.margin !== null && (
                <div className="totals">
                  <span>Lowest <b>{fmt(result.low)}</b></span>
                  <span>Ending <b>{fmt(result.balance)}</b></span>
                </div>
              )}
              <p>
                {trial
                  ? 'Only the selected hypothetical receipts count. Bills come first on the same day.'
                  : 'Based on listed bills before payday. Overdue bills count today. Expected income and unlisted spending are excluded.'}{' '}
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
              Use cash available now, after payments and receipts. Confirm it again whenever your
              balance changes.
            </small>
            <CurrencyField initial={plan?.currency ?? items[0]?.currency} />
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
            <DateField
              label="Next payday"
              name="payday"
              min={offset(today, 1)}
              initial={plan?.payday ?? offset(today, 14)}
            />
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
                  onClick={() => setClearing(true)}
                >
                  Clear plan
                </button>
              )}
              <button disabled={busy} className="primary">
                Save balance
              </button>
            </footer>
          </form>
          {clearing && (
            <Dialog title="Clear this plan?" close={() => setClearing(false)}>
              <p>
                This removes your saved balance, reserve and payday. Your payments stay in place.
              </p>
              <footer>
                <button className="secondary" onClick={() => setClearing(false)}>
                  Keep plan
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    setClearing(false)
                    void save()
                  }}
                >
                  Clear plan
                </button>
              </footer>
            </Dialog>
          )}
        </Dialog>
      )}
    </div>
  )
}
