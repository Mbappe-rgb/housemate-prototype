import { useState } from 'react'
import { FullPage } from '../../../components/FullPage'
import { Icon } from '../../../components/Icon'
import { useToast } from '../../../components/Toast'
import { useGoBack } from '../../../app/useGoBack'
import { copyText } from '../../../lib/clipboard'
import { useHouse } from '../../house/house'
import { formatCode, inviteLink } from '../../invites/inviteFormat'
import { QrCode } from '../../invites/QrCode'

const EMAIL = /^\S+@\S+\.\S+$/

/** Invite people: QR code, invite code, and emails. One main action: Copy invite, or Send invite(s). */
export function InvitePage() {
  const house = useHouse()
  const toast = useToast()
  const goBack = useGoBack('../household')
  const [email, setEmail] = useState('')
  const [emails, setEmails] = useState<string[]>([])
  const [resetting, setResetting] = useState(false)
  const [busy, setBusy] = useState(false)
  const token = house.inviteCode

  if (!token) {
    return (
      <FullPage title="Invite people" onBack={goBack}>
        <p className="hint">We couldn’t load your invite link. Go back and try again.</p>
      </FullPage>
    )
  }

  const name = house.household.name
  const link = inviteLink(token)
  const code = formatCode(token)
  const message = `Join ${name} on HouseMates to split bills and chores: ${link}`
  const typed = email.trim()
  // What Send would email: the added ones, plus a valid address still in the field
  const recipients = EMAIL.test(typed) && !emails.includes(typed) ? [...emails, typed] : emails
  const sending = emails.length > 0 || typed.length > 0

  const add = () => {
    if (!EMAIL.test(typed)) return toast('Check that email address')
    setEmails(recipients)
    setEmail('')
  }

  // HouseMates emails each person their own single-use invite
  const send = async () => {
    if (typed && !EMAIL.test(typed)) return toast('Check that email address')
    if (recipients.length > 10) return toast('Send up to 10 invites at a time')
    setEmails(recipients)
    setEmail('')
    setBusy(true)
    const ok = await house.actions.sendInvites(recipients)
    setBusy(false)
    if (ok) setEmails([])
  }

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${name}`, text: message, url: link })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return // they closed the share sheet
      }
    }
    copyText(link, toast, 'invite link')
  }

  return (
    <FullPage
      title="Invite people"
      onBack={goBack}
      footer={
        <>
          <button type="button" className="btn" disabled={busy} onClick={sending ? () => void send() : () => copyText(message, toast, 'invite')}>
            {busy ? 'Sending…' : !sending ? 'Copy invite' : recipients.length > 1 ? 'Send invites' : 'Send invite'}
          </button>
          <button type="button" className="lk" onClick={() => void share()}>
            Share link
          </button>
        </>
      }
    >
      <p className="ivt">
        Scan this code to join <b>{name}</b>
      </p>
      <QrCode text={link} label={`QR code to join ${name}`} />
      <div className="card2 icode">
        <div>
          <small>Invite code</small>
          <div className="mono">{code}</div>
        </div>
        <button type="button" className="cpi" onClick={() => copyText(code, toast)} aria-label="Copy invite code">
          <Icon name="copy" size={18} />
        </button>
      </div>
      <div className="orl">or invite by email</div>
      {/* The Invite button lives inside the field: a handshake until something is typed, then a black button */}
      <div className={`ivf ${typed ? 'on' : ''}`}>
        <input
          className="fld"
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="name@email.com"
          aria-label="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && typed && add()}
        />
        <button type="button" className="ivb" onClick={add} disabled={!typed} aria-label="Invite this email">
          <Icon name="handshake" size={20} />
          <span>Invite</span>
        </button>
      </div>
      {emails.length > 0 && (
        <div className="ecs">
          {emails.map((e) => (
            <span key={e} className="ec">
              {e}
              <button type="button" aria-label={`Remove ${e}`} onClick={() => setEmails(emails.filter((x) => x !== e))}>
                <Icon name="close" size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      <small className="hint" style={{ textAlign: 'center', marginTop: 14 }}>
        {house.isAdmin ? 'You approve everyone who asks to join.' : 'The admin approves everyone who asks to join.'}{' '}
        {house.isAdmin && (
          <button
            type="button"
            className="lk2b"
            disabled={resetting}
            onClick={async () => {
              setResetting(true)
              await house.actions.resetInvite()
              setResetting(false)
            }}
          >
            {resetting ? 'Resetting…' : 'Reset link'}
          </button>
        )}
      </small>
    </FullPage>
  )
}
