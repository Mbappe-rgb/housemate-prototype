import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../../components/Avatar'
import { Icon } from '../../../components/Icon'
import { useToast } from '../../../components/Toast'
import { balanceWith } from '../../../lib/bills'
import { monthName, yearMonth } from '../../../lib/dates'
import { formatMoney } from '../../../lib/money'
import { useHouse } from '../../house/house'
import { useAppUI } from '../ui'

/** "Bankole, Ola, Dave and you" */
function memberLine(others: string[]) {
  if (!others.length) return 'Just you so far'
  return `${others.join(', ')} and you`
}

/** Household: a profile-style page for everyone who lives here. */
export function HouseholdScreen() {
  const house = useHouse()
  const ui = useAppUI()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const me = house.me.id
  const count = house.members.length
  const thisMonth = house.today.slice(0, 7)
  const dueThisMonth = house.bills.filter((b) => b.dueDate.startsWith(thisMonth)).reduce((sum, b) => sum + b.totalCents, 0)

  return (
    <div className="v2">
      <div className="hero2 hhero">
        <div className="hrow">
          <Link to=".." className="cbtn" aria-label="Back to Home">
            <Icon name="left" size={20} />
          </Link>
          <span className="hht">Household</span>
          <button type="button" className="cbtn" onClick={() => toast('Editing the household comes next')} aria-label="Edit household">
            <Icon name="edit" size={18} />
          </button>
        </div>
      </div>

      <div className="sh2 hsheet">
        <span className="hav" aria-hidden="true">
          🏠
        </span>
        <h1 className="hname">{house.household.name}</h1>
        <small className="hcount">
          {count} {count === 1 ? 'member' : 'members'}
        </small>

        {house.isAdmin && house.joinRequests.length > 0 && (
          <button type="button" className="notice" onClick={ui.openNotifications}>
            <Icon name="household" size={20} />
            <span>
              {house.joinRequests.length === 1 ? `${house.joinRequests[0].name} wants` : `${house.joinRequests.length} people want`} to join
            </span>
            <Icon name="right" size={18} />
          </button>
        )}

        <div className="wrow hbill">
          <div>
            <b>Household bills</b>
            <small>Due this {monthName(yearMonth(house.today).month)}</small>
          </div>
          <b className="hsum">{formatMoney(Math.round(dueThisMonth / 100) * 100)}</b>
        </div>

        <div className="wcard">
          <button type="button" className="mtog" onClick={() => setOpen(!open)} aria-expanded={open}>
            <span className="avs">
              {house.members.slice(0, 4).map((m) => (
                <Avatar key={m.id} name={m.name} hue={m.hue} size={30} />
              ))}
            </span>
            <span className="mtx">{memberLine(house.members.filter((m) => m.id !== me).map((m) => m.name))}</span>
            <span className={`chv ${open ? 'rot' : ''}`} aria-hidden="true">
              <Icon name="down" size={18} />
            </span>
          </button>
          {open &&
            house.members.map((m) => {
              const isMe = m.id === me
              const net = balanceWith(house.bills, me, m.id)
              const chip = net > 0 ? ['ok', `Owes you ${formatMoney(net)}`] : net < 0 ? ['w', `You owe ${formatMoney(-net)}`] : ['', 'Settled']
              return (
                <button key={m.id} type="button" className="mr2" onClick={() => (isMe ? ui.openEditProfile() : ui.openMember(m.id))} aria-label={isMe ? 'Your account' : `${m.name}, ${chip[1]}`}>
                  <Avatar name={m.name} hue={m.hue} size={40} />
                  <span className="mn">
                    <b>
                      {m.name}
                      {isMe && <em className="tg">You</em>}
                      {m.role === 'owner' && <em className="tg ok">Admin</em>}
                    </b>
                    <small>{isMe ? 'Your account' : m.etransfer || 'No e-transfer details yet'}</small>
                  </span>
                  {!isMe && <em className={`tg ${chip[0]}`}>{chip[1]}</em>}
                </button>
              )
            })}
        </div>

        <div className="lbl">
          <Icon name="bill" size={16} />
          Other
        </div>
        {(
          [
            ['📄', 'Reports', ui.openReports],
            ['🔗', 'Invite people', ui.openInvite],
            ['🚪', 'Leave household', ui.confirmLeave],
          ] as const
        ).map(([emoji, label, act]) => (
          <button key={label} type="button" className="wrow" onClick={act}>
            <span className="wem" aria-hidden="true">
              {emoji}
            </span>
            <b>{label}</b>
            <Icon name="right" size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}
