import { supabase } from '../../lib/supabase'

/**
 * HouseMates emails each address its own single-use, 7-day invite (the send-invite-email function).
 * Shows a toast with the outcome. Resolves true when at least one invite was sent.
 */
export async function sendInviteEmails(emails: string[], toast: (msg: string) => void): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke('send-invite-email', { body: { emails } })
  const res = data as { sent?: number; failed?: { email: string; error: string }[] } | null
  if (error || !res) {
    toast('We couldn’t send the invite. Try again, or share the link instead.')
    return false
  }
  const failed = res.failed ?? []
  const sent = res.sent ?? 0
  if (failed.length > 0) {
    const why = failed[0].error.includes('already_member')
      ? 'is already in your household'
      : failed[0].error.includes('too_many_invites')
        ? 'wasn’t sent: that’s 20 email invites today. Share the link instead'
        : 'didn’t go through'
    toast(`${failed[0].email} ${why}.`)
  } else {
    toast(sent === 1 ? 'Invite sent' : `${sent} invites sent`)
  }
  return sent > 0
}
