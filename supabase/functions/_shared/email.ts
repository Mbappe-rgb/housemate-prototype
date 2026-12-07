// Shared by the email Edge Functions: sending through Resend, and the email layouts.
// Secrets (set with `supabase secrets set`, never in code): RESEND_API_KEY, EMAIL_FROM.
// APP_URL is the site the links point to (defaults to the live app).

export const APP_URL = (Deno.env.get('APP_URL') ?? 'https://housemate-prototype.vercel.app').replace(/\/$/, '')

export type Email = {
  to: string
  subject: string
  html: string
  text: string
  headers?: Record<string, string>
}

/** Sends up to 100 emails in one Resend call. Throws with Resend's message if it fails. */
export async function sendBatch(emails: Email[]): Promise<void> {
  if (emails.length === 0) return
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('EMAIL_FROM')
  if (!key || !from) throw new Error('RESEND_API_KEY or EMAIL_FROM is not set')
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(emails.map((e) => ({ from, ...e }))),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`)
}

/** Everything people typed (names, bill names) goes through this before it enters HTML. */
export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/** $120 or $96.40, like the app */
export function money(cents: number, currency = 'CAD'): string {
  const whole = cents % 100 === 0
  const text = (cents / 100).toLocaleString('en-CA', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })
  return currency === 'CAD' || currency === 'USD' ? `$${text}` : `${text} ${currency}`
}

/** "Dec 15" from "2026-12-15" */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

type Layout = {
  /** shown in the inbox list after the subject */
  preview: string
  heading: string
  /** paragraphs, already escaped */
  lines: string[]
  button: { label: string; url: string }
  /** small print, already escaped */
  footer: string
}

/** A plain, light email that reads well in every mail app. Text-only version included. */
export function layout(l: Layout): { html: string; text: string } {
  const html = `<!doctype html><html><body style="margin:0;background:#f7f6ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,sans-serif;color:#171a18">
<span style="display:none;max-height:0;overflow:hidden">${esc(l.preview)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6ef;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;padding:28px 24px">
<tr><td style="padding-bottom:22px"><img src="${APP_URL}/brand/email-wordmark.png" width="140" height="20" alt="HouseMates" style="display:block;border:0;width:140px;height:auto"></td></tr>
<tr><td style="font-size:22px;font-weight:700;line-height:1.3;padding-bottom:12px">${l.heading}</td></tr>
${l.lines.map((p) => `<tr><td style="font-size:16px;line-height:1.5;color:#3d403e;padding-bottom:10px">${p}</td></tr>`).join('')}
<tr><td style="padding:16px 0 4px"><a href="${esc(l.button.url)}" style="display:inline-block;background:#043f1f;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 24px;border-radius:999px">${esc(l.button.label)}</a></td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px"><tr><td style="font-size:12px;line-height:1.5;color:#6b6f6c;padding:16px 8px;text-align:center">${l.footer}</td></tr></table>
</td></tr></table></body></html>`
  const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  const text = [strip(l.heading), '', ...l.lines.map(strip), '', `${l.button.label}: ${l.button.url}`, '', strip(l.footer)].join('\n')
  return { html, text }
}

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}
