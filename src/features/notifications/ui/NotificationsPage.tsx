import { useState } from 'react'
import { useAuth } from '../../auth/providers/authContext'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import { bankingError } from '../../banking/utils/banking.js'
import ui from '../../workspace/ui/Workspace.module.css'
import styles from './Notifications.module.css'
interface Notification { id: string; title: string; body: string; createdAt: string; isRead: boolean }
export function NotificationsPage() {
  const { request } = useAuth()
  const { text: t, locale } = useWorkspaceText()
  const { state, reload } = useResource<Notification[]>('/api/notifications')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = t('Notifications', 'Сповіщення')
  return <WorkspaceLayout section="notifications" title={title} homeBreadcrumb
    subtitle={t('Updates about your account and recent activity.', 'Оновлення щодо твого рахунку й останніх операцій.')}>
    <Feedback error={error}/>
    {state.status === 'loading' ? <div className={ui.panel} role="status">{t('Loading…', 'Завантаження…')}</div> : state.status === 'error' ? <><Feedback error={state.error}/><button className={ui.button} onClick={reload}>{t('Retry', 'Повторити')}</button></> : <section className={`${ui.panel} ${styles.list}`} aria-label={title}>
      {!state.data.length && <p className={styles.empty}>{t('You’re all caught up. New notifications will appear here.', 'Нових сповіщень немає. Вони з’являться тут.')}</p>}
      {state.data.map(note => <article key={note.id}><div className={styles.message}><h2>{note.title}</h2><p>{note.body}</p><time dateTime={note.createdAt}>{new Date(note.createdAt).toLocaleString(locale)}</time></div>
        {!note.isRead && <button type="button" disabled={busy} className={`${ui.button} ${styles.markRead}`} onClick={async () => { setBusy(true); setError(''); try { await request('/api/notifications/' + note.id + '/read', { method: 'POST' }); reload() } catch (e) { setError(bankingError(e)) } finally { setBusy(false) } }}>{t('Mark as read', 'Прочитано')}</button>}
      </article>)}
    </section>}
  </WorkspaceLayout>
}
