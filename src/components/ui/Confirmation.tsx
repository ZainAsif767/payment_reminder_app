import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { sendEmailVerification, type User } from 'firebase/auth'
import { deleteDoc, doc, onSnapshot, setDoc, Timestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/database'
import type { Payment } from '../../payments'
import { money, remaining } from '../../money'

import { Pending } from './Loading'
import type { Invite } from '../../invitations'

function useConfirmationAction() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function act(
    action: () => Promise<void>,
    success = '',
    error = 'Couldn’t complete this. Check your connection or reopen this bill.',
  ) {
    setBusy(true)
    setMessage('')
    try {
      await action()
      setMessage(success)
    } catch {
      setMessage(error)
    } finally {
      setBusy(false)
    }
  }
  return { busy, message, act }
}

export function InviteControl({ uid, item, invite }: { uid: string; item: Payment; invite?: Invite }) {
  const { busy, message, act } = useConfirmationAction()
  const ref = doc(db!, 'confirmations', uid, 'bills', item.id)
  const base =
    import.meta.env.VITE_PUBLIC_URL ||
    (Capacitor.isNativePlatform() ? 'https://payment-reminder-app.vercel.app' : window.location.origin)
  const link = base + '/?confirm=' + encodeURIComponent(uid + '/' + item.id)
  return (
    <details open={invite?.state === 'sent'}>
      <summary>Shared confirmation {invite && '· ' + invite.state}</summary>
      {invite ? (
        <>
          <p>
            {invite.email} · {invite.expires.toDate().toLocaleDateString()} expiry
          </p>
          {invite.state === 'sent' && (
            <p>Marked sent. Record only what you received, or ask them to check again.</p>
          )}
          <footer>
            {invite.state === 'sent' && (
              <button disabled={busy} onClick={() => act(() => updateDoc(ref, { state: 'disputed' }))}>
                Report mismatch
              </button>
            )}
            <button
              disabled={busy}
              className="secondary"
              onClick={() => act(() => deleteDoc(ref), 'Access revoked')}
            >
              Revoke
            </button>
            {invite.expires.toMillis() > Date.now() && (
              <button
                disabled={busy}
                className="primary"
                onClick={() => act(() => navigator.clipboard.writeText(link), 'Link copied')}
              >
                Copy link
              </button>
            )}
          </footer>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const email = String(new FormData(e.currentTarget).get('email')).trim().toLowerCase()
            void act(() =>
              setDoc(ref, {
                email,
                state: 'open',
                expires: Timestamp.fromMillis(Date.now() + 6 * 86400000),
                title: item.title,
                currency: item.currency,
                amount: remaining(item),
              }),
            )
          }}
        >
          <small>
            Share only the title, remaining amount and status for six days. The recipient must sign in
            with this verified email. You send the link.
          </small>
          <label>
            Recipient email
            <span className="field">
              <input name="email" required type="email" maxLength={254} />
            </span>
          </label>
          <button disabled={busy} className="secondary">
            Create private link
          </button>
        </form>
      )}
      {busy && <Pending>Updating shared confirmation…</Pending>}
      {message && <p role="status">{message}</p>}
    </details>
  )
}

export function Incoming({ user }: { user: User }) {
  const [target, setTarget] = useState(() => sessionStorage.getItem('duewise.invite'))
  const [invite, setInvite] = useState<Invite | null>()
  const { busy, message, act } = useConfirmationAction()
  useEffect(() => {
    if (!target || !user.emailVerified) return
    const [owner, id] = target.split('/')
    return onSnapshot(
      doc(db!, 'confirmations', owner, 'bills', id),
      (snap) => {
        setInvite(snap.exists() ? (snap.data() as Invite) : null)
      },
      () => setInvite(null),
    )
  }, [target, user.emailVerified])

  if (!target) return null
  const [owner, id] = target.split('/')
  return (
    <section className="decisions">
      <h2>Shared bill</h2>
      {!user.emailVerified ? (
        <button
          disabled={busy}
          onClick={() =>
            act(
              () => sendEmailVerification(user),
              'Verify your email and sign in again.',
              'Couldn’t send verification. Try again later.',
            )
          }
        >
          Verify my email to view
        </button>
      ) : invite === undefined ? (
        <Pending>Loading shared bill…</Pending>
      ) : !invite || invite.expires.toMillis() <= Date.now() ? (
        <p role="alert">This link expired, was revoked or belongs to a different account.</p>
      ) : (
        <>
          <p>
            {invite.title} · {money(invite.amount, invite.currency)} remaining · {invite.state}
          </p>
          {invite.state === 'disputed' && (
            <p>The recipient reported a mismatch. Check the transfer before confirming.</p>
          )}
          {['open', 'disputed'].includes(invite.state) && owner !== user.uid && (
            <button
              disabled={busy}
              onClick={() =>
                act(
                  () => updateDoc(doc(db!, 'confirmations', owner, 'bills', id), { state: 'sent' }),
                  '',
                  'This confirmation is no longer available.',
                )
              }
            >
              Mark sent
            </button>
          )}
        </>
      )}
      {busy && (
        <Pending>{user.emailVerified ? 'Updating shared bill…' : 'Sending verification…'}</Pending>
      )}
      {message && <p role="status">{message}</p>}
      <button
        onClick={() => {
          sessionStorage.removeItem('duewise.invite')
          setTarget(null)
        }}
      >
        Dismiss
      </button>
    </section>
  )
}
