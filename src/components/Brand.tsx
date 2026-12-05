/**
 * The HouseMates logo, drawn from transparent images in /public/brand as a CSS mask,
 * so its colour comes from the theme (--logo) or the page (e.g. white on the intro).
 */
export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`bword ${className}`} role="img" aria-label="HouseMates" />
}

export function LogoMark({ className = '' }: { className?: string }) {
  return <span className={`bmark ${className}`} role="img" aria-label="HouseMates" />
}
