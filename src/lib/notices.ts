import { formatMoney } from './money'
import { shortDate, type ISODate } from './dates'
import { REMINDER_KINDS, type Notice } from '../features/house/house'

export type NoticeFilter = 'all' | 'activity' | 'reminders' | 'requests'

export function noticeGroup(n: Notice): 'activity' | 'reminders' {
  return (REMINDER_KINDS as readonly string[]).includes(n.kind) ? 'reminders' : 'activity'
}

/** The bold title and the line under it, from my point of view. */
export function noticeText(n: Notice, fromName: string | null, household: string): { title: string; body: string } {
  const who = fromName ?? n.data.name ?? 'A housemate'
  const what = n.data.title ?? (n.choreId ? 'a chore' : 'a bill')
  const amount = n.data.amount_cents != null ? formatMoney(n.data.amount_cents) : null
  const due = n.data.due_date ? shortDate(n.data.due_date as ISODate) : null
  switch (n.kind) {
    case 'share_sent':
      return { title: 'Payment sent', body: `${who} sent ${amount ?? 'their share'} for ${what}. Confirm it once it arrives.` }
    case 'share_paid':
      return { title: 'Payment confirmed', body: `${who} confirmed your ${amount ? `${amount} ` : ''}payment for ${what}.` }
    case 'provider_paid':
      return { title: 'Bill paid', body: `${who} paid ${amount ? `${amount} ` : ''}to the service provider for ${what}.` }
    case 'bill_added':
      return { title: 'New bill', body: `${who} added ${what}${amount ? `, ${amount}` : ''}${due ? `, due ${due}` : ''}.` }
    case 'chore_added':
      return {
        title: 'New chore',
        body: `${who} added ${what}${n.data.assignee_name ? ` for ${n.data.assignee_name}` : ''}${due ? `, due ${due}` : ''}.`,
      }
    case 'chore_assigned':
      return { title: 'New chore for you', body: `${who} gave you ${what}${due ? `, due ${due}` : ''}.` }
    case 'chore_done':
      return { title: 'Chore done', body: `${who} finished ${what}.` }
    case 'member_joined':
      return { title: 'New housemate', body: `${n.data.name ?? who} joined ${household}.` }
    case 'member_left':
      return { title: 'Housemate left', body: `${n.data.name ?? who} left ${household}.` }
    case 'bill_reminder':
      return { title: 'Payment reminder', body: `${who} reminded you about ${what}${amount ? `. Your share is ${amount}` : ''}.` }
    case 'bill_due':
      return n.data.is_payer
        ? { title: 'Bill due soon', body: `Pay ${amount ?? 'the bill'} to the service provider for ${what}${due ? ` by ${due}` : ''}.` }
        : { title: 'Bill due soon', body: `Your ${amount ? `${amount} ` : ''}share of ${what} is due${due ? ` ${due}` : ' soon'}.` }
    case 'chore_due':
      return { title: 'Chore due today', body: `It’s your turn for ${what}.` }
  }
}

/** "Dec 4, 2026 • 10:00am" in the phone's time zone */
export function noticeTime(iso: string): string {
  const d = new Date(iso)
  const date = d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })
  const time = d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s|\./g, '').toLowerCase()
  return `${date} • ${time}`
}

/** "Today", "Yesterday" or "Earlier", by the phone's calendar day */
export function noticeDay(iso: string, now: Date = new Date()): 'Today' | 'Yesterday' | 'Earlier' {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((day(now) - day(new Date(iso))) / 864e5)
  return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : 'Earlier'
}
