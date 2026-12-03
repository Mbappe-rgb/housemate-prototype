import { useState } from 'react'
import { Segmented } from '../../../components/Segmented'
import { Sheet } from '../../../components/Sheet'
import { DatePicker } from '../../../components/DatePicker'
import { addDays } from '../../../lib/dates'
import { parseMoney } from '../../../lib/money'
import { useHouse } from '../../house/house'
import { BILL_CATEGORIES, BILL_EMOJIS } from '../../house/demoData'
import { EmojiPicker } from './EmojiPicker'
import { SplitEditor } from './SplitEditor'
import { splitAmounts, splitIsValid, type SplitState } from './split'

export function AddBillSheet({ onClose }: { onClose: () => void }) {
  const house = useHouse()
  const [type, setType] = useState<'monthly' | 'none'>('monthly')
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Other')
  const [emoji, setEmoji] = useState('🧾')
  const [split, setSplit] = useState<SplitState>({ mode: 'equal', inputs: {} })
  const [payerId, setPayerId] = useState(house.me.id)
  const [dueDate, setDueDate] = useState(addDays(house.today, 7))

  const total = parseMoney(amount)
  const totalOk = total !== null && total > 0
  const valid = name.trim().length > 0 && totalOk && splitIsValid(split, house.members, total) && dueDate >= house.today
  const payerName = payerId === house.me.id ? 'you' : (house.members.find((m) => m.id === payerId)?.name ?? '')

  return (
    <Sheet label="Add a bill" onClose={onClose}>
      <div className="top">
        <div>
          <b className="lg">Add a bill</b>
          <small>Your housemates see it right away</small>
        </div>
      </div>
      <Segmented
        label="Bill type"
        options={[
          ['monthly', 'Recurring'],
          ['none', 'One time'],
        ]}
        value={type}
        onChange={setType}
        className="mt"
      />

      <h4>Bill name and total</h4>
      <div className="two">
        <input className="fld" placeholder="e.g. Hydro" aria-label="Bill name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <input
          className="fld amt2"
          inputMode="decimal"
          placeholder="$ total"
          aria-label="Total amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      {amount && !totalOk && <small className="err">Enter an amount like 120 or 120.50.</small>}

      <h4>Category</h4>
      <select
        className="fld sel"
        aria-label="Category"
        value={category}
        onChange={(e) => {
          setCategory(e.target.value)
          setEmoji(BILL_CATEGORIES.find((c) => c[0] === e.target.value)?.[1] ?? emoji)
        }}
      >
        {BILL_CATEGORIES.map(([c, e]) => (
          <option key={c} value={c}>
            {e} {c}
          </option>
        ))}
      </select>

      <h4>Emoji</h4>
      <EmojiPicker value={emoji} options={BILL_EMOJIS} onChange={setEmoji} />

      <h4>Split</h4>
      {/* Split style and the amounts: one card, separated inside */}
      <div className="fgrp">
        <SplitEditor state={split} onChange={setSplit} members={house.members} meId={house.me.id} totalCents={totalOk ? total : null} />
      </div>

      {/* Who pays: its own card, apart from the split */}
      <div className="fgrp fsep">
        <div>
          <label className="fpick">
            <span>Who pays the bill</span>
            <select className="fld sel" value={payerId} onChange={(e) => setPayerId(e.target.value)}>
              {house.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id === house.me.id ? `Me (${m.name})` : m.name}
                </option>
              ))}
            </select>
          </label>
          <small className="hint fnote">Everyone else pays {payerName} back.</small>
        </div>
      </div>

      <h4>Due date</h4>
      <DatePicker value={dueDate} onChange={setDueDate} today={house.today} min={house.today} max={addDays(house.today, 366)} />
      {type === 'monthly' && <small className="hint">Repeats on this day every month.</small>}

      <button
        type="button"
        className="btn"
        style={{ marginTop: 18 }}
        disabled={!valid}
        onClick={() => {
          house.actions.addBill({
            name: name.trim(),
            category,
            emoji,
            totalCents: total!,
            dueDate,
            payerId,
            recurrence: type,
            splitMode: split.mode,
            amounts: splitAmounts(split, house.members) as Record<string, number>,
          })
          onClose()
        }}
      >
        Add bill
      </button>
      <button type="button" className="lk" onClick={onClose}>
        Cancel
      </button>
    </Sheet>
  )
}
