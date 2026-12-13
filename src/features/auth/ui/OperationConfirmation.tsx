import { useCallback, useEffect, useRef, useState } from 'react'
import { Dialog } from '../../workspace/ui/Dialog'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { ApiError, type Challenge } from '../api/httpClient'
import styles from './OperationConfirmation.module.css'

interface Pending {
  challenge: Challenge
  submit: (code: string) => Promise<void>
  reject: (error: unknown) => void
}

export function useOperationConfirmation() {
  const current = useRef<Pending | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const cancel = useCallback(() => {
    current.current?.reject(new ApiError('Confirmation cancelled.', 0, 'otp.cancelled'))
    current.current = null
    setPending(null)
  }, [])
  useEffect(() => () => cancel(), [cancel])

  const confirm = useCallback(<T,>(challenge: Challenge, verify: (code: string) => Promise<T>) =>
    new Promise<T>((resolve, reject) => {
      if (current.current) return reject(new ApiError('Confirmation in progress.', 409, 'otp.busy'))
      const item: Pending = {
        challenge, reject,
        async submit(code) {
          if (current.current !== item) return
          try { resolve(await verify(code)) }
          catch (error) {
            if (error instanceof ApiError && error.code === 'otp.invalid') throw error
            reject(error)
          }
          if (current.current === item) { current.current = null; setPending(null) }
        },
      }
      current.current = item
      setPending(item)
    }), [])

  return { confirm, cancel, dialog: pending && <Confirmation key={pending.challenge.id} item={pending} cancel={cancel}/> }
}

function Confirmation({ item, cancel }: { item: Pending; cancel: () => void }) {
  const { text: t } = useWorkspaceText()
  const { challenge } = item
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [remaining, setRemaining] = useState(challenge.remaining)
  const [time, setTime] = useState(Date.now)
  const seconds = Math.max(0, Math.ceil((Date.parse(challenge.expiresAt) - time) / 1000))
  useEffect(() => {
    const timer = setInterval(() => setTime(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return <Dialog title={t('Confirm operation', 'Підтвердити операцію')} onClose={() => { if (!busy) cancel() }}>
    <p className={styles.demo}>{t('Sandbox code', 'Тестовий код')} <strong>{challenge.demoCode}</strong></p>
    <form onSubmit={async event => {
      event.preventDefault()
      if (busy || !seconds || code.length !== 6) return
      setBusy(true)
      try { await item.submit(code) }
      catch (error) {
        setRemaining(error instanceof ApiError ? error.remaining ?? remaining - 1 : 0)
        setCode('')
      } finally { setBusy(false) }
    }}>
      <fieldset disabled={busy}>
        <label>{t('One-time code', 'Одноразовий код')}
          <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={code} disabled={!seconds} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, ''))}/>
        </label>
        <span>{seconds ? t('Expires in ', 'Діє ще ') + seconds + t(' s', ' с') : t('Expired. Close and retry the operation.', 'Час вийшов. Закрий вікно та повтори операцію.')}</span>
        {remaining < challenge.remaining && <span role="alert">{t('Incorrect code. Attempts left — ', 'Хибний код. Залишилось спроб — ')}{remaining}</span>}
        <div className={styles.actions}>
          <button type="button" onClick={cancel}>{t('Cancel', 'Скасувати')}</button>
          <button type="submit" disabled={!seconds || code.length !== 6}>{t('Confirm', 'Підтвердити')}</button>
        </div>
      </fieldset>
    </form>
  </Dialog>
}
