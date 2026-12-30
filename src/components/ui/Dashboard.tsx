import { ledger, links } from '../../content'
import { useProfile } from '../../profile'
import ProfileSettings, { Portrait } from './ProfileSettings'
import { useInvitations } from '../../invitations'
import { sections, useWorkspaceTabs, type Section } from '../../workspaceTabs'
import { useWidget } from '../../widget'
import { useCallback, useEffect, useState } from 'react'
import { signOut, type User } from 'firebase/auth'
import { Link, useNavigate } from 'react-router-dom'
import {
  Wallet,
  CalendarDays,
  Users,
  NotebookTabs,
  Bell,
  CircleCheck,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { backend } from '../../firebase/firebase'
import { removeBrowserToken } from '../../firebase/reminders'
import { dayKey, labelDate, status, usePayments, type Payment } from '../../payments'
import { offset } from '../../schedule'
import { prices } from '../../prices'
import Payday from './Payday'
import { Pending, WorkspaceSkeleton } from './Loading'
import { Incoming, InviteControl } from './Confirmation'
import Receipt from './Receipt'
import { money, remaining } from '../../money'
import Brand, { Byline } from './Brand'
import Appearance from './Appearance'
import Calendar from './Calendar'
import Dialog from './Dialog'
import SharedImage from './SharedImage'
import type { readBill } from '../../bill'
import PaymentEditor from './PaymentEditor'
import { native, useAlerts, clearAlerts } from '../../localAlerts'
import PhoneReminders from './PhoneReminders'
import ReminderSettings from './ReminderSettings'
import './dashboard.css'

const filters = ['All', 'Due now', 'Upcoming', 'Paid'] as const
type Filter = (typeof filters)[number]
type Modal =
  | { type: 'editor'; item?: Payment; scan?: ReturnType<typeof readBill> }
  | { type: 'receipt'; item: Payment }
  | { type: 'delete'; item: Payment }
  | { type: 'reminders' | 'logout' | 'profile' }

export default function Dashboard({ user }: { user: User | null }) {
  const account = useProfile(user)
  const invites = useInvitations(user?.uid)
  const navigate = useNavigate()
  const { items, failed, save, change, record } = usePayments(user?.uid)
  const [modal, setModal] = useState<Modal>()
  const [view, setView] = useState<Section>('Today')
  const people = view === 'People'
  const edit = useCallback((item: Payment) => {
    setModal({ type: item.person ? 'receipt' : 'editor', item })
  }, [])
  const [date, setDate] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const [search, setSearch] = useState('')
  const [today, setToday] = useState(dayKey)
  useWidget(items, today, edit)
  useAlerts(user?.uid, items, today)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey()), 30000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  function close() {
    setModal(undefined)
    setError('')
  }
  const selectDay = useCallback((key: string) => {
    setDate(key)
    setFilter('All')
    setSearch('')
  }, [])
  const chooseSection = useCallback(
    (section: Section) => {
      selectDay('')
      setView(section)
      window.scrollTo(0, 0)
    },
    [selectDay],
  )
  const nativeTabs = useWorkspaceTabs(view, chooseSection)

  async function perform(action: () => Promise<void>, message: string, dismiss = true) {
    setBusy(true)
    setError('')
    try {
      await action()
      if (dismiss) close()
      setNotice(message)
    } catch {
      setError('Couldn’t make that change. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  async function logout() {
    if (user) {
      // Do not keep someone signed in if their push service is unavailable.
      await Promise.race([
        (native ? clearAlerts() : removeBrowserToken(user.uid)).catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ])
      await signOut(backend!.auth)
    }
    navigate(links.signin, { replace: true })
  }

  const all = items ?? []
  const rows = all.filter((p) => (people ? !!p.person : view === 'Calendar' || !p.person))
  const totals = new Map<string, number>()
  for (const p of rows)
    if (p.person && !p.paid) totals.set(p.currency, (totals.get(p.currency) ?? 0) + remaining(p))
  function matches(item: Payment, key: Filter) {
    if (key === 'All') return true
    if (key === 'Due now') return !item.paid && item.dueDate <= today
    return status(item, today) === key
  }

  const scoped = rows.filter(
    (item) =>
      (!date || item.dueDate === date) &&
      (item.title + ' ' + item.description + ' ' + (item.person ?? ''))
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const visible = scoped
    .filter((item) => matches(item, filter))
    .sort(
      (a, b) =>
        Number(a.paid) - Number(b.paid) || (a.paid ? -1 : 1) * a.dueDate.localeCompare(b.dueDate),
    )
  const due = scoped.filter((item) => matches(item, 'Due now')).length
  const searchLabel = people ? ledger.searchPromises : ledger.searchPayments
  function listHeading() {
    if (filter === 'Due now') return `${due} due now`
    if (filter !== 'All') return filter
    if (date || search.trim()) return ledger.results
    return people ? ledger.promises : ledger.all
  }
  const changes = prices(rows)
  const decisions = rows
    .filter(
      (p) =>
        !p.paid &&
        p.lead != null &&
        !changes.some((change) => change.next.id === p.id) &&
        p.dueDate >= today &&
        offset(p.dueDate, -p.lead) <= offset(today, 7),
    )
    .sort((a, b) => offset(a.dueDate, -a.lead!).localeCompare(offset(b.dueDate, -b.lead!)))
  const deleting = modal?.type === 'delete'
  const confirmTitle = deleting ? 'Delete payment?' : user ? 'Sign out?' : 'Leave the demo?'

  return (
    <div className="dashboard" data-ios-tabs={nativeTabs || undefined}>
      <a className="skip-workspace" href="#workspace">{ledger.skip}</a>
      <header className="bar">
        <div className="wrap">
          <Brand byline={false} />
          {!user && <span className="demo">Demo</span>}
          <nav className="views" aria-label="Workspace">
            {sections.map((key) => (
              <button
                key={key}
                aria-current={view === key ? 'page' : undefined}
                onClick={() => chooseSection(key)}
              >
                {key === 'Plan' ? (
                  <Wallet />
                ) : key === 'People' ? (
                  <Users />
                ) : key === 'Calendar' ? (
                  <CalendarDays />
                ) : (
                  <NotebookTabs />
                )}
                <span className={view === key ? 'pencil-em' : undefined}>{key}</span>
              </button>
            ))}
          </nav>
          <button
            className="icon"
            onClick={() => setModal({ type: 'reminders' })}
            aria-label="Daily reminders"
            title="Daily reminders"
          >
            <Bell />
          </button>
          {user ? (
            <button
              className="profile-trigger"
              aria-label="Profile & settings"
              title="Profile & settings"
              onClick={() => setModal({ type: 'profile' })}
            >
              <Portrait user={user} profile={account.profile} />
            </button>
          ) : (
            <button className="exit" onClick={() => setModal({ type: 'logout' })}>
              <LogOut /> Exit demo
            </button>
          )}
        </div>
      </header>
      <main id="workspace" className="wrap" tabIndex={-1}>
        {user && <Incoming user={user} />}
        {native && (
          <SharedImage
            review={(scan) => {
              setView('Today')
              setModal({ type: 'editor', scan })
            }}
          />
        )}
        <header className="overview">
          <div>
            <time dateTime={today}>
              {new Date(today).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                timeZone: 'UTC',
              })}
            </time>
            <h1>
              {view === 'Plan'
                ? 'Payday plan'
                : people
                  ? ledger.people
                  : view === 'Calendar'
                    ? 'Calendar'
                    : 'Payments'}
            </h1>
            <p>
              {people && !failed && items
                ? (Array.from(totals, ([c, n]) => money(n, c)).join(' + ') || 'Nothing') + ' outstanding'
                : !user
                  ? 'Sample payments. Changes last until you leave or reload.'
                  : account.profile.name}
            </p>
          </div>
          <button className="primary" onClick={() => setModal({ type: 'editor' })}>
            <Plus /> {people ? 'Add promise' : 'Add payment'}
          </button>
        </header>
        {items && !failed && (
          <div hidden={view !== 'Plan'}>
            <Payday items={items} uid={user?.uid} today={today} />
          </div>
        )}
        {failed ? (
          <div role="alert" className="error">
            Couldn’t load your payments. <button onClick={() => location.reload()}>Try again</button>
          </div>
        ) : !items ? (
          <WorkspaceSkeleton view={view} />
        ) : view === 'Plan' ? null : (
          <div className={'workspace ' + (view === 'Calendar' ? 'by-date' : '')}>
            <section id="payment-list" tabIndex={-1} className="ledger" aria-labelledby="ledger-heading">
              {rows.length > 0 && (
                <>
                  <header>
                    <h2 id="ledger-heading">{listHeading()}</h2>
                    <span className="field">
                      <Search />
                      <input
                        aria-label={searchLabel}
                        type="search"
                        placeholder={searchLabel}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </span>
                  </header>
                  <div className="filters">
                    {filters.map((key) => (
                      <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                        {key} <span>{scoped.filter((item) => matches(item, key)).length}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {date && (
                <button
                  className="date-chip"
                  onClick={() => selectDay('')}
                  aria-label="Clear date filter"
                >
                  {labelDate(date)} <X />
                </button>
              )}
              {error && !modal && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              {!visible.length ? (
                <div className="empty">
                  <h2 id={rows.length ? undefined : 'ledger-heading'}>
                    {rows.length
                      ? people ? ledger.noMatches : 'No matching payments'
                      : people ? ledger.noPromises : 'No payments yet'}
                  </h2>
                  {rows.length ? (
                    <button onClick={() => selectDay('')}>Clear filters</button>
                  ) : (
                    <button onClick={() => setModal({ type: 'editor' })}>
                      {people ? 'Add your first promise' : 'Add your first payment'}
                    </button>
                  )}
                </div>
              ) : (
                <ul>
                  {visible.map((item) => {
                    const state = status(item, today)
                    const linked =
                      item.linked && !item.person ? all.find((p) => p.id === item.linked) : null
                    const toggle = `Mark ${item.title} as ${item.paid ? 'unpaid' : 'paid'}`
                    return (
                      <li key={item.id}>
                        {item.person ? (
                          <button
                            className="avatar"
                            aria-label={'Receipts for ' + item.person}
                            onClick={() => edit(item)}
                          >
                            {item.person[0]}
                          </button>
                        ) : (
                          <button
                            className="check"
                            role="checkbox"
                            aria-checked={item.paid}
                            title={toggle}
                            aria-label={toggle}
                            disabled={busy}
                            onClick={() =>
                              perform(
                                () => change(item, !item.paid),
                                item.paid ? 'Marked as unpaid' : 'Marked as paid',
                                false,
                              )
                            }
                          >
                            <svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeLinecap="round">
                              <path pathLength="1" d="M6 14Q10 18 12 22Q18 10 27 4" />
                              <path pathLength="1" d="M5 14L12 23Q16 14 26 5" />
                            </svg>
                          </button>
                        )}
                        <button className="summary" onClick={() => edit(item)}>
                          <strong>
                            {invites?.get(item.id)?.state === 'sent' && 'Sent · '}
                            {item.person && item.person + ' · '}
                            {item.title}
                          </strong>
                          <span className={linked ? 'split-payment' : undefined}>
                            {labelDate(item.dueDate)}
                            {linked &&
                              ' · Your share ' + money(item.amount! - linked.amount!, item.currency)}
                            {item.cadence && ' · ' + item.cadence}
                            {item.description && ' · ' + item.description}
                          </span>
                        </button>
                        <span className="amount">
                          {item.person && !item.paid
                            ? '+' + money(remaining(item), item.currency)
                            : item.amount != null &&
                              (item.amount / 100).toLocaleString('en-US', {
                                style: 'currency',
                                currency: item.currency,
                              })}
                        </span>
                        <span className="status" data-state={state}>
                          {state}
                        </span>
                        <div className="actions">
                          <button
                            className="icon"
                            aria-label={`Edit ${item.title}`}
                            onClick={() => edit(item)}
                          >
                            <Pencil />
                          </button>
                          <button
                            className="icon"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => setModal({ type: 'delete', item })}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
              {!user && view === 'Today' && (
                <button className="sample-plan" onClick={() => chooseSection('Plan')}>
                  <strong>What if they pay late?</strong>
                  <span>Try the payday plan →</span>
                </button>
              )}
            </section>
            <aside className="agenda">
              <Calendar items={rows} date={date} choose={selectDay} today={today} />
              {changes.length > 0 && (
                <section className="decisions">
                  <h2>Price check</h2>
                  {changes.map(({ next, annual, change, low, high, deadline }) => (
                    <button key={next.id} onClick={() => edit(next)}>
                      <strong>
                        {next.title} · {change > 0 ? '+' : ''}
                        {money(change, next.currency)}
                      </strong>
                      <span>
                        {high !== low
                          ? 'Recent range ' +
                            money(low, next.currency) +
                            ' – ' +
                            money(high, next.currency)
                          : 'Estimated ' +
                            money(Math.abs(annual), next.currency) +
                            (annual > 0 ? ' more' : ' less') +
                            ' per year if unchanged'}
                      </span>
                      <span>Review by {labelDate(deadline)}</span>
                    </button>
                  ))}
                </section>
              )}
              {decisions.length > 0 && (
                <section className="decisions">
                  <h2>Renewals to review</h2>
                  {decisions.map((item) => (
                    <button key={item.id} onClick={() => setModal({ type: 'editor', item })}>
                      <strong>{item.title}</strong>
                      <span>Decide by {labelDate(offset(item.dueDate, -item.lead!))}</span>
                    </button>
                  ))}
                </section>
              )}
            </aside>
          </div>
        )}
        <footer className="auth-footer">
          <Byline />
          {user ? <Link className="privacy-link" to={links.privacy}>Privacy</Link> : <Appearance compact />}
        </footer>
      </main>
      {modal?.type === 'editor' && (
        <PaymentEditor
          initialScan={modal.scan}
          defaultCurrency={!user && !modal.item ? 'PKR' : undefined}
          items={all}
          incoming={people && !modal.item}
          item={modal.item}
          close={close}
          date={date || today}
          save={async (details, id, repeat, draft, share) => {
            await save(details, id, repeat, draft, share)
            selectDay('')
            close()
            setNotice(
              id ? 'Payment updated' : repeat ? repeat.count + ' payments scheduled' : 'Payment added',
            )
          }}
        />
      )}
      {modal?.type === 'receipt' && (
        <Receipt
          item={modal.item}
          close={close}
          record={(amount) => record(modal.item, amount)}
          reschedule={(dueDate) =>
            save(
              { ...modal.item, promised: modal.item.promised ?? modal.item.dueDate, dueDate },
              modal.item,
            )
          }
        >
          {user &&
            (invites === undefined ? (
              <Pending>Checking shared confirmation…</Pending>
            ) : invites === null ? (
              <p role="alert">Couldn’t load shared confirmations.</p>
            ) : (
              (!modal.item.paid || invites.has(modal.item.id)) && (
                <InviteControl uid={user.uid} item={modal.item} invite={invites.get(modal.item.id)} />
              )
            ))}
        </Receipt>
      )}
      {user && modal?.type === 'profile' && (
        <ProfileSettings
          user={user}
          account={account}
          items={failed ? null : items}
          close={close}
          reminders={() => setModal({ type: 'reminders' })}
          logout={() => setModal({ type: 'logout' })}
        />
      )}
      {modal?.type === 'reminders' &&
        (native && user ? (
          <PhoneReminders items={all} uid={user.uid} close={close} />
        ) : (
          <ReminderSettings uid={user?.uid} close={close} leaveDemo={() => setModal({ type: 'logout' })} />
        ))}
      {(deleting || modal?.type === 'logout') && (
        <Dialog title={confirmTitle} close={close} busy={busy}>
          <p>
            {deleting
              ? `“${modal.item.title}” will be permanently deleted. ${modal.item.linked ? 'The other part of the split will stay.' : ''}`
              : user
                ? 'You’ll need to sign in again to see your payments.'
                : 'Your sample payments will reset.'}
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <button className="secondary" disabled={busy} onClick={close}>
              Cancel
            </button>
            {deleting ? (
              <button
                className="danger"
                disabled={busy}
                onClick={() => perform(() => change(modal.item), 'Payment deleted')}
              >
                Delete payment
              </button>
            ) : (
              <button className="primary" disabled={busy} onClick={() => perform(logout, '')}>
                {user ? 'Sign out' : 'Exit demo'}
              </button>
            )}
          </footer>
        </Dialog>
      )}
      {busy && !modal && (
        <div className="notice">
          <Pending>Updating payment…</Pending>
        </div>
      )}
      {!busy && notice && (
        <div className="notice" role="status">
          <CircleCheck />
          {notice}
        </div>
      )}
    </div>
  )
}
