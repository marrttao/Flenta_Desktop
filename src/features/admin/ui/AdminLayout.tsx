import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import '../../../assets/fonts/manrope/manrope.css'
import { useAuth } from '../../auth/providers/authContext'
import { useTheme } from '../../theme'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { Icon, LogoMark } from '../../workspace/ui/Icon'
import styles from './Admin.module.css'

export function AdminLayout({ section, children }: { section: 'settings' | 'overview' | 'clients' | 'kyc' | 'transactions' | 'notifications' | 'support'; children: ReactNode }) {
  const { resolvedTheme } = useTheme()
  const { logout } = useAuth()
  const { text: t } = useWorkspaceText()
  const navigate = useNavigate()
  const {pathname}=useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const client = pathname.startsWith('/admin/clients/')
  const [title, description] = client ? [t('Client profile', 'Профіль клієнта'), t('Manage client details, account access and balances.', 'Керуй даними клієнта, доступом і балансами.')] : {
    overview: [t('Overview', 'Огляд'), t('A clear view of your clients and daily activity.', 'Клієнти та щоденна активність в одному місці.')],
    clients: [t('Clients', 'Клієнти'), t('Client information and verification, in one place.', 'Інформація про клієнтів і перевірки в одному місці.')],
    kyc: [t('Manual KYC verification', 'Ручна перевірка KYC'), t('Review identity documents and make a verification decision.', 'Переглянь документи та ухвали рішення щодо перевірки.')],
    transactions: [t('Transaction management', 'Керування операціями'), t('Inspect transactions and track every administrative change.', 'Переглядай операції та відстежуй адміністративні зміни.')],
    notifications: [t('Notifications', 'Сповіщення'), t('Send messages to clients’ Flenta inboxes.', 'Надсилай повідомлення у Flenta клієнтів.')],
    support: [t('Support', 'Підтримка'), t('Answer client requests.', 'Відповідай на звернення клієнтів.')],
    settings: [t('Settings', 'Налаштування'), t('Manage your profile, security and workspace preferences.', 'Керуй профілем, безпекою та налаштуваннями.')],
  }[section]
  const plain = client || section === 'kyc' || section === 'transactions' || section === 'settings'
  async function signOut() {
    if (busy) return
    setBusy(true)
    try { await logout(); navigate('/auth/sign-in', { replace: true }) }
    catch { setError(t('The session ended locally. Server sign-out could not be confirmed.', 'Локальний сеанс завершено. Сервер не підтвердив вихід.')) }
    finally { setBusy(false) }
  }
  return <div className={styles.admin} data-theme={section === "notifications" || section === "support" ? "dark" : resolvedTheme}>
    <aside className={styles.sidebar}>
      <Link to="/admin" className={styles.logo} aria-label="Flenta"><LogoMark/><span>flenta</span></Link>
      <nav aria-label={t('Administration', 'Адміністрування')} className={styles.nav}>
        <Link to="/admin" aria-current={section === 'overview' ? 'page' : undefined}><Icon name="home"/>{t('Overview', 'Огляд')}</Link>
        <Link to="/admin/clients" aria-current={section === 'clients' ? 'page' : undefined}><FlowIcon name="users-01" size={20}/>{t('Clients', 'Клієнти')}</Link>
        <Link to="/admin/kyc" aria-current={section === 'kyc' ? 'page' : undefined}><FlowIcon name="shield-tick" size={20}/>{t('KYC Requests', 'Заявки KYC')}</Link>
        <Link to="/admin/transactions" aria-current={section === 'transactions' ? 'page' : undefined}><FlowIcon name="switch-horizontal-01" size={20}/>{t('Transactions', 'Операції')}</Link>
        <Link to="/admin/notifications" aria-current={section === 'notifications' ? 'page' : undefined}><Icon name="bell"/>{t('Notifications', 'Сповіщення')}</Link>
        <Link to="/admin/support" aria-current={section === 'support' ? 'page' : undefined}><Icon name="help"/>{t('Support inbox', 'Підтримка')}</Link>
        <Link to="/admin/settings" aria-current={section === 'settings' ? 'page' : undefined}><Icon name="gear"/>{t('Settings', 'Налаштування')}</Link>
        <Link to="/">{t('Client workspace', 'Кабінет клієнта')} ↗</Link>
      </nav>
      <span className={styles.administrator}>{t('Administrator', 'Адміністратор')}</span>
    </aside>
    <div className={`${styles.workspace} ${plain ? styles.plain : ''}`}>
      <header className={styles.header}>
        <div><h1>{title}</h1><p>{description}</p></div>
        <button type="button" className={styles.logout} disabled={busy} onClick={() => void signOut()}><FlowIcon name="log-out"/>{t('Log Out', 'Вийти')}</button>
      </header>
      <main className={styles.content}>{error && <p role="alert">{error}</p>}{children}</main>
    </div>
  </div>
}
