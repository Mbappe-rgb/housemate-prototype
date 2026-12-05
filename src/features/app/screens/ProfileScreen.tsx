import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../../components/Avatar'
import { Icon } from '../../../components/Icon'
import { Segmented } from '../../../components/Segmented'
import { useToast } from '../../../components/Toast'
import { FONTS, setFont, useFont } from '../../../app/font'
import { THEMES, normalizeTheme } from '../../../app/theme'
import { supabase } from '../../../lib/supabase'
import { useHouse } from '../../house/house'
import { useAppUI } from '../ui'

function RowText({ emoji, label, sub }: { emoji: string; label: string; sub: string }) {
  return (
    <>
      <span className="bi" aria-hidden="true">
        {emoji}
      </span>
      <div>
        <b>{label}</b>
        <small>{sub}</small>
      </div>
    </>
  )
}

function Toggle({ on, disabled, onChange, ...text }: { emoji: string; label: string; sub: string; on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className="srow" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}>
      <RowText {...text} />
      <i className={`sw ${on ? 'on' : ''}`} />
    </button>
  )
}

function Choice({ children, ...text }: { emoji: string; label: string; sub: string; children: ReactNode }) {
  return (
    <div className="srow pick">
      <RowText {...text} />
      {children}
    </div>
  )
}

/** Profile: you, your household, settings, log out. */
export function ProfileScreen() {
  const house = useHouse()
  const ui = useAppUI()
  const toast = useToast()
  const font = useFont()
  const { settings } = house
  const save = house.actions.saveSettings
  const count = house.members.length

  return (
    <div className="pfv">
      <h1 className="pft2">Profile</h1>
      <button type="button" className="pcd" onClick={ui.openEditProfile} aria-label="Edit profile">
        <Avatar name={house.me.name} hue={house.me.hue} size={60} />
        <span className="pcn">
          <b>{house.me.name}</b>
          <small>{house.me.email ?? house.me.etransfer ?? 'Add your e-transfer details'}</small>
        </span>
        <Icon name="right" size={16} />
      </button>

      <div className="lbl">Household</div>
      <Link to="../household" className="pcd hhc">
        <span className="hbadge" aria-hidden="true">
          🏠
        </span>
        <span className="pcn">
          <b>{house.household.name}</b>
          <small>
            {count} {count === 1 ? 'member' : 'members'}
          </small>
        </span>
        <Icon name="right" size={16} />
      </Link>

      <div className="lbl">Settings</div>
      <div className="wcard set">
        <Toggle emoji="🔔" label="Notifications" sub="Stay in the loop" on={settings.notifyEnabled} onChange={(v) => save({ notifyEnabled: v })} />
        <Toggle
          emoji="💸"
          label="Bill reminders"
          sub="A gentle nudge 2 days before"
          on={settings.notifyEnabled && settings.notifyBills}
          disabled={!settings.notifyEnabled}
          onChange={(v) => save({ notifyBills: v })}
        />
        <Toggle
          emoji="🧹"
          label="Chore reminders"
          sub="A friendly ping the morning it’s due"
          on={settings.notifyEnabled && settings.notifyChores}
          disabled={!settings.notifyEnabled}
          onChange={(v) => save({ notifyChores: v })}
        />
        <Choice emoji="🎨" label="Theme" sub="Pick your colours">
          <Segmented label="Theme" options={THEMES} value={normalizeTheme(settings.theme)} onChange={(theme) => save({ theme })} />
        </Choice>
        <Choice emoji="🔤" label="Font" sub="Pick how HouseMates reads">
          <Segmented label="Font" options={FONTS} value={font} onChange={setFont} />
        </Choice>
      </div>

      <button
        type="button"
        className="btn logout"
        onClick={() => (house.mode === 'demo' ? toast('This is the demo, there’s no account to log out of') : void supabase.auth.signOut())}
      >
        Log out
      </button>
    </div>
  )
}
