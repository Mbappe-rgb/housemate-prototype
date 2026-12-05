// Invite people by email (Household → Invite people → Send invite).
// Called by a signed-in member. Each address gets its own single-use, 7-day invite,
// made by create_email_invite() under the caller's own account, so the database's rules apply.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { APP_URL, CORS, esc, json, layout, sendBatch, type Email } from '../_shared/email.ts'

const MAX = 10

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'not_signed_in' }, 401)
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  })

  let emails: string[] = []
  try {
    const body = await req.json()
    emails = Array.isArray(body?.emails) ? body.emails.filter((e: unknown) => typeof e === 'string') : []
  } catch {
    return json({ error: 'bad_request' }, 400)
  }
  emails = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))]
  if (emails.length === 0) return json({ error: 'no_emails' }, 400)
  if (emails.length > MAX) return json({ error: 'too_many' }, 400)

  const outgoing: Email[] = []
  const failed: { email: string; error: string }[] = []
  for (const to of emails) {
    const { data, error } = await supabase.rpc('create_email_invite', { p_email: to })
    if (error) {
      failed.push({ email: to, error: error.message })
      continue
    }
    const { token, household_name, inviter_name } = data as { token: string; household_name: string; inviter_name: string }
    const link = `${APP_URL}/join/${token}`
    const code = token.match(/.{1,4}/g)!.join('-')
    const { html, text } = layout({
      preview: `Split bills and chores with ${household_name}`,
      heading: `${esc(inviter_name)} invited you to ${esc(household_name)}`,
      lines: [
        `HouseMates is where ${esc(household_name)} splits bills and shares chores.`,
        `Tap the button to join. You can also enter the code <b style="font-family:ui-monospace,Menlo,monospace">${esc(code)}</b> in the app.`,
      ],
      button: { label: `Join ${household_name}`, url: link },
      footer: `This invite works once and expires in 7 days. You got it because ${esc(inviter_name)} entered your address in HouseMates. Not expecting it? You can ignore this email.`,
    })
    outgoing.push({ to, subject: `${inviter_name} invited you to ${household_name} on HouseMates`, html, text })
  }

  if (outgoing.length > 0) {
    try {
      await sendBatch(outgoing)
    } catch (e) {
      console.error('send-invite-email', e)
      return json({ error: 'send_failed', sent: 0, failed }, 502)
    }
  }
  return json({ sent: outgoing.length, failed })
})
