import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/providers/authContext'
import { isSupportedLanguage, LANGUAGES } from '../../localization'
import { useTheme } from '../../theme'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { SessionList } from '../../settings/ui/SessionsPage'
import { MfaSettings } from '../../settings/ui/MfaSettings'
import styles from './AdminWorkflow.module.css'
import ui from './Admin.module.css'

export function AdminSettingsPage() {
  const { user } = useAuth()
  const { theme, setTheme } = useTheme()
  const { language, setLanguage, text: t } = useWorkspaceText()
  const modes = [
    ['dark', t('Dark Mode', 'Темна')],
    ['light', t('Light Mode', 'Світла')],
    ['system', t('System Default', 'Системна')],
  ] as const
  return <div className={styles.grid}>
    <div className={styles.stack}>
      <section className={styles.panel}>
        <h2>{t('Administrator profile', 'Профіль адміністратора')}</h2>
        <dl className={styles.details}>
          <dt>{t('Full name', 'Ім’я та прізвище')}</dt><dd>{user?.displayName}</dd>
          <dt>{t('Email address', 'Електронна пошта')}</dt><dd>{user?.email}</dd>
          <dt>{t('Role', 'Роль')}</dt><dd>{t('Administrator', 'Адміністратор')}</dd>
        </dl>
      </section>
      <section className={styles.panel}>
        <h2>{t('Appearance & preferences', 'Вигляд та налаштування')}</h2>
        <div className={ui.modes} role="group" aria-label={t('Theme', 'Тема')}>
          {modes.map(([mode, title]) => <button key={mode} type="button" aria-pressed={theme === mode}
            onClick={() => setTheme(mode)}>{title}</button>)}
        </div>
        <label className={styles.field}>{t('Interface language', 'Мова інтерфейсу')}
          <select className={ui.language} value={language} onChange={event => {
            if (isSupportedLanguage(event.target.value)) setLanguage(event.target.value)
          }}>
            {LANGUAGES.map(item => <option key={item.reduction} value={item.reduction}>{item.nativeName}</option>)}
          </select>
        </label>
      </section>
      <section className={styles.panel + ' ' + ui.sessions}><SessionList admin/></section>
    </div>
    <aside className={styles.stack}>
      <section className={styles.panel + ' ' + ui.security}>
        <h2>{t('Security', 'Безпека')}</h2>
        <Link className={styles.link} to="/auth/change-password">{t('Change password', 'Змінити пароль')}</Link>
        <MfaSettings embedded/>
      </section>
    </aside>
  </div>
}
