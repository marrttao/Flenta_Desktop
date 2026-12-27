import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { SecretInput } from '../../workspace/ui/SecretInput'
import { passwordChecks, readPassword } from '../components/passwords.js'
import { useEmailCallback } from '../components/useEmailCallback.js'
import { useAuth } from '../providers/authContext'
import { Alert, FlowField, FlowForm, InfoBox, OnboardingLayout, TwoColumn } from './Onboarding'
import styles from './Onboarding.module.css'

function BackToLogin() {
  const { text: t } = useWorkspaceText()
  return <Link className={styles.outline} to="/auth/sign-in"><FlowIcon name="arrow-left"/>{t('Back to log in', 'Назад до входу')}</Link>
}

function Resend({ onResend }: { onResend: () => Promise<unknown> }) {
  const { text: t } = useWorkspaceText()
  const [seconds, setSeconds] = useState(60)
  useEffect(() => {
    if (!seconds) return
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])
  if (seconds) return <p className={styles.note}>{t('Resend link in', 'Надіслати ще раз через')} 00:{String(seconds === 60 ? 59 : seconds).padStart(2, '0')}</p>
  return <FlowForm onSubmit={async () => { await onResend(); setSeconds(60) }}>{(busy, error) => <>{error}<button className={styles.link} style={{ justifySelf: 'start' }}>{busy ? t('Sending…', 'Надсилаємо…') : t('Resend link', 'Надіслати посилання ще раз')}</button></>}</FlowForm>
}

export function ForgotPasswordPage() {
  const { text: t } = useWorkspaceText()
  const { recover } = useAuth()
  const [email, setEmail] = useState('')
  return <OnboardingLayout title={t('Account recovery', 'Відновлення доступу')} back="/auth/sign-in">
    {email ? <TwoColumn artwork eyebrow={t('Step 2 of 3', 'Крок 2 з 3')} title={t('Check your messages', 'Перевір пошту')} description={<>{t('If the email is registered, we sent a recovery link to', 'Якщо адреса зареєстрована, ми надіслали посилання на')}<br/>{email}</>}>
      <div className={styles.stack}><p className={styles.note}>{t('Open the link in this browser to choose a new password.', 'Відкрий посилання в цьому браузері, щоб встановити новий пароль.')}</p>
        <Resend onResend={() => recover(email)}/><button type="button" className={styles.link} style={{ justifySelf: 'start' }} onClick={() => setEmail('')}>{t('Change email address', 'Змінити адресу')}</button></div>
      <InfoBox icon="shield-tick" title={t('Keep your link private', 'Нікому не передавай посилання')}>{t('Our support team will never ask for it.', 'Служба підтримки ніколи його не просить.')}</InfoBox>
      <BackToLogin/>
    </TwoColumn> : <TwoColumn badge={{ icon: 'lock-01' }} eyebrow={t('Step 1 of 3', 'Крок 1 з 3')} title={t('Forgot password?', 'Забув пароль?')} description={t('Enter the email linked to your account.', 'Введи пошту, пов’язану з обліковим записом.')}>
      <FlowForm onSubmit={async data => { const value = String(data.get('email') ?? '').trim(); await recover(value); setEmail(value) }}>{(busy, error) => <>{error}
        <div className={styles.stack}><FlowField id="recovery-email" label={t('Email address', 'Електронна пошта')} icon="mail" name="email" type="email" autoComplete="username" maxLength={254} required/>
          <InfoBox icon="shield-tick" title={t('Let’s make sure it’s you', 'Переконаймося, що це ти')}>{t('We’ll send a one-time link to keep your account secure.', 'Ми надішлемо одноразове посилання, щоб захистити обліковий запис.')}</InfoBox></div>
        <div className={styles.actions}><button className={styles.primary}>{busy ? t('Sending…', 'Надсилаємо…') : t('Continue', 'Продовжити')}</button><BackToLogin/></div>
      </>}</FlowForm>
    </TwoColumn>}
  </OnboardingLayout>
}

