import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/providers/authContext'
import { bankingError } from '../../banking/utils/banking.js'
import { useKyc } from '../../kyc/components/kycContext'
import { LANGUAGES, isSupportedLanguage } from '../../localization'
import type { IdentityData } from '../../profile/model/identity'
import { passwordChecks, readPassword } from '../../auth/components/passwords.js'
import { useAvatar } from '../../workspace/model/useAvatar'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { SecretInput } from '../../workspace/ui/SecretInput'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import { flentaId, initialsOf } from '../../workspace/ui/WorkspaceLayout'
import { currencyNames, type AccountSettings } from '../model/accountSettings'
import { photoData } from '../model/photo'
import { useMfa } from '../model/useMfa'
import { CancelLink, OptionList, SettingsDetail, SettingsSaved } from './SettingsDetail'
import styles from './SettingsDetail.module.css'

function useSaving() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  async function save(task: () => Promise<unknown>) {
    setBusy(true); setError('')
    try { await task(); setSaved(true) } catch (failure) { setError(bankingError(failure)) } finally { setBusy(false) }
  }
  return { busy, error, saved, save }
}

export function PhotoSettingsPage() {
  const { user, request } = useAuth()
  const { text: t } = useWorkspaceText()
  const current = useAvatar()
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<string | null | undefined>(undefined)
  const [photoError, setPhotoError] = useState('')
  const { busy, error, saved, save } = useSaving()
  const shown = draft === undefined ? current : draft && `data:image/jpeg;base64,${draft}`
  if (saved) return <SettingsSaved rows={[[t('Profile photo', 'Фото профілю'), draft ? t('Updated', 'Оновлено') : t('Removed', 'Видалено')]]}/>
  return <SettingsDetail title={t('Profile photo', 'Фото профілю')} subtitle={t('Choose how you appear across Flenta.', 'Обери, як тебе видно у Flenta.')} heading={t('Your profile photo', 'Твоє фото профілю')}
    aside={[t('Photo guidelines', 'Поради щодо фото'), t('Use a clear photo of yourself. Your profile photo is visible only to you.', 'Обери чітке фото. Фото профілю бачиш лише ти.')]}
    onSubmit={() => void save(async () => { await request('/api/settings/avatar', { method: 'PUT', body: { base64: draft } }); window.dispatchEvent(new Event('flenta-avatar-updated')) })}
    actions={<><button className={styles.primary} disabled={busy || draft === undefined}>{busy ? t('Saving…', 'Зберігаємо…') : t('Save photo', 'Зберегти фото')}</button><CancelLink/>
      {shown && <button type="button" className={styles.secondary} disabled={busy} onClick={() => setDraft(null)}>{t('Remove photo', 'Видалити фото')}</button>}</>}>
    <Feedback error={error || photoError}/>
    <div className={styles.photoRow}><span>{shown ? <img src={shown} alt="" width={144} height={144} style={{ objectFit: 'cover' }}/> : initialsOf(user?.displayName)}</span>
      <div><strong>{user?.displayName}</strong><small>FLENTA ID · {flentaId(user?.id)}</small><small>{draft === undefined ? t('Current profile photo', 'Поточне фото профілю') : t('Not saved yet', 'Ще не збережено')}</small></div></div>
    <div className={styles.upload}><FlowIcon name="upload-cloud-01"/>
      <div><p>{t('Upload a new photo', 'Завантаж нове фото')}</p><p className={styles.note}>{t('Choose a JPG, PNG or WebP image, up to 5 MB.', 'Обери зображення JPG, PNG або WebP до 5 МБ.')}<br/>{t('A square image works best.', 'Найкраще підійде квадратне зображення.')}</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async event => {
          const file = event.target.files?.[0]; event.target.value = ''; setPhotoError('')
          if (file) try { setDraft(await photoData(file)) } catch (failure) { setPhotoError(bankingError(failure)) }
        }}/>
        <button type="button" className={`${styles.secondary} ${styles.choose}`} disabled={busy} onClick={() => input.current?.click()}>{t('Choose image', 'Обрати зображення')}</button></div>
    </div>
  </SettingsDetail>
}

