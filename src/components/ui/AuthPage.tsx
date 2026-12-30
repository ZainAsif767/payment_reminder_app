import { useState, type FormEvent } from 'react'
import { deviceLogin, googleEnabled, appleEnabled } from '../../firebase/nativeIdentity'
import { Capacitor } from '@capacitor/core'
import { Link } from 'react-router-dom'
import {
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
import Brand, { Byline } from './Brand'
import Almanac from './almanac'
import { auth as copy, links, type AuthMode } from '../../content'
import Appearance from './Appearance'

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const signup = mode === 'signup'
  const reset = mode === 'reset'
  const { heading, accent, subline, action } = sent ? copy.sent : copy[mode]

  async function authenticate(form?: FormData, apple = false) {
    if (!backend) {
      setError(copy.errors.config)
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
        if (!name) return setError(copy.errors.name)
        const { user } = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(user, { displayName: name })
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
    } catch (err) {
      const code = err instanceof FirebaseError || (err instanceof Error && 'code' in err) ? String(err.code) : ''
      if (!form && (code === 'GOOGLE_CANCELLED' || (err instanceof Error && err.message === 'Sign-in cancelled'))) return
      if (!form && code === 'GOOGLE_NO_ACCOUNT') return setError(copy.errors.noAccount)
      if (!form && code === 'GOOGLE_UNAVAILABLE') return setError(copy.errors.unavailable)
      if (reset && ['auth/user-not-found', 'auth/user-disabled'].includes(code)) setSent(true)
      else if (code === 'auth/too-many-requests') setError(copy.errors.attempts)
      else if (code === 'auth/network-request-failed') setError(copy.errors.network)
      else if (!form) setError(Capacitor.isNativePlatform() ? copy.errors.native : copy.errors.google)
      else setError(copy.errors[mode])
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
      <header>
        <Brand byline={false} />
        <Link to={links.demo} className="try">
          <CirclePlay aria-hidden="true" /> {copy.demo}
        </Link>
      </header>
      <section className="auth-panel" data-mode={mode}>
        <div aria-live="polite">
          <h1>{heading}<em className="pencil-em">{accent}</em></h1>
          <p className="subtitle">{subline}</p>
        </div>
        {!sent && (
          <>
            <form onSubmit={submit}>
              {signup && (
                <label>
                  {copy.name}
                  <span className="field">
                    <UserRound />
                    <input
                      name="name"
                      placeholder={copy.namePlaceholder}
                      autoComplete="name"
                      required
                      maxLength={80}
                    />
                  </span>
                </label>
              )}
              <label>
                {copy.email}
                <span className="field">
                  <Mail />
                  <input
                    type="email"
                    name="email"
                    placeholder={copy.emailPlaceholder}
                    autoComplete="email"
                    required
                    maxLength={254}
                  />
                </span>
              </label>
              {!reset && (
                <div>
                  <div className="password-row">
                    <label htmlFor="password">{copy.password}</label>
                    {!signup && <Link to={links.reset}>{copy.forgot}</Link>}
                  </div>
                  <div className="field">
                    <LockKeyhole />
                    <input
                      id="password"
                      name="password"
                      type={show ? 'text' : 'password'}
                      autoComplete={signup ? 'new-password' : 'current-password'}
                      placeholder={signup ? copy.signupPlaceholder : copy.passwordPlaceholder}
                      minLength={signup ? 8 : undefined}
                      required
                    />
                    <button
                      className="icon"
                      type="button"
                      aria-label={show ? copy.hide : copy.show}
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
                {busy ? copy.wait : action} <ArrowRight aria-hidden="true" />
              </button>
            </form>
            {!reset && (googleEnabled || appleEnabled) && (
              <>
                <div className="divider">{copy.or}</div>
                {appleEnabled && (
                  <button
                    className="primary apple"
                    disabled={busy}
                    onClick={() => authenticate(undefined, true)}
                  >
                    <span aria-hidden="true"></span> {copy.apple}
                  </button>
                )}
                {googleEnabled && (
                  <button className="secondary google" disabled={busy} onClick={() => authenticate()}>
                    <img src={google} width="21" height="21" alt="" />
                    {copy.google}
                  </button>
                )}
              </>
            )}
          </>
        )}
        <p className="switch">
          {reset ? (
            <Link to={links.signin}>{copy.back}</Link>
          ) : signup ? (
            <>
              {copy.hasAccount} <Link to={links.signin}>{copy.signin.action}</Link>
            </>
          ) : (
            <>
              {copy.noAccount} <Link to={links.signup}>{copy.signup.action}</Link>
            </>
          )}
        </p>
      </section>
      <footer>
        <Byline />
        <Link to={links.privacy}>{copy.privacy}</Link>
        <Appearance compact />
      </footer>
      <div className="auth-art">
        <Almanac />
      </div>
    </main>
  )
}
