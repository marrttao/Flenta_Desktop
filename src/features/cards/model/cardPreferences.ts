import { useCallback, useSyncExternalStore } from 'react'

export type CardArtwork = 'original' | 'minimal'
export interface CardPreferences { hidden: boolean; artwork: CardArtwork; onlineLimit: number; storeLimit: number }

const defaults: CardPreferences = { hidden: false, artwork: 'original', onlineLimit: 8000, storeLimit: 12000 }
const limit = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
const event = 'flenta-card-preferences'
const cache = new Map<string, { raw: string | null; value: CardPreferences }>()

function read(key: string): CardPreferences {
  let raw: string | null = null
  try { raw = localStorage.getItem(key) } catch { /* Storage is optional. */ }
  const known = cache.get(key)
  if (known && known.raw === raw) return known.value
  let value = defaults
  try {
    const saved = raw ? JSON.parse(raw) as Partial<CardPreferences> : {}
    value = { hidden: saved.hidden === true, artwork: saved.artwork === 'minimal' ? 'minimal' : 'original',
      onlineLimit: limit(saved.onlineLimit, defaults.onlineLimit), storeLimit: limit(saved.storeLimit, defaults.storeLimit) }
  } catch { /* Ignore a damaged value. */ }
  cache.set(key, { raw, value })
  return value
}

function subscribe(listener: () => void) {
  window.addEventListener(event, listener)
  window.addEventListener('storage', listener)
  return () => { window.removeEventListener(event, listener); window.removeEventListener('storage', listener) }
}

/** How a card looks on this device. Nothing here changes the card itself or its payments. */
export function useCardPreferences(userId: string | undefined, cardId: string | undefined) {
  const key = `flenta.card.${userId ?? 'guest'}.${cardId ?? 'none'}`
  const value = useSyncExternalStore(subscribe, () => read(key))
  const save = useCallback((patch: Partial<CardPreferences>) => {
    try { localStorage.setItem(key, JSON.stringify({ ...read(key), ...patch })) } catch { /* Keep the defaults. */ }
    window.dispatchEvent(new Event(event))
  }, [key])
  return { ...value, save }
}