export function PasswordSettingsPage() {
  const { request } = useAuth()
  const { text: t } = useWorkspaceText()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const { busy, error, saved, save } = useSaving()
  if (saved) return <SettingsSaved rows={[[t('Password', 'Пароль'), t('Updated', 'Оновлено')]]}/>
  const checks = passwordChecks(password)
  const requirements: [boolean, string][] = [[checks.length, t('At least 12 characters', 'Щонайменше 12 символів')], [checks.letters, t('Upper and lowercase letters', 'Великі та малі літери')],
    [checks.number, t('At least one number', 'Принаймні одна цифра')], [checks.symbol, t('At least one symbol', 'Принаймні один символ')]]
  return <SettingsDetail title={t('Change password', 'Змінити пароль')} subtitle={t('Keep your account secure with a strong, unique password.', 'Захисти обліковий запис надійним унікальним паролем.')} heading={t('Update your password', 'Онови пароль')}
    aside={[t('A stronger password', 'Надійніший пароль'), t('Use at least 12 characters. Combine upper and lowercase letters, numbers and symbols.', 'Використовуй щонайменше 12 символів. Поєднуй великі й малі літери, цифри та символи.')]}
    onSubmit={() => void save(async () => {
      const data = new FormData(); data.set('password', password); data.set('confirmPassword', confirm)
      await request('/api/auth/password', { method: 'PUT', body: { newPassword: readPassword(data), currentPassword: current } })
    })}
    actions={<><button className={styles.primary} disabled={busy}>{busy ? t('Saving…', 'Зберігаємо…') : t('Update password', 'Оновити пароль')}</button><CancelLink/></>}>
    <Feedback error={error}/>
    <div className={styles.fields}>
      <div className={styles.stack}>
        <SecretInput id="current-password" label={t('Current password', 'Поточний пароль')} autoComplete="current-password" maxLength={128} required value={current} onChange={event => setCurrent(event.target.value)}/>
        <SecretInput id="new-password" label={t('New password', 'Новий пароль')} autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)}/>
        <SecretInput id="confirm-password" label={t('Confirm new password', 'Підтвердь новий пароль')} autoComplete="new-password" minLength={12} maxLength={128} required value={confirm} onChange={event => setConfirm(event.target.value)}/>
      </div>
      <div className={styles.requirements}><strong>{t('Password requirements', 'Поради щодо пароля')}</strong><ul>{requirements.map(([done, label]) => <li key={label} data-done={done}>{label}</li>)}</ul></div>
    </div>
    <div className={styles.passwordNotes}><p className={styles.note}>{t('You will stay signed in on this device.', 'На цьому пристрої ти залишишся в обліковому записі.')}</p>
      <p className={styles.note}>{t('You can end other sessions under Devices and sessions.', 'Інші сесії можна завершити в розділі «Пристрої та сесії».')}</p></div>
  </SettingsDetail>
}

