import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/providers/authContext'
import { bankingError } from '../../banking/utils/banking.js'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { Dialog } from '../../workspace/ui/Dialog'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import ui from '../../workspace/ui/Workspace.module.css'
import action from '../../workspace/ui/WorkspaceAction.module.css'
import styles from './Settings.module.css'

interface Session { id: string; device: string; lastActive: string; current: boolean }

export function SessionList({ admin = false }) {
  const { request } = useAuth()
  const { text: t, locale } = useWorkspaceText()
  const { state, reload } = useResource<Session[]>('/api/auth/sessions')
  const [target, setTarget] = useState<Session | 'others' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const end = async () => {
    if (!target || busy) return
    setBusy(true)
    setError('')
    try {
      if (target === 'others') await request('/api/auth/sessions/sign-out-others', { method: 'POST' })
      else await request('/api/auth/sessions/' + target.id, { method: 'DELETE' })
      setTarget(null)
      reload()
    } catch (e) { setError(bankingError(e)) }
    finally { setBusy(false) }
  }
  const label = target === 'others' ? t('End other sessions', 'Завершити інші сесії') : t('End session', 'Завершити сесію')
  return <>
    <h2>{t('Active sessions', 'Активні сесії')}</h2>
    {state.status === 'loading' && <p role="status">{t('Loading…', 'Завантаження…')}</p>}
    {state.status === 'error' && <><Feedback error={state.error}/><button className={ui.button} onClick={reload}>{t('Retry', 'Спробувати ще')}</button></>}
    {state.status === 'ready' && <>
      <p>{t('Devices with access to your account', 'Пристроїв із доступом до облікового запису')} · {state.data.length}</p>
      {state.data.map(session => <div className={styles.deviceRow} key={session.id}>
        <span className={styles.sessionIcon}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>
        </svg></span>
        <div><strong>{session.device.replace(' · ', t(' on ', ' на '))}</strong>
          <small>{session.current ? t('Current session · Active now', 'Поточна сесія · Активна зараз') :
            t('Last active ', 'Остання активність ') + new Date(session.lastActive).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</small>
        </div>
        {session.current ? <span>{t('This device', 'Цей пристрій')}</span> :
          <button type="button" className={ui.button} onClick={() => setTarget(session)}>{t('End session', 'Завершити сесію')}</button>}
      </div>)}
      <div className={action.actions}>
        <button type="button" className={ui.button + ' ' + action.confirm} disabled={state.data.length < 2} onClick={() => setTarget('others')}>
          {t('End other sessions', 'Завершити інші сесії')}</button>
        {!admin && <Link className={ui.button + ' ' + action.cancel} to="/settings">{t('Back to settings', 'До налаштувань')}</Link>}
      </div>
    </>}
    {target && <Dialog title={label + '?'} onClose={() => { if (!busy) { setTarget(null); setError('') } }}>
      <Feedback error={error}/>
      <p>{target !== 'others' && target.device + '. '}{t('This device will stay signed in.', 'На цьому пристрої сесія залишиться активною.')}</p>
      <button disabled={busy} onClick={() => void end()}>{label}</button>
    </Dialog>}
  </>
}

export function SessionsPage() {
  const { text: t } = useWorkspaceText()
  return <WorkspaceLayout section="settings" homeBreadcrumb title={t('Devices and sessions', 'Пристрої та сесії')}
    subtitle={t('Review where you are signed in and manage access.', 'Перевір, де виконано вхід, і керуй доступом.')}>
    <div className={action.columns}>
      <section className={ui.panel + ' ' + action.form}><SessionList/></section>
      <aside className={ui.panel + ' ' + action.summary}>
        <h2>{t('Recognise every device', 'Перевір усі пристрої')}</h2>
        <p>{t('If a device is unfamiliar, end its session and change your password.', 'Якщо пристрій незнайомий, заверши його сесію та зміни пароль.')}</p>
      </aside>
    </div>
  </WorkspaceLayout>
}
