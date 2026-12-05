import { useState } from 'react'
import { Avatar } from '../../../components/Avatar'
import { Icon, type IconName } from '../../../components/Icon'
import { FullPage } from '../../../components/FullPage'
import { noticeDay, noticeGroup, noticeText, noticeTime } from '../../../lib/notices'
import { memberById, useHouse, type JoinRequest, type Notice } from '../../house/house'
import { useAppUI } from '../ui'

function RequestRow({ request }: { request: JoinRequest }) {
  const house = useHouse()
  const [busy, setBusy] = useState<'approve' | 'decline' | null>(null)
  const decide = async (approve: boolean) => {
    setBusy(approve ? 'approve' : 'decline')
    await house.actions.decideRequest(request.id, approve)
    setBusy(null)
  }
  return (
    <div className="card2">
      <div className="mr2" style={{ padding: 4 }}>
        <Avatar name={request.name} hue={request.hue} size={40} />
        <span className="mn">
          <b>{request.name} wants to join</b>
          {request.email && <small>{request.email}</small>}
        </span>
      </div>
      <div className="two" style={{ marginTop: 10 }}>
        <button type="button" className="btn sec" disabled={!!busy} onClick={() => void decide(false)}>
          {busy === 'decline' ? 'Declining…' : 'Decline'}
        </button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => void decide(true)}>
          {busy === 'approve' ? 'Approving…' : 'Approve'}
        </button>
      </div>
    </div>
  )
}

type Filter = 'all' | 'activity' | 'reminders' | 'requests'

const KIND_ICON: Record<Notice['kind'], IconName> = {
  share_sent: 'send',
  share_paid: 'check',
  provider_paid: 'receipt',
  bill_added: 'bill',
  chore_added: 'chore',
  chore_assigned: 'chore',
  chore_done: 'check',
  member_joined: 'household',
  member_left: 'household',
  bill_reminder: 'bell',
  bill_due: 'clock',
  chore_due: 'clock',
}

function NoticeRow({ notice }: { notice: Notice }) {
  const house = useHouse()
  const ui = useAppUI()
  const from = notice.fromId ? memberById(house, notice.fromId) : undefined
  const { title, body } = noticeText(notice, from?.name ?? null, house.household.name)
  const bill = notice.billId ? house.bills.find((b) => b.id === notice.billId) : undefined
  const chore = notice.choreId ? house.chores.find((c) => c.id === notice.choreId) : undefined
  return (
    <button
      type="button"
      className={`ntc ${notice.read ? '' : 'new'}`}
      onClick={() => {
        if (!notice.read) house.actions.markRead(notice.id)
        if (bill) ui.openBill(bill.id)
        else if (chore) ui.openChore(chore.id)
      }}
    >
      <span className="nic" aria-hidden="true">
        {notice.data.emoji ? notice.data.emoji : <Icon name={KIND_ICON[notice.kind]} size={20} />}
      </span>
      <span className="ntx">
        <b>{title}</b>
        <span>{body}</span>
        <small>{noticeTime(notice.createdAt)}</small>
      </span>
      {!notice.read && <i className="ndot" aria-label="Unread" />}
    </button>
  )
}

/** The bell: every household activity, reminders, and requests to join (admin). */
export function NotificationsPage({ onClose }: { onClose: () => void }) {
  const house = useHouse()
  const { notifications, joinRequests } = house
  const [filter, setFilter] = useState<Filter>('all')

  const unread = (g: 'activity' | 'reminders') => notifications.filter((n) => !n.read && noticeGroup(n) === g).length
  const filters: [Filter, string, number][] = [
    ['all', 'All', 0],
    ['activity', 'Activity', unread('activity')],
    ['reminders', 'Reminders', unread('reminders')],
    ['requests', 'Requests', joinRequests.length],
  ]
  const shown =
    filter === 'requests'
      ? []
      : notifications.filter((n) => filter === 'all' || noticeGroup(n) === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const showRequests = (filter === 'all' || filter === 'requests') && joinRequests.length > 0
  const anyUnread = notifications.some((n) => !n.read)
  const days = (['Today', 'Yesterday', 'Earlier'] as const)
    .map((day) => [day, shown.filter((n) => noticeDay(n.createdAt) === day)] as const)
    .filter(([, list]) => list.length > 0)

  const emptyText: Record<Filter, string> = {
    all: 'Household activity, reminders and requests to join show up here.',
    activity: 'Payments, new bills, chores and housemates show up here.',
    reminders: 'Bills and chores that are due, and reminders from housemates, show up here.',
    requests: house.isAdmin ? 'People who ask to join show up here for you to approve.' : 'Only the admin sees requests to join.',
  }

  return (
    <FullPage title="Notifications" subtitle={house.household.name} onBack={onClose} slide>
      <div className="nfl" role="tablist" aria-label="Show">
        {filters.map(([key, label, count]) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key} className={filter === key ? 'on' : ''} onClick={() => setFilter(key)}>
            {label}
            {count > 0 && ` (${count})`}
          </button>
        ))}
      </div>
      {filter !== 'requests' && anyUnread && (
        <div className="nmk">
          <button type="button" className="lk2b" onClick={house.actions.markAllRead}>
            Mark all as read
          </button>
        </div>
      )}

      {showRequests && (
        <>
          <div className="nday">Requests to join</div>
          <small className="hint" style={{ margin: '0 2px 10px' }}>
            Only approve people you live with.
          </small>
          {joinRequests.map((r) => (
            <RequestRow key={r.id} request={r} />
          ))}
        </>
      )}

      {days.map(([day, list]) => (
        <div key={day}>
          <div className="nday">{day}</div>
          {list.map((n) => (
            <NoticeRow key={n.id} notice={n} />
          ))}
        </div>
      ))}

      {!showRequests && days.length === 0 && (
        <div className="empty2">
          <Icon name="bell" size={30} />
          <b>Nothing here yet</b>
          <small>{emptyText[filter]}</small>
        </div>
      )}
    </FullPage>
  )
}
