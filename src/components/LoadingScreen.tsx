import { LogoMark } from './Brand'

/** Full-screen loading state with the HouseMates logo mark. */
export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="center-screen" aria-busy="true">
      <div>
        <LogoMark className="lmk" />
        <small>{label}</small>
      </div>
    </div>
  )
}