function PasswordStep({ title, back, askCurrent = false }: { title: string; back: string; askCurrent?: boolean }) {
  const { text: t } = useWorkspaceText()
  const { request } = useAuth()
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  if (done) return <OnboardingLayout title={title} back={back}>
    <TwoColumn badge={{ icon: 'check-circle', tone: 'success' }} eyebrow={t('Step 3 of 3', 'Крок 3 з 3')} title={t('Password updated', 'Пароль оновлено')} description={t('You’re all set! Use your new password next time you log in.', 'Готово! Наступного разу входь із новим паролем.')}>
      <InfoBox icon="shield-tick" title={t('Your account is secure', 'Твій обліковий запис захищено')}>{t('Review your devices in Settings if you don’t recognise recent activity.', 'Якщо помітиш незнайому активність, перевір пристрої в налаштуваннях.')}</InfoBox>
      <Link className={styles.primary} to="/">{t('Continue to Flenta', 'Перейти до Flenta')}</Link>
    </TwoColumn>
  </OnboardingLayout>
  const checks = passwordChecks(password)
  const rows: [boolean, string][] = [[checks.length, t('At least 12 characters', 'Щонайменше 12 символів')], [checks.number, t('Includes a number', 'Містить цифру')], [checks.symbol, t('Includes a special character (!@#)', 'Містить спеціальний символ (!@#)')]]
  const score = rows.filter(([ok]) => ok).length
  return <OnboardingLayout title={title} back={back}>
    <TwoColumn artwork eyebrow={t('Account security', 'Безпека облікового запису')} title={t('Create a password', 'Створи пароль')} description={t('Choose a strong password you don’t use anywhere else.', 'Обери надійний пароль, який більше ніде не використовуєш.')}>
      <FlowForm onSubmit={async data => { await request('/api/auth/password', { method: 'PUT', body: { newPassword: readPassword(data), ...(askCurrent && { currentPassword: data.get('currentPassword') }) } }); setDone(true) }}>{(busy, error) => <>{error}
        <div className={styles.stack}>
          {askCurrent && <SecretInput id="currentPassword" name="currentPassword" label={t('Current password', 'Поточний пароль')} autoComplete="current-password" maxLength={128} required/>}
          <SecretInput id="password" name="password" label={t('New password', 'Новий пароль')} autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)}/>
          <SecretInput id="confirmPassword" name="confirmPassword" label={t('Confirm password', 'Підтвердь пароль')} autoComplete="new-password" minLength={12} maxLength={128} required/>
          <div className={styles.strength}><div className={styles.strengthBars} aria-hidden="true">{[1, 2, 3].map(step => <span key={step} data-done={step <= score}/>)}</div>
            <strong data-done={score === 3}>{score === 3 ? t('Strong password', 'Надійний пароль') : t('Password strength', 'Надійність пароля')}</strong>
            <ul className={styles.list}>{rows.map(([ok, label]) => <li key={label} data-done={ok}><FlowIcon name="check" size={16}/>{label}</li>)}</ul></div>
        </div>
        <div className={styles.actions}><button className={styles.primary}>{busy ? t('Saving…', 'Зберігаємо…') : t('Continue', 'Продовжити')}</button><p className={`${styles.small} ${styles.centered}`}>{t('Never share your password, even with bank staff.', 'Нікому не повідомляй пароль, навіть працівникам банку.')}</p></div>
      </>}</FlowForm>
    </TwoColumn>
  </OnboardingLayout>
}

export function ChangePasswordPage() {
  const { text: t } = useWorkspaceText()
  const { user } = useAuth()
  return <PasswordStep title={t('Security', 'Безпека')} back={user?.isAdmin ? '/admin/settings' : '/settings'} askCurrent/>
}

function LinkStatus({ title, heading, pending, pendingText, error, text, action }: { title: string; heading: string; pending: boolean; pendingText: string; error: string; text: string; action?: ReactNode }) {
  const { text: t } = useWorkspaceText()
  return <OnboardingLayout title={title} back="/auth/sign-in">
    <TwoColumn badge={{ icon: error ? 'alert-circle' : 'lock-01', tone: error ? 'danger' : undefined }} eyebrow={t('Account security', 'Безпека облікового запису')} title={heading} description={pending ? pendingText : text}>
      {pending ? <p role="status" className={styles.note}>{pendingText}</p> : error ? <Alert>{error}</Alert> : <InfoBox icon="mail" title={t('Check your inbox', 'Перевір вхідні')}>{t('The email can take a minute to arrive. Check your spam folder too.', 'Лист може надійти за хвилину. Перевір також папку «Спам».')}</InfoBox>}
      <div className={styles.actions}>{action}<BackToLogin/></div>
    </TwoColumn>
  </OnboardingLayout>
}

export function ResetPasswordPage() {
  const { text: t } = useWorkspaceText()
  const { user } = useAuth()
  const { pending, error } = useEmailCallback(true)
  const title = t('Account recovery', 'Відновлення доступу')
  if (!pending && !error && user) return <PasswordStep title={title} back="/auth/sign-in"/>
  return <LinkStatus title={title} heading={t('Reset password', 'Новий пароль')} pending={pending} error={error} pendingText={t('Checking link…', 'Перевіряємо посилання…')}
    text={t('Open the link in your email to set a new password.', 'Відкрий посилання з листа, щоб встановити новий пароль.')}
    action={<Link className={styles.primary} to="/auth/forgot-password">{t('Request another link', 'Запросити нове посилання')}</Link>}/>
}

export function ConfirmEmailPage() {
  const { text: t } = useWorkspaceText()
  const { pending, error } = useEmailCallback()
  return <LinkStatus title={t('Create account', 'Створення рахунку')} heading={t('Confirm email', 'Підтвердь пошту')} pending={pending} error={error} pendingText={t('Confirming email…', 'Підтверджуємо пошту…')}
    text={t('Open the link we sent you in this browser to finish registration.', 'Відкрий надіслане посилання в цьому браузері, щоб завершити реєстрацію.')}/>
}
