import { useState, type FormEvent } from 'react'
import { deviceLogin, googleEnabled, appleEnabled } from '../../firebase/nativeIdentity'
import { Capacitor } from '@capacitor/core'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CirclePlay,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from 'lucide-react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { backend } from '../../firebase/firebase'
import google from '../../assets/google.svg'
import Brand from './Brand'
import Appearance from './Appearance'

const scenes = [
  ['valley', 'A little reminder.', 'A lot less worry.'],
  ['coast', 'See what’s due', 'at a glance.'],
  ['rail', 'Keep every payment', 'on track.'],
]

function Gallery() {
  const [index, setIndex] = useState(0)
  const [image, first, second] = scenes[index]
  return (
    <aside className="gallery" aria-label="Duewise illustrations" aria-roledescription="carousel">
      <picture>
        <source media="(max-width: 760px)" srcSet="/hills.webp" />
        <img key={image} src={`/${image}.webp`} alt="" />
      </picture>
      <div className="caption">
        <p aria-live="polite">
          {first}
          <br />
          {second}
        </p>
        <div className="gallery-nav">
          <div className="steps">
            {scenes.map(([name], i) => (
              <button
                type="button"
                key={name}
                aria-label={`Show illustration ${i + 1}`}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Previous illustration"
            onClick={() => setIndex((index + scenes.length - 1) % scenes.length)}
          >
            <ArrowLeft />
          </button>
          <button
            type="button"
            aria-label="Next illustration"
            onClick={() => setIndex((index + 1) % scenes.length)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </aside>
  )
}

const copy = {
  signin: ['Welcome back', 'Sign in to manage your payment reminders.', 'Sign in'],
  signup: ['Create account', 'Keep track of bills and upcoming payments.', 'Create account'],
  reset: ['Forgot password?', 'Enter your email to request a password reset link.', 'Send reset link'],
}

export default function AuthPage({ mode }: { mode: keyof typeof copy }) {
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const signup = mode === 'signup'
  const reset = mode === 'reset'
  const [heading, subline, action] = copy[mode]

  async function authenticate(form?: FormData, apple = false) {
    if (!backend) {
      setError('Account access needs Firebase configuration. Try the demo to explore Duewise.')
      return
    }
    const { auth } = backend
    setBusy(true)
    setError('')
    try {
      if (!form) {
        if (Capacitor.isNativePlatform()) await deviceLogin(auth, apple)
        else await signInWithPopup(auth, new GoogleAuthProvider())
        return
      }
      const email = String(form.get('email')).trim()
      const password = String(form.get('password'))
      if (reset) {
        await sendPasswordResetEmail(auth, email)
        setSent(true)
      } else if (signup) {
        const name = String(form.get('name')).trim()
        if (!name) return setError('Enter your name.')
        const { user } = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(user, { displayName: name })
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
    } catch (err) {
      const code = err instanceof FirebaseError || (err instanceof Error && 'code' in err) ? String(err.code) : ''
      if (!form && code === 'GOOGLE_CANCELLED') return
      if (!form && code === 'GOOGLE_NO_ACCOUNT')
        return setError('Add a Google account in Android settings, then try again.')
      if (!form && code === 'GOOGLE_UNAVAILABLE')
        return setError('Check that Google Play services is up to date, or sign in with email.')
      if (reset && ['auth/user-not-found', 'auth/user-disabled'].includes(code)) setSent(true)
      else if (code === 'auth/too-many-requests')
        setError('Too many attempts. Wait a few minutes and try again.')
      else if (code === 'auth/network-request-failed')
        setError('Check your internet connection and try again.')
      else if (!form) {
        if (err instanceof Error && err.message === 'Sign-in cancelled') return
        setError(
          Capacitor.isNativePlatform()
            ? 'Sign-in didn’t finish. Try again.'
            : 'Google sign-in didn’t finish. Allow pop-ups and try again.',
        )
      } else if (reset) setError('Couldn’t request a reset link. Check your email address and try again.')
      else if (signup)
        setError(
          'Couldn’t create an account. Try a stronger password or sign in to an existing account.',
        )
      else setError('Couldn’t sign in. Check your email and password and try again.')
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void authenticate(new FormData(event.currentTarget))
  }

  return (
    <main className="auth">
      <Gallery />
      <section className="access">
        <Link to="/demo" className="try">
          <CirclePlay size={17} /> Try demo
        </Link>
        <div className="auth-panel">
          <Brand />
          <h1>{sent ? 'Check your email' : heading}</h1>
          <p className="subtitle">
            {sent
              ? 'If an account matches that address, you’ll receive a link to reset your password.'
              : subline}
          </p>
          {!sent && (
            <>
              <form onSubmit={submit}>
                {signup && (
                  <label>
                    Full name
                    <span className="field">
                      <UserRound />
                      <input
                        name="name"
                        placeholder="Your name"
                        autoComplete="name"
                        required
                        maxLength={80}
                      />
                    </span>
                  </label>
                )}
                <label>
                  Email address
                  <span className="field">
                    <Mail />
                    <input
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      maxLength={254}
                    />
                  </span>
                </label>
                {!reset && (
                  <div>
                    <div className="password-row">
                      <label htmlFor="password">Password</label>
                      {!signup && <Link to="/resetpassword">Forgot password?</Link>}
                    </div>
                    <div className="field">
                      <LockKeyhole />
                      <input
                        id="password"
                        name="password"
                        type={show ? 'text' : 'password'}
                        autoComplete={signup ? 'new-password' : 'current-password'}
                        placeholder={signup ? 'At least 8 characters' : 'Enter your password'}
                        minLength={signup ? 8 : undefined}
                        required
                      />
                      <button
                        className="icon"
                        type="button"
                        aria-label={show ? 'Hide password' : 'Show password'}
                        onClick={() => setShow(!show)}
                      >
                        {show ? <EyeOff /> : <Eye />}
                      </button>
                    </div>
                  </div>
                )}
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
                <button className="primary" disabled={busy}>
                  {busy ? 'Please wait…' : action} <ArrowRight />
                </button>
              </form>
              {!reset && (googleEnabled || appleEnabled) && (
                <>
                  <div className="divider">or</div>
                  {appleEnabled && (
                    <button
                      className="primary apple-login"
                      disabled={busy}
                      onClick={() => authenticate(undefined, true)}
                    >
                      <span aria-hidden="true"></span> Sign in with Apple
                    </button>
                  )}
                  {googleEnabled && (
                    <button className="secondary google" disabled={busy} onClick={() => authenticate()}>
                      <img src={google} width="21" height="21" alt="" />
                      Continue with Google
                    </button>
                  )}
                </>
              )}
            </>
          )}
          <p className="switch">
            {reset ? (
              <Link to="/signin">Back to sign in</Link>
            ) : signup ? (
              <>
                Already have an account? <Link to="/signin">Sign in</Link>
              </>
            ) : (
              <>
                Don’t have an account? <Link to="/signup">Create account</Link>
              </>
            )}
          </p>
          <div className="auth-footer">
            <Link className="privacy-link" to="/privacy">Privacy</Link>
            <Appearance compact />
          </div>
        </div>
      </section>
    </main>
  )
}
