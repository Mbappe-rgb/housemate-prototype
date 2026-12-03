import { useState } from 'react'
import { Icon } from '../../../components/Icon'

/** One row showing the chosen emoji; the full list opens only when tapped. */
export function EmojiPicker({ value, options, onChange }: { value: string; options: readonly string[]; onChange: (emoji: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="fgrp">
      <button type="button" className="erow" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="eb on" aria-hidden="true">
          {value}
        </span>
        <span className="mn">
          <b>Emoji</b>
          <small>{open ? 'Pick one below' : 'Tap to change'}</small>
        </span>
        <span className={`chv ${open ? 'rot' : ''}`} aria-hidden="true">
          <Icon name="down" size={18} />
        </span>
      </button>
      {open && (
        <div className="ems" role="radiogroup" aria-label="Emoji">
          {options.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={value === e}
              aria-label={`Emoji ${e}`}
              className={`eb ${value === e ? 'on' : ''}`}
              onClick={() => {
                onChange(e)
                setOpen(false)
              }}
            >
              {e}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
