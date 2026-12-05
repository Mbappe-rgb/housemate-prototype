import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { supabase } from '../../lib/supabase'
import { AuthPage, Spacer } from './AuthLayout'

/** Opened from "turn off all emails" in a reminder email. Works without signing in. */
export function UnsubscribePage() {
  const [params] = useSearchParams()
  const token = params.get('t') ?? ''
  const [state, setState] = useState<'working' | 'done' | 'failed'>('working')

  useEffect(() => {
    let live = true
    supabase.rpc('unsubscribe_email', { p_token: token }).then(({ data, error }) => {
      if (live) setState(!error && data === true ? 'done' : 'failed')
    })
    return () => {
      live = false
    }
  }, [token])

  const title = state === 'working' ? 'One moment…' : state === 'done' ? 'Emails turned off' : 'That link didn’t work'
  const subtitle =
    state === 'working'
      ? 'Turning off your HouseMates emails.'
      : state === 'done'
        ? 'You won’t get reminder emails anymore. Turn Notifications back on in Profile whenever you like.'
        : 'Turn emails off in the app instead: Profile → Notifications.'

  return (
    <AuthPage title={title} subtitle={subtitle}>
      <Spacer />
      <Link to="/" className="btn">
        Open HouseMates
      </Link>
    </AuthPage>
  )
}
