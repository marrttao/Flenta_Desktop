import { Link } from 'react-router-dom'
import { useWorkspaceText } from '../model/useWorkspaceText'
import { WorkspaceLayout } from './WorkspaceLayout'
import ui from './Workspace.module.css'
import styles from './WorkspaceAction.module.css'

export function WorkspaceCompletion({ message }: { message: string }) {
  const { text: t } = useWorkspaceText()
  return <WorkspaceLayout section="home" title={t('Request submitted', 'Запит надіслано')} homeBreadcrumb>
    <section className={`${ui.panel} ${styles.summary} ${styles.completion}`}>
      <h2>{t('You are all set', 'Усе готово')}</h2>
      <p role="status">{message}</p>
      <div className={styles.actions}>
        <Link className={`${ui.button} ${styles.confirm}`} to="/">{t('Back to dashboard', 'На головну')}</Link>
        <Link className={`${ui.button} ${styles.cancel}`} to="/transactions">{t('View transactions', 'Переглянути операції')}</Link>
      </div>
    </section>
  </WorkspaceLayout>
}
