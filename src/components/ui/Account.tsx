import { useState } from 'react'
import { deleteUser, getIdTokenResult, type User } from 'firebase/auth'
import { collection, doc, getDocsFromServer, limit, query, writeBatch } from 'firebase/firestore'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { db } from '../../firebase/database'
import { clearAlerts } from '../../localAlerts'
import { clearWidget } from '../../widget'
import Brand from './Brand'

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
      navigate(apple ? '/delete-account' : '/signin', { replace: true, state: { apple } })
    } catch (err) {
      setBusy(false)
      setError(
        err instanceof Error && err.message === 'recent'
          ? 'Sign out and sign in again, then return here within two minutes. No data was removed.'
          : 'Deletion did not finish. Some data may already be gone. Sign in again and retry.',
      )
    }
  }
  if (!privacy && !user && state?.apple) {
    return (
      <main className="account">
        <Brand />
        <h1>Duewise account deleted</h1>
        <p>
          To remove Duewise from your Apple Account, open Settings on your iPhone, tap your
          name, then Sign in with Apple. Select Duewise and tap Delete.
        </p>
        <a href="https://support.apple.com/102571" rel="noopener noreferrer" target="_blank">
          Manage Sign in with Apple
        </a>
        <Link to="/signin" replace>Back to sign in</Link>
      </main>
    )
  }
  return (
    <main className="account">
      <Brand />
      <h1>{privacy ? 'Privacy at Duewise' : 'Delete your Duewise account'}</h1>
      {privacy ? (
        <>
          <h2>What you save</h2>
          <p>
            Firebase Authentication manages your sign-in. Firestore stores payments, balances you choose
            to enter, repayment details and any invitations you create. Your Duewise display name and
            custom photo are private to your account. We resize photos on your device and save only the
            square thumbnail. If you use your Google photo, it loads from Google. Demo entries stay in
            memory.
          </p>
          <h2>What others see</h2>
          <p>
            A private link lets its verified recipient view one title, remaining amount and status. You
            can revoke it from People. Access expires after six days. Messages are drafts until you
            choose to share them.
          </p>
          <h2>On this device</h2>
          <p>
            Bill images are processed locally. On iOS, the Share extension temporarily caches extracted
            text for review. Only fields you review and save go into your account. Mobile reminders and
            widgets use generic text. Optional browser push stores a notification token and time zone.
            Turn reminders off in the bell menu. Your appearance preference stays on this device.
          </p>
          <p>
            <Link to="/delete-account">Delete account and data</Link>
          </p>
        </>
      ) : (
        <>
          <p>Sign in again shortly before deleting. Close Duewise on other devices and tabs first.</p>
          <p>
            This permanently removes the signed-in account, its profile, current payments, receipts, cash
            plan, shared links you created and browser reminder subscription. Deletion can’t undo
            messages you sent, erase someone else’s records or remove offline copies on another device.
          </p>
          <p>Archived records from the earlier app require separate review by the project owner.</p>
          {user ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void remove()
              }}
            >
              <label>
                Type DELETE to remove {user.email}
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
                {busy ? 'Deleting…' : 'Permanently delete'}
              </button>
            </form>
          ) : (
            <p>
              <Link to="/signin">Sign in</Link>, then choose Privacy and Delete account and data on your
              dashboard.
            </p>
          )}
        </>
      )}
      {!busy && <Link to={user ? '/dashboard' : '/signin'}>Back to Duewise</Link>}
    </main>
  )
}
