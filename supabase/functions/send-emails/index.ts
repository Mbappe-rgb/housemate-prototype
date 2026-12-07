// The reminder email worker. pg_cron calls it every 5 minutes (and right after someone taps Remind).
// It claims the emails that are due (claim_due_emails decides who gets what, and records each one
// so it goes out once), sends them through Resend, and releases them if sending fails.
// Only callers with the worker secret from the database vault get in.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { APP_URL, esc, json, layout, money, sendBatch, shortDate, type Email } from '../_shared/email.ts'

type Due = {
  id: string
  kind: 'bill_due' | 'chore_due' | 'bill_reminder'
  to: string
  name: string | null
  unsubscribe: string
  data: {
    bill?: string
    chore?: string
    emoji?: string | null
    due_date?: string
    amount_cents?: number
    is_payer?: boolean
    payer_name?: string | null
    currency?: string
    household: string
  }
}

function build(d: Due): Email {
  const x = d.data
  const hi = d.name ? `Hi ${esc(d.name)},` : 'Hi,'
  const off = `${APP_URL}/unsubscribe?t=${d.unsubscribe}`
  const footer = `You get this because reminders are on in HouseMates. <a href="${esc(APP_URL)}/profile" style="color:#7a7d86">Choose which reminders you get</a> or <a href="${esc(off)}" style="color:#7a7d86">turn off all emails</a>.`
  const headers = { 'List-Unsubscribe': `<${off}>` }
  const open = { label: 'Open HouseMates', url: `${APP_URL}/` }
  const icon = x.emoji ? `${x.emoji} ` : ''
  const amount = money(x.amount_cents ?? 0, x.currency)
  const payer = x.payer_name ?? 'the person who paid'

  if (d.kind === 'chore_due') {
    const { html, text } = layout({
      preview: `${x.chore} is due today`,
      heading: `${esc(icon + x.chore)} is due today`,
      lines: [hi, `It’s your turn for <b>${esc(x.chore)}</b> in ${esc(x.household)}. Mark it done in the app when you’re finished.`],
      button: open,
      footer,
    })
    return { to: d.to, subject: `${icon}${x.chore} is due today`, html, text, headers }
  }

  const due = shortDate(x.due_date!)
  if (d.kind === 'bill_reminder') {
    const { html, text } = layout({
      preview: `Your share is ${amount}`,
      heading: `${esc(payer)} sent you a reminder`,
      lines: [hi, `Your share of <b>${esc(icon + x.bill)}</b> is <b>${esc(amount)}</b>, due ${esc(due)}. Send it to ${esc(payer)}, then tap <b>Sent</b> in the app.`],
      button: open,
      footer,
    })
    return { to: d.to, subject: `Reminder: ${icon}${x.bill}, your share is ${amount}`, html, text, headers }
  }

  // bill_due, 2 days before
  const line = x.is_payer
    ? `Pay <b>${esc(amount)}</b> to the service provider for <b>${esc(icon + x.bill)}</b> by ${esc(due)}, then tap <b>Paid</b> in the app.`
    : `Your share of <b>${esc(icon + x.bill)}</b> is <b>${esc(amount)}</b>. Send it to ${esc(payer)} by ${esc(due)}, then tap <b>Sent</b> in the app.`
  const { html, text } = layout({
    preview: `${x.bill} is due ${due}`,
    heading: `${esc(icon + x.bill)} is due in 2 days`,
    lines: [hi, line],
    button: open,
    footer,
  })
  return { to: d.to, subject: `${icon}${x.bill} is due in 2 days`, html, text, headers }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  const { data: ok } = await supabase.rpc('email_worker_ok', { p_secret: req.headers.get('x-worker-secret') ?? '' })
  if (ok !== true) return json({ error: 'forbidden' }, 403)

  const { data, error } = await supabase.rpc('claim_due_emails', { p_limit: 50 })
  if (error) {
    console.error('claim_due_emails', error)
    return json({ error: 'claim_failed' }, 500)
  }
  const due = (data ?? []) as Due[]
  if (due.length === 0) return json({ sent: 0 })

  try {
    await sendBatch(due.map(build))
  } catch (e) {
    console.error('send-emails', e)
    await supabase.rpc('release_emails', { p_ids: due.map((d) => d.id) })
    // Only the database's pg_net call reads this reply (it needs the worker secret), so Resend's reason is safe to
    // include. It shows up in net._http_response, the quickest place to see why emails stopped.
    return json({ error: 'send_failed', detail: String(e instanceof Error ? e.message : e).slice(0, 300) }, 502)
  }
  return json({ sent: due.length })
})