export function TwoFactorSettingsPage() {
  const { text: t } = useWorkspaceText()
  const mfa = useMfa()
  const enabled = mfa.factors.some(factor => factor.status === 'verified')
  return <SettingsDetail title={t('Two-factor authentication', 'Двофакторна автентифікація')} subtitle={t('Manage the extra layer of protection for your account.', 'Керуй додатковим захистом облікового запису.')}
    heading={mfa.loading ? t('Loading…', 'Завантаження…') : enabled ? t('Two-factor authentication is on', 'Двофакторну автентифікацію увімкнено') : t('Two-factor authentication is off', 'Двофакторну автентифікацію вимкнено')}
    aside={[t('Protect every sign-in', 'Захисти кожен вхід'), t('A verification code is required when you sign in. Never share it with anyone.', 'Під час входу потрібен код підтвердження. Нікому його не передавай.')]}
    actions={<><button type="button" className={styles.primary} disabled={mfa.busy || mfa.loading || mfa.factors.length >= 10} onClick={mfa.enroll}>{enabled ? t('Add authenticator', 'Додати автентифікатор') : t('Turn on 2FA', 'Увімкнути 2FA')}</button>
      <Link className={styles.secondary} to="/settings">{t('Back to settings', 'До налаштувань')}</Link></>}>
    <Feedback error={mfa.error}/>
    <div className={styles.statusRow}><FlowIcon name="shield-tick"/><div>
      <strong>{enabled ? t('Your account has an extra layer of security.', 'Твій обліковий запис має додатковий захист.') : t('Add an extra layer of security.', 'Додай ще один рівень захисту.')}</strong>
      <small>{t('Enter a code from your authenticator app at sign-in.', 'Під час входу вводь код із застосунку автентифікатора.')}</small></div></div>
    <h3>{t('Verification method', 'Спосіб підтвердження')}</h3>
    {mfa.factors.map(factor => <div key={factor.id} className={styles.method}><div><strong>{factor.name || t('Authenticator app', 'Застосунок автентифікатора')}</strong><small>{factor.status === 'verified' ? t('Active', 'Активний') : t('Setup not finished', 'Налаштування не завершено')}</small></div>
      <button type="button" className={styles.secondary} disabled={mfa.busy} onClick={() => mfa.askRemove(factor.id)}>{t('Remove', 'Видалити')}</button></div>)}
    {!mfa.loading && !mfa.factors.length && <div className={styles.method}><div><strong>{t('Authenticator app', 'Застосунок автентифікатора')}</strong><small>{t('Not connected yet', 'Ще не під’єднано')}</small></div></div>}
    <p className={styles.text} style={{ marginTop: 32 }}>{t('Keep access to your authenticator app so you can always sign in. Removing the last one reduces your protection.', 'Зберігай доступ до автентифікатора, щоб завжди мати змогу увійти. Видалення останнього послаблює захист.')}</p>
    {mfa.dialogs}
  </SettingsDetail>
}

