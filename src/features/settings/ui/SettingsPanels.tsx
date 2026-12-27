import { Link } from 'react-router-dom'
import type { AuthUser } from '../../auth/types'
import { LANGUAGES } from '../../localization'
import { useTheme } from '../../theme'
import type { Theme } from '../../theme/types'
import type { WorkspaceText } from '../../workspace/model/useWorkspaceText'
import { flentaId, initialsOf } from '../../workspace/ui/WorkspaceLayout'
import { Icon } from '../../workspace/ui/Icon'
import styles from './Settings.module.css'
import { currencyNames, type AccountSettings } from '../model/accountSettings'
import { ProfileAvatar } from '../../workspace/ui/ProfileAvatar'

export const PROFILE_FORM_ID = 'settings-profile-form'

interface KycStatus { status?: string; canAccess?: boolean }

/** The backend stores one display name; the design edits it as first and last name. */
export function splitName(displayName: string) {
  const [first = '', ...rest] = displayName.trim().split(/\s+/)
  return { first, last: rest.join(' ') }
}

export function PersonalInfoPanel({ user, settings, text: { text: t }, busy, onSave }: { user: AuthUser; settings: AccountSettings | null; text: WorkspaceText; busy: boolean; onSave: (displayName: string, phone: string) => void }) {
  const name = splitName(user.displayName)
  return <section className={styles.personal}>
    <h2 className={styles.title}>{t('Personal information', 'Особисті дані')}</h2>
    <div className={styles.identity}>
      <span className={styles.photo}><ProfileAvatar initials={initialsOf(user.displayName)}/></span>
      <div className={styles.identityText}><strong>{user.displayName}</strong><small>FLENTA ID · {flentaId(user.id)}</small></div>
      <Link className={styles.smallButton} to="/settings/photo">{t('Change photo', 'Змінити фото')}</Link>
    </div>
    <form id={PROFILE_FORM_ID} key={`${user.displayName}:${settings?.phone ?? ''}`} onSubmit={event => {
      event.preventDefault(); const data = new FormData(event.currentTarget)
      onSave(`${String(data.get('firstName') || '').trim()} ${String(data.get('lastName') || '').trim()}`.trim(), String(data.get('phone') || '').trim())
    }}>
      <fieldset className={styles.fields} disabled={busy}>
        <label className={styles.field}>{t('First name', 'Ім’я')}<input name="firstName" autoComplete="given-name" defaultValue={name.first} maxLength={60} required/></label>
        <label className={styles.field}>{t('Last name', 'Прізвище')}<input name="lastName" autoComplete="family-name" defaultValue={name.last} maxLength={60}/></label>
        <label className={styles.field}>{t('Email address', 'Електронна пошта')}<input value={user.email || ''} readOnly aria-readonly="true"/></label>
        <label className={styles.field}>{t('Phone number', 'Номер телефону')}<input name="phone" type="tel" autoComplete="tel" maxLength={16} placeholder="+380…" defaultValue={settings?.phone ?? ''} disabled={!settings} readOnly={user.phoneConfirmed}/></label>

      </fieldset>
    </form>
  </section>
}

function kycChip(status: KycStatus | null, t: WorkspaceText['text']) {
  if (status?.canAccess) return <span className={`${styles.chip} ${styles.chipVerified}`}>{t('Verified', 'Підтверджено')}</span>
  if (status && ['InProgress', 'PendingReview'].includes(status.status || '')) return <span className={`${styles.chip} ${styles.chipReview}`}>{t('In review', 'На перевірці')}</span>
  return <span className={`${styles.chip} ${styles.chipMissing}`}>{t('Not verified', 'Не підтверджено')}</span>
}

export function SecurityPanel({ kyc, factors, text: { text: t } }: { kyc: KycStatus | null; factors: boolean | null; text: WorkspaceText }) {
  return <section className={styles.security}>
    <h2 className={styles.title}>{t('Security', 'Безпека')}</h2>
    <p className={styles.subtitle}>{t('Keep your account protected.', 'Захисти свій обліковий запис.')}</p>
    <div className={`${styles.securityRow} ${styles.passwordRow}`}>
      <div><strong className={styles.strong14}>{t('Password', 'Пароль')}</strong><small>{t('Use a unique password for Flenta', 'Використовуй унікальний пароль для Flenta')}</small></div>
      <Link className={styles.change} to="/settings/password">{t('Change', 'Змінити')}</Link>
    </div>
    <Link className={`${styles.securityRow} ${styles.twoFactorRow}`} to="/settings/two-factor">
      <span><strong className={styles.strong13}>{t('Two-factor authentication', 'Двофакторна автентифікація')}</strong><small>{factors === null ? '…' : factors ? t('An extra layer of protection', 'Додатковий рівень захисту') : t('Off · turn on extra protection', 'Вимкнено · увімкни додатковий захист')}</small></span>
      <span className={styles.toggle} data-on={factors === true} aria-hidden="true"/>
    </Link>
    <Link className={`${styles.securityRow} ${styles.verificationRow}`} to="/settings/verification">
      <span><strong className={styles.strong14}>{t('Account verification', 'Підтвердження особи')}</strong><small>{kyc?.canAccess ? t('Your identity is verified', 'Твою особу підтверджено') : t('Complete verification', 'Пройти перевірку')}</small></span>
      {kycChip(kyc, t)}
    </Link>
  </section>
}

