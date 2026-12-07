import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../../lib/supabase'
import { friendlyAuthError } from '../../lib/authErrors'
import { PasswordField } from '../../components/Field'
import { LoadingScreen } from '../../components/LoadingScreen'
import { useAuth } from '../../app/auth'
import { AuthPage, FormError, Spacer } from './AuthLayout'

/** What the reset email link brought with it, read once when the page opens. */
function readLink() {
  const query = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return {
    // Our email template links here with ?token_hash=…&type=recovery. The code is only used when they press Save,
    // so mail apps that open links to scan them can't use it up first, and it works in any browser.
    tokenHash: query.get('type') === 'recovery' ? query.get('token_hash') : null,
    // Supabase sends people back with #error_description=… when a link is old or already used
    linkError: hash.get('error_description') ?? query.get('error_description'),
  }
}

/** Opened from the reset email. They pick a new password, then they're signed in. */
export function ResetPasswordPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [link] = useState(readLink)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  // set once the link's code is used, so a retry (say, after a too-weak password) doesn't use it twice
  const [verified, setVerified] = useState(false)

  if (auth.loading && !link.tokenHash) return <LoadingScreen />

  // Either the link carries a code we use on Save, or Supabase already signed them in from it.
  const canReset = !expired && (link.tokenHash !== null || (auth.session !== null && !link.linkError))

  if (!canReset) {
    return (
      <AuthPage title="Link expired" subtitle="This reset link is old or has already been used. Reset links work once, for one hour.">
        <Spacer />
        <Link to="/forgot-password" className="btn">
          Send a new link
        </Link>
      </AuthPage>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError('Use at least 8 characters for your password.')
    if (password !== confirm) return setError('The two passwords don’t match.')
    setBusy(true)
    if (link.tokenHash && !verified) {
      const { error: linkError } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: 'recovery' })
      if (linkError) {
        setBusy(false)
        return setExpired(true)
      }
      setVerified(true)
    }
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setError(friendlyAuthError(error))
    navigate('/', { replace: true })
  }

  return (
    <AuthPage title="Choose a new password" subtitle="Pick something you haven’t used here before.">
      <form onSubmit={onSubmit} noValidate style={{ display: 'contents' }}>
        <PasswordField label="New password" placeholder="New password, 8+ characters" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordField label="Repeat new password" placeholder="Repeat new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <FormError message={error} />
        <Spacer />
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </AuthPage>
  )
}