export function VerificationSettingsPage() {
  const { user } = useAuth()
  const { status } = useKyc()
  const { text: t } = useWorkspaceText()
  const identity = useResource<IdentityData | null>('/api/profile/identity')
  const settings = useResource<AccountSettings>('/api/settings')
  const verified = status?.canAccess === true
  const data = identity.state.status === 'ready' ? identity.state.data : null
  const rows: [string, string][] = [
    [t('Full legal name', 'Повне ім’я за документом'), data?.fullName || '—'], [t('Date of birth', 'Дата народження'), data?.dateOfBirth || '—'], [t('Country', 'Країна'), data?.country || '—'], [t('Tax ID (RNOKPP)', 'РНОКПП'), data?.taxNumber || '—'],
    [t('Email address', 'Електронна пошта'), user?.email || '—'], [t('Phone number', 'Номер телефону'), settings.state.status === 'ready' ? settings.state.data.phone || '—' : '…'],
  ]
  return <SettingsDetail title={t('Account verification', 'Підтвердження особи')} subtitle={t('Review your verified identity and account details.', 'Переглянь підтверджені дані та відомості рахунку.')}
    heading={verified ? t('Your identity is verified', 'Твою особу підтверджено') : t('Your identity is not verified yet', 'Твою особу ще не підтверджено')}
    aside={[t('Your data stays private', 'Твої дані приватні'), t('To correct document details, contact support for a new verification. Your display name does not change them.', 'Щоб виправити дані документа, звернися до підтримки. Відображуване ім’я їх не змінює.')]}
    actions={<>{!verified && <Link className={styles.primary} to="/kyc">{t('Complete verification', 'Пройти перевірку')}</Link>}<Link className={verified ? styles.primary : styles.secondary} to="/settings">{t('Back to settings', 'До налаштувань')}</Link></>}>
    <Feedback error={identity.state.status === 'error' ? identity.state.error : ''}/>
    <div className={styles.statusRow}><FlowIcon name="shield-tick"/><div><strong style={{ fontSize: 20, fontWeight: 600 }}>{verified ? t('Verified account', 'Підтверджений обліковий запис') : t('Verification needed', 'Потрібна перевірка')}</strong>
      <small>{verified ? t('Your identity verification is complete.', 'Перевірку особи завершено.') : t('Complete identity verification to use every feature.', 'Заверши перевірку, щоб користуватися всіма можливостями.')}</small></div></div>
    <dl className={styles.data}>{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
  </SettingsDetail>
}

export function LanguageSettingsPage() {
  const { text: t, language, setLanguage } = useWorkspaceText()
  const [choice, setChoice] = useState<string>(language)
  const [saved, setSaved] = useState(false)
  const english: Record<string, [string, string]> = { en: ['English', 'Англійська'], uk: ['Ukrainian', 'Українська'], de: ['German', 'Німецька'], pl: ['Polish', 'Польська'] }
  const native = (code: string) => LANGUAGES.find(item => item.reduction === code)?.nativeName ?? code
  if (saved) return <SettingsSaved rows={[[t('Language', 'Мова'), native(language)]]}/>
  return <SettingsDetail title={t('Language', 'Мова')} subtitle={t('Choose the language you use in Flenta.', 'Обери мову, якою користуєшся у Flenta.')} heading={t('Interface language', 'Мова інтерфейсу')}
    aside={[t('Your preferred language', 'Твоя мова'), t('This changes the language of the interface. Your account details and payment information stay the same.', 'Це змінює мову інтерфейсу. Дані рахунку й платежів залишаються без змін.')]}
    onSubmit={() => { if (isSupportedLanguage(choice)) { setLanguage(choice); setSaved(true) } }}
    actions={<><button className={styles.primary}>{t('Save preferences', 'Зберегти')}</button><CancelLink/></>}>
    <OptionList name="language" label={t('Interface language', 'Мова інтерфейсу')} value={choice} onChange={setChoice} options={['en', 'uk', 'de', 'pl'].map(code => ({ value: code, title: native(code), description: t(...english[code]) }))}/>
    <p className={styles.note}>{t('Selected:', 'Обрано:')} {native(choice)}. {t('Changes apply after you save.', 'Зміни набудуть чинності після збереження.')}</p>
  </SettingsDetail>
}

/** Loads /api/settings, then edits a copy that is written back with PUT. */
function useAccountSettings() {
  const { request } = useAuth()
  const { state } = useResource<AccountSettings>('/api/settings')
  const [patch, setPatch] = useState<Partial<AccountSettings>>({})
  const saving = useSaving()
  const value = state.status === 'ready' ? { ...state.data, ...patch } : null
  return { ...saving, value, loadError: state.status === 'error' ? state.error : '', change: (next: Partial<AccountSettings>) => setPatch(old => ({ ...old, ...next })),
    submit: () => { if (value) void saving.save(() => request('/api/settings', { method: 'PUT', body: value })) } }
}

export function CurrencySettingsPage() {
  const { text: t } = useWorkspaceText()
  const settings = useAccountSettings()
  const names = currencyNames(t)
  const current = settings.value?.defaultCurrency ?? ''
  if (settings.saved) return <SettingsSaved rows={[[t('Default currency', 'Основна валюта'), `${current} · ${names[current]}`]]}/>
  const options: [string, string, boolean?][] = [['UAH', `₴ · ${t('Ukraine', 'Україна')}`], ['USD', `$ · ${t('United States', 'США')}`], ['EUR', `€ · ${t('European Union', 'Європейський Союз')}`], ['GBP', `£ · ${t('United Kingdom', 'Велика Британія')}`, true], ['PLN', `zł · ${t('Poland', 'Польща')}`, true]]
  return <SettingsDetail title={t('Default currency', 'Основна валюта')} subtitle={t('Choose a currency for your account overview.', 'Обери валюту для огляду рахунку.')} heading={t('Account overview currency', 'Валюта огляду рахунку')}
    aside={[t('Display currency', 'Валюта відображення'), t('The account in this currency opens first. This does not exchange money or change the currency of your accounts.', 'Спершу відкривається рахунок у цій валюті. Кошти не обмінюються, валюта рахунків не змінюється.')]}
    onSubmit={settings.submit} actions={<><button className={styles.primary} disabled={settings.busy || !settings.value}>{settings.busy ? t('Saving…', 'Зберігаємо…') : t('Save preferences', 'Зберегти')}</button><CancelLink/></>}>
    <Feedback error={settings.error || settings.loadError}/>
    <OptionList name="currency" label={t('Default currency', 'Основна валюта')} value={current} onChange={defaultCurrency => settings.change({ defaultCurrency })}
      options={options.map(([code, description, soon]) => ({ value: code, title: `${code} · ${names[code]}`, description, soon }))}/>
    <p className={styles.note}>{t('Exchange rates are indicative. No funds will be converted.', 'Курси орієнтовні. Кошти не конвертуються.')}</p>
  </SettingsDetail>
}

export function NotificationSettingsPage() {
  const { text: t } = useWorkspaceText()
  const settings = useAccountSettings()
  const enabled = settings.value?.transactionNotifications ?? false
  if (settings.saved) return <SettingsSaved rows={[[t('Transaction notifications', 'Сповіщення про операції'), enabled ? t('On', 'Увімкнено') : t('Off', 'Вимкнено')]]}/>
  const rows: [string, string][] = [[t('Card payments', 'Оплати карткою'), t('Get notified when you pay with your card.', 'Сповіщення про оплати карткою.')], [t('Incoming transfers', 'Вхідні перекази'), t('Know when money reaches your account.', 'Дізнавайся, коли кошти надходять на рахунок.')], [t('Outgoing transfers', 'Вихідні перекази'), t('Track money sent from your account.', 'Відстежуй кошти, надіслані з рахунку.')]]
  const toggle = (label: string, checked: boolean, disabled: boolean) => <button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={() => settings.change({ transactionNotifications: !enabled })}/>
  return <SettingsDetail title={t('Transaction notifications', 'Сповіщення про операції')} subtitle={t('Choose how you hear about activity on your account.', 'Обери, як дізнаватися про операції за рахунком.')} heading={t('Notification preferences', 'Налаштування сповіщень')}
    aside={[t('Always informed', 'Завжди в курсі'), t('Card payments and transfers share one setting: they are switched on or off together.', 'Оплати карткою та перекази мають спільне налаштування: вони вмикаються й вимикаються разом.')]}
    onSubmit={settings.submit} actions={<><button className={styles.primary} disabled={settings.busy || !settings.value}>{settings.busy ? t('Saving…', 'Зберігаємо…') : t('Save preferences', 'Зберегти')}</button><CancelLink/></>}>
    <Feedback error={settings.error || settings.loadError}/>
    <div className={styles.switches}>
      {rows.map(([label, description]) => <div key={label}><span><strong>{label}</strong><small>{description}</small></span>{toggle(label, enabled, !settings.value)}</div>)}
      <div><span><strong>{t('Email summaries', 'Підсумки на пошту')}</strong><small>{t('Receive a monthly activity summary.', 'Щомісячний підсумок активності.')}</small></span><em>{t('Soon', 'Незабаром')}</em></div>
      <div><span><strong>{t('Security alerts', 'Сповіщення про безпеку')}</strong><small>{t('Sign-ins and important account changes.', 'Входи та важливі зміни облікового запису.')}</small></span><em>{t('Soon', 'Незабаром')}</em></div>
    </div>
  </SettingsDetail>
}
