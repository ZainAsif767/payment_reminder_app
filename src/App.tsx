import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { clearWidget } from './widget'
import { clearAlerts } from './localAlerts'
import { backend } from './firebase/firebase'
import { appleEnabled, checkAppleAccess } from './firebase/nativeIdentity'
import AuthPage from './components/ui/AuthPage'
import './App.css'

const confirmation = new URLSearchParams(location.search).get('confirm')
if (confirmation && /^[a-zA-Z0-9_-]{1,128}\/[a-zA-Z0-9_-]{1,100}$/.test(confirmation)) {
  try {
    sessionStorage.setItem('duewise.invite', confirmation)
  } catch {
    /* Private browsing may block storage. */
  }
}
const Account = lazy(() => import('./components/ui/Account'))
const Dashboard = lazy(() => import('./components/ui/Dashboard'))
const loading = (
  <main className="loading" role="status">
    Opening Duewise…
  </main>
)

export default function App() {
  const { pathname } = useLocation()
  const [user, setUser] = useState<User | null | undefined>(backend ? undefined : null)
  useEffect(() => {
    // Remove the duplicate token saved by previous releases.
    try {
      localStorage.removeItem('firebaseMessagingToken')
    } catch {
      /* Storage may be disabled. */
    }
    if (backend) return onAuthStateChanged(backend.auth, setUser, () => setUser(null))
  }, [])

  useEffect(() => {
    const auth = backend?.auth
    if (!appleEnabled || !user || !auth) return
    function check() {
      if (auth && !document.hidden) void checkAppleAccess(auth).catch(() => undefined)
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [user])

  useEffect(() => {
    if (user === null) {
      clearWidget()
      void clearAlerts().catch(() => undefined)
    }
  }, [user])
  if (user === undefined) return loading
  const home = (
    <Navigate replace to={user ? '/dashboard' : import.meta.env.MODE === 'demo' ? '/demo' : '/signin'} />
  )
  return (
    <Suspense key={pathname} fallback={loading}>
      <Routes>
        <Route path="/privacy" element={<Account user={user} privacy />} />
        <Route path="/delete-account" element={<Account user={user} />} />
        <Route path="/signin" element={user ? home : <AuthPage key="signin" mode="signin" />} />
        <Route path="/signup" element={user ? home : <AuthPage key="signup" mode="signup" />} />
        <Route path="/resetpassword" element={user ? home : <AuthPage key="reset" mode="reset" />} />
        <Route path="/dashboard" element={user ? <Dashboard key={user.uid} user={user} /> : home} />
        <Route path="/demo" element={user ? home : <Dashboard key="demo" user={null} />} />
        <Route path="*" element={home} />
      </Routes>
    </Suspense>
  )
}
