import { useEffect, useState } from 'react'
import { useWorkspaceText } from '../model/useWorkspaceText'
import styles from './Workspace.module.css'

declare global {
  interface Window {
    flentaDesktop?: {
      back: () => Promise<boolean>
      forward: () => Promise<boolean>
      onHistory: (listener: (back: boolean, forward: boolean) => void) => () => void
    }
  }
}

export function DesktopHistory() {
  const desktop = window.flentaDesktop
  const { text: t } = useWorkspaceText()
  const [state, setState] = useState({ back: false, forward: false })
  useEffect(() => desktop?.onHistory((back, forward) => setState({ back, forward })), [desktop])
  if (!desktop) return null
  return <div className={styles.historyControls}>
    {(['back', 'forward'] as const).map(direction => {
      const label = direction === 'back' ? t('Back', 'Назад') : t('Forward', 'Вперед')
      return <button key={direction} className={styles.iconButton} title={label} aria-label={label}
        disabled={!state[direction]} onClick={() => void desktop[direction]()}>
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={direction === 'back' ? 'M12 3L6 9L12 15' : 'M6 3L12 9L6 15'}/>
        </svg>
      </button>
    })}
  </div>
}

export function useDesktopShortcuts() {
  useEffect(() => {
    const desktop = window.flentaDesktop
    if (!desktop) return
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || document.querySelector('dialog[open]')) return
      if (event.altKey && event.key === 'ArrowLeft' || event.metaKey && event.key === '[') {
        event.preventDefault()
        void desktop?.back()
      } else if (event.altKey && event.key === 'ArrowRight' || event.metaKey && event.key === ']') {
        event.preventDefault()
        void desktop?.forward()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
}
