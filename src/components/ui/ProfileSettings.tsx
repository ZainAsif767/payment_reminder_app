import { useState } from 'react'
import type { User } from 'firebase/auth'
import { Link } from 'react-router-dom'
import { Bell, Camera, ChevronRight, LogOut, Pencil, ShieldCheck } from 'lucide-react'
import { googlePhoto, saveProfile, thumbnail, type Profile, type useProfile } from '../../profile'
import type { Payment } from '../../payments'
import Dialog from './Dialog'
import Appearance from './Appearance'
import { Pending } from './Loading'
import './profile.css'

export function Portrait({ user, profile }: { user: User; profile: Profile }) {
  const [broken, setBroken] = useState<string>()
  const source =
    profile.photo === 'google'
      ? googlePhoto(user)
      : profile.photo.startsWith('data:image/jpeg;base64,')
        ? profile.photo
        : undefined
  const names = profile.name.trim().split(/\s+/)
  const initials = [names[0], names.length > 1 ? names[names.length - 1] : '']
    .map((word) => Array.from(word || '')[0])
    .join('')
    .toUpperCase()
  return (
    <span className="portrait" aria-hidden="true">
      {source && broken !== source ? (
        <img src={source} alt="" referrerPolicy="no-referrer" onError={() => setBroken(source)} />
      ) : (
        initials || '?'
      )}
    </span>
  )
}

function EditProfile({ user, profile, back }: { user: User; profile: Profile; back: () => void }) {
  const [name, setName] = useState(profile.name)
  const [photo, setPhoto] = useState(profile.photo)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const google = googlePhoto(user)
  const hasPhoto = photo === 'google' ? !!google : photo !== 'initials'
  async function choose(file: File) {
    setBusy('Preparing photo…')
    setError('')
    try {
      setPhoto(await thumbnail(file))
    } catch {
      setError('Choose a readable JPG, PNG or WebP image up to 10 MB.')
    } finally {
      setBusy('')
    }
  }
  async function save() {
    if (!name.trim()) return setError('Enter a display name.')
    setBusy('Saving…')
    setError('')
    try {
      await saveProfile(user, { name: name.trim(), photo })
      back()
    } catch {
      setError('Couldn’t save your profile. Check your connection and try again.')
      setBusy('')
    }
  }
  return (
    <Dialog title="Edit profile" close={back} busy={!!busy}>
      <form
        className="profile-editor"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <Portrait user={user} profile={{ name, photo }} />
        <div className="photo-options">
          <label>
            <Camera /> {hasPhoto ? 'Change photo' : 'Add photo'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={!!busy}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void choose(file)
              }}
            />
          </label>
          {hasPhoto && (
            <button type="button" disabled={!!busy} onClick={() => setPhoto('initials')}>
              Remove photo
            </button>
          )}
          {google && photo !== 'google' && (
            <button type="button" disabled={!!busy} onClick={() => setPhoto('google')}>
              Use Google photo
            </button>
          )}
        </div>
        <small>JPG, PNG or WebP up to 10 MB. Only the square preview is saved to your account.</small>
        <label>
          Display name
          <span className="field">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={!!busy}
              maxLength={80}
              autoComplete="name"
            />
          </span>
        </label>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        <footer>
          <button className="secondary" type="button" disabled={!!busy} onClick={back}>
            Cancel
          </button>
          <button className="primary" disabled={!!busy}>
            {busy || 'Save profile'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}

type Props = {
  user: User
  account: ReturnType<typeof useProfile>
  items: Payment[] | null
  close: () => void
  reminders: () => void
  logout: () => void
}

export default function ProfileSettings({ user, account, items, close, reminders, logout }: Props) {
  const [editing, setEditing] = useState(false)
  const { profile, loading, failed } = account
  const joined = user.metadata.creationTime
  const methods = user.providerData.map(({ providerId }) =>
    providerId === 'google.com' ? 'Google' : providerId === 'apple.com' ? 'Apple' : 'Email sign-in',
  )
  if (editing) return <EditProfile user={user} profile={profile} back={() => setEditing(false)} />
  return (
    <Dialog title="Profile & settings" close={close}>
      <div className="profile-panel">
        <div className="profile-cover" />
        <div className="profile-tools">
          <Portrait user={user} profile={profile} />
          {loading ? (
            <Pending>Loading profile…</Pending>
          ) : (
            !failed && (
              <button onClick={() => setEditing(true)}>
                <Pencil /> Edit profile
              </button>
            )
          )}
        </div>
        <h3>{profile.name}</h3>
        <div className="profile-email">{user.email}</div>
        <small>
          {methods.join(', ')}
          {joined &&
            ' · Joined ' +
              new Date(joined).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
        </small>
        {failed && (
          <p role="alert" className="error">
            Couldn’t load your profile. Reload to try again.
          </p>
        )}
        {items && (
          <dl className="profile-counts">
            <div>
              <dt>Unpaid bills</dt>
              <dd>{items.filter((p) => !p.person && !p.paid).length}</dd>
            </div>
            <div>
              <dt>Paid bills</dt>
              <dd>{items.filter((p) => !p.person && p.paid).length}</dd>
            </div>
            <div>
              <dt>Open promises</dt>
              <dd>{items.filter((p) => p.person && !p.paid).length}</dd>
            </div>
          </dl>
        )}
        <Appearance />
        <div className="settings-links">
          <button onClick={reminders}>
            <Bell /> Daily reminders <ChevronRight />
          </button>
          <Link to="/privacy">
            <ShieldCheck /> Privacy & account <ChevronRight />
          </Link>
          <button onClick={logout}>
            <LogOut /> Sign out
          </button>
        </div>
      </div>
    </Dialog>
  )
}
