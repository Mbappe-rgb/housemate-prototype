import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Segmented } from '../../components/Segmented'
import { useToast } from '../../components/Toast'
import { copyText } from '../../lib/clipboard'
import { useHouse } from '../house/house'
import { formatCode, inviteLink } from './inviteFormat'
import { QrCode } from './QrCode'
import { sendInviteEmails } from './sendInviteEmails'

type Tab = 'email' | 'link' | 'qr'

type InvitePanelProps = {
  token: string | null
  householdName: string
  /** shown instead of the panel when there's no active invite */
  emptyMessage?: string
  onReset?: () => void
  resetting?: boolean
}

/** Email / Link / QR tabs. All three share one invite token. */
export function InvitePanelView({ token, householdName, emptyMessage, onReset, resetting }: InvitePanelProps) {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('link')
  const [email, setEmail] = useState('')
  const [emails, setEmails] = useState<string[]>([])
  const [sending, setSending] = useState(false)

  if (!token) return <p className="hint">{emptyMessage ?? 'Invites aren’t available right now.'}</p>

  const link = inviteLink(token)
  const code = formatCode(token)
  const message = `Join ${householdName} on HouseMates to split bills and chores: ${link}`

  const addEmail = () => {
    const e = email.trim()
    if (!/^\S+@\S+\.\S+$/.test(e)) {
      if (e) toast('Check that email address')
      return
    }
    if (!emails.includes(e)) setEmails([...emails, e])
    setEmail('')
  }

  // HouseMates emails each person their own invite (no email app needed)
  const send = async () => {
    setSending(true)
    const ok = await sendInviteEmails(emails, toast)
    setSending(false)
    if (ok) setEmails([])
  }

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${householdName}`, text: message, url: link })
        return
      } catch {
        // cancelled or unsupported: fall back to copying
      }
    }
    copyText(link, toast, 'invite link')
  }

  return (
    <>
      <Segmented
        label="Invite by"
        options={[
          ['email', 'Email'],
          ['link', 'Link'],
          ['qr', 'QR code'],
        ]}
        value={tab}
        onChange={setTab}
        className="no-top"
      />

      {tab === 'email' && (
        <>
          <div className="two">
            <input
              className="fld"
              type="email"
              inputMode="email"
              placeholder="name@email.com"
              aria-label="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addEmail()
              }}
            />
            <button type="button" className="btn addb" onClick={addEmail}>
              Add
            </button>
          </div>
          <div className="ecs">
            {emails.length ? (
              emails.map((e) => (
                <span key={e} className="ec">
                  {e}
                  <button type="button" aria-label={`Remove ${e}`} onClick={() => setEmails(emails.filter((x) => x !== e))}>
                    <Icon name="close" size={14} />
                  </button>
                </span>
              ))
            ) : (
              <small className="hint">Add the emails of the people you live with. We’ll email each of them an invite.</small>
            )}
          </div>
          {emails.length > 0 && (
            <button type="button" className="btn" style={{ marginTop: 12 }} disabled={sending || emails.length > 10} onClick={() => void send()}>
              {sending ? 'Sending…' : emails.length > 10 ? 'Up to 10 at a time' : `Email ${emails.length} ${emails.length > 1 ? 'people' : 'person'}`}
            </button>
          )}
        </>
      )}

      {tab === 'link' && (
        <>
          <div className="card2">
            <small className="hint" style={{ margin: 0 }}>
              Invite link
            </small>
            <div className="mono">{link.replace(/^https?:\/\//, '')}</div>
            <div className="two" style={{ marginTop: 12 }}>
              <button type="button" className="btn" onClick={() => copyText(link, toast, 'invite link')}>
                Copy link
              </button>
              <button type="button" className="btn sec" onClick={() => void share()}>
                Share
              </button>
            </div>
          </div>
          <small className="hint" style={{ margin: '10px 4px' }}>
            Anyone with this link can ask to join. You approve each request.{' '}
            {onReset && (
              <button type="button" className="lk2b" onClick={onReset} disabled={resetting}>
                {resetting ? 'Resetting…' : 'Reset link'}
              </button>
            )}
          </small>
        </>
      )}

      {tab === 'qr' && (
        <>
          <QrCode text={link} label={`QR code to join ${householdName}`} />
          <p style={{ textAlign: 'center', margin: '12px 0', color: 'var(--mute)', fontSize: 15 }}>
            Housemates scan this with their phone camera to join.
          </p>
          <div className="card2 icode">
            <div>
              <small>Or enter this code</small>
              <div className="mono">{code}</div>
            </div>
            <button type="button" className="tg lnk" onClick={() => copyText(code, toast)}>
              Copy
            </button>
          </div>
        </>
      )}
    </>
  )
}

/** Invite panel for the current household. Only the admin can reset the link. */
export function InvitePanel() {
  const house = useHouse()
  const [resetting, setResetting] = useState(false)
  return (
    <InvitePanelView
      token={house.inviteCode}
      householdName={house.household.name}
      emptyMessage="We couldn’t load your invite link. Leave this screen and come back to try again."
      resetting={resetting}
      onReset={
        house.isAdmin
          ? async () => {
              setResetting(true)
              await house.actions.resetInvite()
              setResetting(false)
            }
          : undefined
      }
    />
  )
}