interface PreferencesProps { settings: AccountSettings | null; busy: boolean; text: WorkspaceText; onNotifications: (value: boolean) => void }

export function PreferencesPanel({ settings, busy, text: { text: t, language }, onNotifications }: PreferencesProps) {
  const { theme, setTheme } = useTheme()
  const themes: [Theme, string][] = [['dark', t('Dark', 'Темна')], ['light', t('Light', 'Світла')], ['system', t('System', 'Системна')]]
  const currency = settings?.defaultCurrency
  return <section className={styles.preferences}>
    <h2 className={styles.title}>{t('Preferences', 'Уподобання')}</h2>
    <Link className={`${styles.prefRow} ${styles.languageRow}`} to="/settings/language"><strong>{t('Language', 'Мова')}</strong>
      <span className={styles.prefValue}>{LANGUAGES.find(item => item.reduction === language)?.nativeName}<Icon name="arrow" size={18}/></span></Link>
    <Link className={`${styles.prefRow} ${styles.currencyRow}`} to="/settings/currency"><strong>{t('Default currency', 'Основна валюта')}</strong>
      <span className={`${styles.prefValue} ${styles.prefValueSmall}`}>{currency ? `${currency} · ${currencyNames(t)[currency] ?? ''}` : '…'}<Icon name="arrow" size={18}/></span></Link>
    <div className={`${styles.prefRow} ${styles.notificationsRow}`}>
      <Link to="/settings/notifications"><strong>{t('Transaction notifications', 'Сповіщення про операції')}</strong><small>{t('Stay up to date with your activity', 'Будь у курсі своїх операцій')}</small></Link>
      <button type="button" role="switch" className={styles.toggle} aria-label={t('Transaction notifications', 'Сповіщення про операції')} aria-checked={settings?.transactionNotifications ?? false} data-on={settings?.transactionNotifications ?? false}
        disabled={!settings || busy} onClick={() => onNotifications(!settings?.transactionNotifications)}/>
    </div>
    <label className={`${styles.prefRow} ${styles.themeRow}`}><strong>{t('Interface theme', 'Тема інтерфейсу')}</strong>
      <span className={styles.prefValue}>{themes.find(([mode]) => mode === theme)?.[1]}<Icon name="arrow" size={18}/></span>
      <select className={styles.overlaySelect} aria-label={t('Interface theme', 'Тема інтерфейсу')} value={theme} onChange={event => setTheme(event.target.value as Theme)}>
        {themes.map(([mode, title]) => <option key={mode} value={mode}>{title}</option>)}
      </select>
    </label>
  </section>
}

function describeDevice(agent: string, t: WorkspaceText['text']) {
  const browser = /Electron\//.test(agent) ? 'Flenta Desktop' : /Edg\//.test(agent) ? 'Edge' : /OPR\//.test(agent) ? 'Opera' : /Firefox\//.test(agent) ? 'Firefox' : /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : t('Browser', 'Браузер')
  const system = /Windows/.test(agent) ? 'Windows' : /Mac OS X/.test(agent) ? 'macOS' : /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Linux/.test(agent) ? 'Linux' : ''
  return system ? `${browser} ${t('on', 'на')} ${system}` : browser
}

export function DevicesPanel({ text: { text: t }, signingOut, onSignOut }: { text: WorkspaceText; signingOut: boolean; onSignOut: () => void }) {
  return <section className={styles.devices}>
    <h2 className={styles.title20}>{t('Devices and sessions', 'Пристрої та сесії')}</h2>
    <div className={styles.session}>
      <span className={styles.sessionIcon}><Icon name="settings" size={20}/></span>
      <span><strong>{describeDevice(navigator.userAgent, t)}</strong><small>{t('Current session', 'Поточна сесія')}</small></span>
    </div>
    <p className={styles.active}>●  {t('Active now', 'Активна зараз')}</p>
    <Link className={styles.wideButton} to="/settings/sessions">{t('Manage devices', 'Керувати пристроями')}</Link>
    <button type="button" className={`${styles.wideButton} ${styles.signOut}`} disabled={signingOut} onClick={onSignOut}>{t('Sign out', 'Вийти')}</button>
  </section>
}
