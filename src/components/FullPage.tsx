import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

type FullPageProps = {
  title: string
  subtitle?: string
  onBack: () => void
  /** button on the right of the title */
  action?: ReactNode
  /** centre the title (Reports) */
  centered?: boolean
  /** slide in from the right, and out to the right on Back or a swipe right (Notifications) */
  slide?: boolean
  children: ReactNode
  /** buttons pinned to the bottom */
  footer?: ReactNode
}

const OUT_MS = 260

/** Full-page pattern: back button and title, a scrolling body, and a pinned footer. Covers the nav. */
export function FullPage({ title, subtitle, onBack, action, centered, slide, children, footer }: FullPageProps) {
  const ref = useRef<HTMLElement>(null)
  const [leaving, setLeaving] = useState(false)
  const back = useRef(onBack)
  useEffect(() => {
    back.current = onBack
  }, [onBack])

  const leave = () => {
    if (!slide) return onBack()
    setLeaving(true)
    window.setTimeout(() => back.current(), OUT_MS)
  }

  // Swipe right to go back (sliding pages only)
  useEffect(() => {
    const page = ref.current
    if (!slide || !page) return
    let x0 = 0
    let y0 = 0
    let dx = 0
    let dragging: boolean | null = null
    const start = (e: TouchEvent) => {
      x0 = e.touches[0].clientX
      y0 = e.touches[0].clientY
      dx = 0
      dragging = null
    }
    const move = (e: TouchEvent) => {
      const mx = e.touches[0].clientX - x0
      const my = e.touches[0].clientY - y0
      if (dragging === null && Math.abs(mx) + Math.abs(my) > 8) dragging = mx > 0 && Math.abs(mx) > Math.abs(my)
      if (!dragging) return
      dx = Math.max(0, mx)
      page.style.transition = 'none'
      page.style.transform = `translateX(${dx}px)`
    }
    const end = () => {
      if (!dragging) return
      page.style.transition = `transform ${OUT_MS}ms ease`
      if (dx > 90) {
        page.style.transform = 'translateX(100%)'
        window.setTimeout(() => back.current(), OUT_MS)
      } else page.style.transform = ''
      dragging = null
    }
    page.addEventListener('touchstart', start, { passive: true })
    page.addEventListener('touchmove', move, { passive: true })
    page.addEventListener('touchend', end)
    return () => {
      page.removeEventListener('touchstart', start)
      page.removeEventListener('touchmove', move)
      page.removeEventListener('touchend', end)
    }
  }, [slide])

  return (
    <main ref={ref} className={`fp ${slide ? 'slide' : ''} ${leaving ? 'out' : ''}`}>
      <header className={`fph ${centered ? 'ctr' : ''}`}>
        <button type="button" className="ib" onClick={leave} aria-label="Back">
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
