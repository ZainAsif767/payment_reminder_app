import { useState } from 'react'
import { deleteUser, getIdTokenResult, type User } from 'firebase/auth'
import { collection, doc, getDocsFromServer, limit, query, writeBatch } from 'firebase/firestore'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { auth, deletion, links, privacy as policy } from '../../content'
import { db } from '../../firebase/database'
import { clearAlerts } from '../../localAlerts'
import { clearWidget } from '../../widget'
import Brand, { Byline } from './Brand'
import './account.css'

async function erase(user: User) {
  const { authTime } = await getIdTokenResult(user, true)
  if (Math.abs(Date.now() - Date.parse(authTime)) > 120000) throw Error('recent')
  // Complete each page before fetching another. Never delete the identity first.
  const store = db!
  for (const ref of [
    collection(store, 'confirmations', user.uid, 'bills'),
    collection(store, 'accounts', user.uid, 'payments'),
  ]) {
    for (;;) {
      const page = await getDocsFromServer(query(ref, limit(400)))
      if (page.empty) break
      const batch = writeBatch(store)
      page.forEach((row) => batch.delete(row.ref))
      await batch.commit()
    }
  }
  const batch = writeBatch(store)
  batch.delete(doc(store, 'accounts', user.uid, 'settings', 'plan'))
  batch.delete(doc(store, 'accounts', user.uid, 'settings', 'profile'))
  batch.delete(doc(store, 'reminders', user.uid))
  await batch.commit()
  clearWidget()
  await clearAlerts().catch(() => undefined)
  await deleteUser(user)
}

export default function Account({ user, privacy = false }: { user: User | null; privacy?: boolean }) {
  const heading = privacy ? policy.heading : deletion.heading
  const accent = heading.lastIndexOf(' ') + 1
  const navigate = useNavigate()
  const { state } = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    if (!user || busy) return
    setBusy(true)
    setError('')
    try {
      const apple = user.providerData.some(provider => provider.providerId === 'apple.com')
      await erase(user)
      navigate(apple ? links.deletion : links.signin, { replace: true, state: { apple } })
    } catch (err) {
      setBusy(false)
      setError(err instanceof Error && err.message === 'recent' ? deletion.recentError : deletion.error)
    }
  }
  if (!privacy && !user && state?.apple) {
    return (
      <main className="account">
        <header>
          <Brand byline={false} />
          <Link to={links.signin} replace><ArrowLeft aria-hidden="true" /> {auth.back}</Link>
        </header>
        <h1>Duewise account <em className="pencil-em">deleted</em></h1>
        <p>
          To remove Duewise from your Apple Account, open Settings on your iPhone, tap your
          name, then Sign in with Apple. Select Duewise and tap Delete.
        </p>
        <a href="https://support.apple.com/102571" rel="noopener noreferrer" target="_blank">
          Manage Sign in with Apple
        </a>
        <footer><Byline /></footer>
      </main>
    )
  }
  return (
    <main className="account">
      <header>
        <Brand byline={false} />
        {!busy && (
          <Link to={user ? links.dashboard : links.signin}>
            <ArrowLeft aria-hidden="true" /> {policy.back}
          </Link>
        )}
      </header>
      <h1>
        {heading.slice(0, accent)}
        <em className="pencil-em">{heading.slice(accent)}</em>
      </h1>
      {privacy ? (
        policy.sections.map(({ heading, paragraphs }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))
      ) : (
        <>
          <div className="account-notice">
            {deletion.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          {user ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void remove()
              }}
            >
              <label>
                {deletion.confirm} {user.email}
                <span className="field">
                  <input autoComplete="off" pattern="DELETE" required name="confirm" disabled={busy} />
                </span>
              </label>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <button disabled={busy} className="danger">
                {busy ? deletion.busy : deletion.action}
              </button>
            </form>
          ) : (
            <p className="account-signin">
              <Link to={links.signin}>{auth.signin.action}</Link>{deletion.signInSuffix}
            </p>
          )}
        </>
      )}
      <footer>
        {privacy && (
          <Link to={links.deletion}>
            {policy.deleteLink} <ArrowRight aria-hidden="true" />
          </Link>
        )}
        <Byline />
      </footer>
    </main>
  )
}
