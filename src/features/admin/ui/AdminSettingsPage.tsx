import { useState } from 'react'
import { useAuth } from '../../auth/providers/authContext'
import type { AuthUser } from '../../auth/types'
import { readPassword } from '../../auth/components/passwords.js'
import { bankingError } from '../../banking/utils/banking.js'
import { isSupportedLanguage, LANGUAGES } from '../../localization'
import { updateProfile } from '../../profile/api/profileApi.js'
import type { AccountSettings } from '../../settings/model/accountSettings'
import { useMfa } from '../../settings/model/useMfa'
import { useTheme } from '../../theme'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import { AdminToggle } from './AdminDesk'
import styles from './AdminDesk.module.css'

interface Session { id: string; device: string; lastActive: string; current: boolean }

export function AdminSettingsPage() {
  const { user, request, updateUser } = useAuth()
  const { theme, setTheme } = useTheme()
  const { language, setLanguage, text: t, locale } = useWorkspaceText()
  const settings = useResource<AccountSettings>('/api/settings', true)
  const sessions = useResource<Session[]>('/api/auth/sessions')
  const mfa = useMfa()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const saved = settings.state.status === 'ready' ? settings.state.data : null
  const factor = mfa.factors.find(item => item.status === 'verified')
  const others = sessions.state.status === 'ready' && sessions.state.data.some(session => !session.current)
  async function act(task: () => Promise<unknown>, message: string) {
    setBusy(true); setError(''); setNotice('')
    try { await task(); setNotice(message); return true } catch (failure) { setError(bankingError(failure)); return false } finally { setBusy(false) }
  }
  const modes = [['dark', t('Dark Mode', 'Темна')], ['light', t('Light Mode', 'Світла')], ['system', t('System Default', 'Системна')]] as const
  return <div className={`${styles.desk} ${styles.settings}`}>
    <div className={styles.tabs}><span aria-current="page">{t('Profile & Security', 'Профіль і безпека')}</span><span>{t('KYC & Limits', 'KYC і ліміти')}<small>{t('Soon', 'Незабаром')}</small></span><span>{t('System & Alerts', 'Система й сповіщення')}<small>{t('Soon', 'Незабаром')}</small></span></div>
    <Feedback error={error} notice={notice}/>
    <section className={`${styles.panel} ${styles.profile}`}><h2>{t('Admin profile & role', 'Профіль і роль адміністратора')}</h2><p className={styles.muted}>{t('Your operator identity and contact details. Role permissions are managed by the system.', 'Твої дані оператора й контакти. Правами ролі керує система.')}</p>
      <form key={`${user?.displayName}:${saved?.phone ?? ''}`} onSubmit={event => {
        event.preventDefault(); const data = new FormData(event.currentTarget)
        void act(async () => {
          const phone = String(data.get('phone') ?? '').trim()
          updateUser(await updateProfile(request, String(data.get('name') ?? '').trim()) as AuthUser)
          if (saved && phone !== saved.phone) { await request('/api/settings', { method: 'PUT', body: { ...saved, phone } }); settings.reload() }
        }, t('Changes saved.', 'Зміни збережено.'))
      }}>
        <div><div className={styles.identity}><span><FlowIcon name="user-01"/></span><div><strong>{user?.displayName}</strong><span className={styles.muted}>{user?.email}</span></div></div>
          <p className={styles.role}>{t('ROLE · READ ONLY', 'РОЛЬ · ЛИШЕ ПЕРЕГЛЯД')}</p><span className={styles.badge}>{t('Administrator', 'Адміністратор')}</span></div>
        <div><div className={styles.three}>
          <label className={styles.field}>{t('Display name', 'Відображуване ім’я')}<input name="name" required maxLength={100} autoComplete="name" defaultValue={user?.displayName}/></label>
          <label className={styles.field}>{t('Work email', 'Робоча пошта')}<input readOnly value={user?.email ?? ''}/></label>
          <label className={styles.field}>{t('Contact phone', 'Контактний телефон')}<input name="phone" type="tel" maxLength={16} autoComplete="tel" disabled={!saved} defaultValue={saved?.phone ?? ''}/></label></div>
          <div className={styles.save}><button className={styles.primary} disabled={busy}>{t('Save Changes', 'Зберегти зміни')}</button></div></div>
      </form>
    </section>
    <div className={styles.halves}>
      <section className={styles.panel}><div><h2>{t('Security & authentication', 'Безпека та вхід')}</h2><p className={styles.muted}>{t('Protect your account and manage signed-in devices.', 'Захисти обліковий запис і керуй пристроями.')}</p></div>
        <form onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); void act(() => Promise.resolve().then(() => request('/api/auth/password', { method: 'PUT', body: { newPassword: readPassword(data), currentPassword: data.get('currentPassword') } })), t('Password updated.', 'Пароль оновлено.')).then(ok => { if (ok) form.reset() }) }}>
          <label className={styles.field}>{t('Current password', 'Поточний пароль')}<input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required/></label>
          <div className={styles.pair}><label className={styles.field}>{t('New password', 'Новий пароль')}<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
            <label className={styles.field}>{t('Confirm password', 'Підтвердь пароль')}<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label></div>
          <button className={`${styles.outline} ${styles.small}`} disabled={busy}>{t('Update Password', 'Оновити пароль')}</button></form><hr/>
        <Feedback error={mfa.error}/>
        <AdminToggle label={t('Two-Factor Authentication (2FA)', 'Двофакторна автентифікація (2FA)')} description={t('Protect every sign-in with a one-time code.', 'Захисти кожен вхід одноразовим кодом.')} checked={Boolean(factor)} disabled={mfa.loading || mfa.busy} onChange={enable => { if (enable) mfa.enroll(); else if (factor) mfa.askRemove(factor.id) }}/>
        {factor && <span className={styles.badge} data-tone="good">{t('Enabled via Authenticator App', 'Увімкнено через автентифікатор')}</span>}{mfa.dialogs}<hr/>
        <h3>{t('Active Sessions', 'Активні сесії')}</h3>
        {sessions.state.status === 'error' ? <><Feedback error={sessions.state.error}/><button type="button" className={styles.text} onClick={sessions.reload}>{t('Retry', 'Повторити')}</button></> : <div className={styles.sessions}>{sessions.state.status === 'ready' && sessions.state.data.map(session => <div key={session.id} className={styles.session}><FlowIcon name={session.current ? 'monitor-01' : 'browser'} size={24}/>
          <div><strong>{session.device}</strong><span className={styles.muted}>{session.current ? t('Active now', 'Активна зараз') : `${t('Last active', 'Остання активність')} ${new Date(session.lastActive).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}`}</span></div>
          {session.current ? <span className={styles.badge} data-tone="good">{t('Current session', 'Поточна сесія')}</span> : <button type="button" className={styles.text} disabled={busy} onClick={() => void act(() => request('/api/auth/sessions/' + session.id, { method: 'DELETE' }), t('Session ended.', 'Сесію завершено.')).then(ok => { if (ok) sessions.reload() })}>{t('End', 'Завершити')}</button>}</div>)}</div>}
        <button type="button" className={`${styles.outline} ${styles.small} ${styles.bottom}`} disabled={busy || !others} onClick={() => void act(() => request('/api/auth/sessions/sign-out-others', { method: 'POST' }), t('Other sessions ended.', 'Інші сесії завершено.')).then(ok => { if (ok) sessions.reload() })}>{t('Terminate All Other Sessions', 'Завершити всі інші сесії')}</button>
      </section>
      <section className={styles.panel}><div><h2>{t('Appearance & preferences', 'Вигляд і налаштування')}</h2><p className={styles.muted}>{t('Customize your workspace and critical operator alerts.', 'Налаштуй робоче місце й сповіщення оператора.')}</p></div>
        <span className={styles.label}>{t('Interface theme', 'Тема інтерфейсу')}</span>
        <div className={styles.modes} role="group" aria-label={t('Interface theme', 'Тема інтерфейсу')}>{modes.map(([mode, title]) => <button key={mode} type="button" aria-pressed={theme === mode} onClick={() => setTheme(mode)}>{title}</button>)}</div>
        <div className={styles.pair}><label className={styles.field}>{t('Interface Language', 'Мова інтерфейсу')}<select value={language} onChange={event => { if (isSupportedLanguage(event.target.value)) setLanguage(event.target.value) }}>{LANGUAGES.map(item => <option key={item.reduction} value={item.reduction}>{item.nativeName}</option>)}</select></label>
          <label className={styles.field}>{t('Timezone', 'Часовий пояс')}<input readOnly value="UTC"/></label></div><hr/>
        <div><h3>{t('Operator alerts', 'Сповіщення оператора')}</h3><p className={styles.muted}>{t('Stay informed about events that need your attention.', 'Дізнавайся про події, які потребують уваги.')}</p></div>
        <AdminToggle soon checked={false} label={t('New KYC Submission Alerts', 'Нові заявки KYC')} description={t('When a client is ready for manual review.', 'Коли клієнт готовий до ручної перевірки.')}/>
        <AdminToggle soon checked={false} label={t('High-Value Transaction Flags', 'Операції на великі суми')} description={t('When a transaction needs enhanced review.', 'Коли операція потребує додаткової перевірки.')}/>
        <AdminToggle soon checked={false} label={t('System Error Notifications', 'Системні помилки')} description={t('When a service or integration reports an error.', 'Коли сервіс або інтеграція повідомляє про помилку.')}/>
      </section>
    </div>
  </div>
}
