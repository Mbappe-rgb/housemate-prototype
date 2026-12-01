import type { ReactNode } from 'react'
import { Icon } from './Icon'

type FullPageProps = {
  title: string
  subtitle?: string
  onBack: () => void
  /** button on the right of the title */
  action?: ReactNode
  /** centre the title (Reports) */
  centered?: boolean
  children: ReactNode
  /** buttons pinned to the bottom */
  footer?: ReactNode
}

/** Full-page pattern: back button and title, a scrolling body, and a pinned footer. Covers the nav. */
export function FullPage({ title, subtitle, onBack, action, centered, children, footer }: FullPageProps) {
  return (
    <main className="fp">
      <header className={`fph ${centered ? 'ctr' : ''}`}>
        <button type="button" className="ib" onClick={onBack} aria-label="Back">
          <Icon name="left" size={20} />
        </button>
        <div className="fpt">
          <h1>{title}</h1>
          {subtitle && <small>{subtitle}</small>}
        </div>
        {action ?? (centered ? <span className="hsp" /> : null)}
      </header>
      <div className="fpb">{children}</div>
      {footer && <footer className="fpf">{footer}</footer>}
    </main>
  )
}
