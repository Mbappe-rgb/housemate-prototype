import { Icon } from '../../components/Icon'

// Intro slide art (small mock cards, housemates, emoji) and the privacy shield. Fixed shapes, no user data.

/** A gear outline: n teeth around (cx, cy), with a round hole. */
function gearPath(cx: number, cy: number, R: number, n: number, hole = 0.38): string {
  const r = R * 0.8
  const pts: string[] = []
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 6.2832
    const w = 6.2832 / n
    for (const [t, rr] of [
      [0, r],
      [0.18, R],
      [0.5, R],
      [0.68, r],
    ]) {
      const a = a0 + t * w
      pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`)
    }
  }
  const h = R * hole
  return `M${pts.join('L')}Z M${cx + h},${cy}a${h},${h} 0 1,0 ${-2 * h},0a${h},${h} 0 1,0 ${2 * h},0Z`
}

const Gear = ({ cx, cy, R, n, fill, hole }: { cx: number; cy: number; R: number; n: number; fill: string; hole?: number }) => (
  <path fillRule="evenodd" fill={fill} d={gearPath(cx, cy, R, n, hole)} />
)
/** 1: See what you owe at a glance */
export function OweIllustration() {
  return (
    <div className="ia">
      <div className="ia-tab back">
        <span>💧 Water</span>
        <span>Nov 18</span>
      </div>
      <div className="ia-tab">
        <span>🌐 Internet</span>
        <span>Nov 14</span>
      </div>
      <div className="ia-dark">
        <div>
          <span>🏠</span>
          Weber street
          <Icon name="add" size={20} />
        </div>
        <b>$992.00</b>
        <small>You owe across 4 bills</small>
      </div>
      <div className="ia-row">
        <span className="ia-c">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 7 7 17M7 9v8h8" />
          </svg>
        </span>
        <div>
          <b>Bankole paid you</b>
          <small>Today, 10:24 AM</small>
        </div>
        <em>+$96.40</em>
      </div>
    </div>
  )
}

/** One housemate in a pastel capsule. */
function Person({ x, y, w, h, bg, skin, hair, top, cap }: { x: number; y: number; w: number; h: number; bg: string; skin: string; hair: string; top: string; cap?: string }) {
  const cx = x + w / 2
  const r = w * 0.27
  const cy = y + h - w * 0.66
  const id = `cap-${x}`
  return (
    <>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} rx={w / 2} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={bg} />
        <rect x={cx - r * 1.12} y={cy - r * 1.1} width={r * 2.24} height={r * 2} rx={r} fill={hair} />
        <rect x={cx - r * 0.35} y={cy + r * 0.6} width={r * 0.7} height={r} fill={skin} />
        <ellipse cx={cx} cy={y + h + w * 0.06} rx={w * 0.42} ry={w * 0.34} fill={top} />
        <circle cx={cx} cy={cy} r={r * 0.94} fill={skin} />
        <path d={`M${cx - r} ${cy - r * 0.2}a${r} ${r} 0 0 1 ${r * 2} 0q${-r} ${-r * 0.55} ${-r * 2} 0z`} fill={cap ?? hair} />
        {cap && <rect x={cx - r * 1.2} y={cy - r * 0.42} width={r * 2.4} height={r * 0.26} rx={r * 0.13} fill={cap} />}
        <g fill="none" stroke="#231c1a" strokeWidth={r * 0.09}>
          <circle cx={cx - r * 0.38} cy={cy + r * 0.12} r={r * 0.27} />
          <circle cx={cx + r * 0.38} cy={cy + r * 0.12} r={r * 0.27} />
          <path d={`M${cx - r * 0.11} ${cy + r * 0.1}h${r * 0.22}`} />
        </g>
        <circle cx={cx - r * 0.38} cy={cy + r * 0.14} r={r * 0.08} fill="#231c1a" />
        <circle cx={cx + r * 0.38} cy={cy + r * 0.14} r={r * 0.08} fill="#231c1a" />
        <path d={`M${cx - r * 0.3} ${cy + r * 0.52}q${r * 0.3} ${r * 0.34} ${r * 0.6} 0z`} fill="#fff" />
      </g>
    </>
  )
}

export function SplitIllustration() {
  return (
    <div className="ia">
      <svg className="ia-ppl" viewBox="0 0 240 190">
        <Person x={0} y={26} w={72} h={140} bg="#c9dff5" skin="#f0c8a6" hair="#4a3228" top="#4b6bf0" />
        <Person x={168} y={26} w={72} h={140} bg="#cbe6bd" skin="#f3cdb2" hair="#d98a4e" top="#e8a04a" cap="#d9629d" />
        <Person x={65} y={0} w={110} h={190} bg="#f2d995" skin="#7d5238" hair="#ece9ea" top="#171717" />
      </svg>
      <div className="ia-row">
        <div>
          <small>Pay Ola for Internet</small>
          <b className="lg">$120.00</b>
        </div>
        <span className="ia-c">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </div>
  )
}

const THINGS = [
  ['🧹', '4%', 30, 60],
  ['🏠', '34%', 0, 88],
  ['🪴', '66%', 46, 66],
  ['🧺', '20%', 108, 66],
  ['🍽️', '58%', 122, 56],
] as const

export function ChoresIllustration() {
  return (
    <div className="ia">
      <div className="ia-em">
        {THINGS.map(([emoji, left, top, fontSize]) => (
          <span key={emoji} style={{ left, top, fontSize }}>
            {emoji}
          </span>
        ))}
      </div>
      <div className="ia-row">
        <div>
          <small>Weekly chores</small>
          <b className="lg">4</b> <span>of 6 done</span>
          <span className="ia-bar">
            <i />
          </span>
        </div>
        <span className="ia-c">
          <Icon name="add" size={20} />
        </span>
      </div>
    </div>
  )
}

/** Privacy page: shield with a tick among gears. */
export function PrivacyIllustration() {
  const shield = 'M150 40 226 62v62c0 40-30 68-76 88-46-20-76-48-76-88V62z'
  return (
    <svg viewBox="0 0 300 250" width="100%" aria-hidden="true">
      <Gear cx={92} cy={104} R={50} n={10} fill="#E5995B" hole={0.3} />
      <Gear cx={236} cy={84} R={34} n={9} fill="#E8DEDE" hole={0.3} />
      <Gear cx={60} cy={196} R={26} n={8} fill="#BE9F9F" hole={0.4} />
      <Gear cx={232} cy={184} R={28} n={8} fill="#F3D5BD" hole={0.4} />
      <Gear cx={168} cy={26} R={22} n={8} fill="#F3D5BD" />
      <path d={shield} fill="none" stroke="#1b1b1b" strokeWidth={2} transform="translate(6 6)" />
      <path d={shield} fill="var(--acc)" />
      <path d="m118 124 24 24 42-48" fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
