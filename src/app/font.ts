import { useSyncExternalStore } from 'react'

/** Fonts people can pick in Profile. The choice is kept on this phone (no database column needed). */
export const FONTS = [
  ['grotesque', 'Grotesque'],
  ['jakarta', 'Jakarta'],
  ['rounded', 'Rounded'],
] as const

export type Font = (typeof FONTS)[number][0]

const KEY = 'housemate-font'
const listeners = new Set<() => void>()

function read(): Font {
  try {
    const saved = localStorage.getItem(KEY)
    if (FONTS.some(([f]) => f === saved)) return saved as Font
  } catch {
    // storage blocked: use the default
  }
  return 'grotesque'
}

let current = read()

/** Set <html data-font>; the families are in tokens.css. */
export function applyFont() {
  document.documentElement.dataset.font = current
}

export function setFont(font: Font) {
  current = font
  try {
    localStorage.setItem(KEY, font)
  } catch {
    // storage blocked: the choice lasts until the app is closed
  }
  applyFont()
  listeners.forEach((l) => l())
}

export function useFont(): Font {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
  )
}
