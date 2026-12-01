import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../components/Icon'
import { settledCount, type Bill, type Chore } from '../../lib/bills'
import { billView } from '../../lib/billView'
import { shortDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { memberById, nameFor, useHouse } from '../house/house'
import { choreDay, remindedFn } from './billHelpers'
import { useAppUI } from './ui'

/** "Due soon" heading with an optional "See all". */
export function Sec({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="sec">
      <b>{title}</b>
      {action && (
        <button type="button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  )
}

export function Empty({ title, text, icon = 'calendar' }: { title: string; text: string; icon?: IconName }) {
  return (
    <div className="empty2">
      <Icon name={icon} size={30} />
      <b>{title}</b>
      <small>{text}</small>
    </div>
  )
}

/** Bill card (Home, Schedule): title, amount, due date, "n/4 settled", and a status. The whole card opens the bill. */
export function BillCard({ bill }: { bill: Bill }) {
  const house = useHouse()
  const ui = useAppUI()
  const v = billView(bill, house.me.id, house.today, (id) => memberById(house, id)?.name ?? 'a former housemate', remindedFn(house, bill.id))
  const { settled, total } = settledCount(bill)
  const all = settled === total
  return (
    <button type="button" className="bcard" onClick={() => ui.openBill(bill.id)}>
      <span className="bh">
        <span className="bt">
          <span className="bti">
            <span className="be" aria-hidden="true">
              {bill.emoji}
            </span>
            <b>{bill.name}</b>
          </span>
          <small>{v.cardTone === 'late' ? <span className="pd">Past due · {shortDate(bill.dueDate)}</span> : `Due ${shortDate(bill.dueDate)}`}</small>
        </span>
        <b className="bamt">{formatMoney(v.amountCents)}</b>
      </span>
      <span className="bf">
        <span className={`bst ${all ? 'ok' : ''}`}>
          {all && <Icon name="check" size={14} />}
          {all ? 'All settled' : `${settled}/${total} settled`}
        </span>
        {v.pill.kind === 'text' ? (
          <span className="bto">{v.pill.text}</span>
        ) : (
          <span className={`paidchip ${v.pill.kind === 'wait' ? 'wt' : ''}`}>
            <Icon name={v.pill.kind === 'wait' ? 'clock' : 'check'} size={12} />
            {v.pill.text}
          </span>
        )}
      </span>
    </button>
  )
}

export function ChoreCard({ chore }: { chore: Chore }) {
  const house = useHouse()
  const ui = useAppUI()
  const done = !!chore.doneAt
  return (
    <article className={`ccard ${done ? 'dn' : ''}`} onClick={() => ui.openChore(chore.id)}>
      <div className="bt">
        <div className="bti">
          <span className="be" aria-hidden="true">
            {chore.emoji}
          </span>
          <b>{chore.title}</b>
        </div>
        <small>
          {nameFor(house, chore.assigneeId)} • {done ? `Done ${shortDate(chore.dueDate)}` : choreDay(chore.dueDate, house.today)}
          {chore.recurrence !== 'none' && ` • ${chore.recurrence}`}
        </small>
      </div>
      <button
        type="button"
        className={`rb ${done ? 'on' : ''}`}
        aria-label={done ? `Mark ${chore.title} not done` : `Mark ${chore.title} done`}
        aria-pressed={done}
        onClick={(e) => {
          e.stopPropagation()
          if (done) house.actions.reopenChore(chore.id)
          else ui.confirmChore(chore.id)
        }}
      >
        {done && <Icon name="check" size={14} />}
      </button>
    </article>
  )
}

export function Section({ children }: { children: ReactNode }) {
  return <section>{children}</section>
}
