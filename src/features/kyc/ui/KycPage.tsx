import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/providers/authContext'
import { Alert, InfoBox, OnboardingLayout, TwoColumn } from '../../auth/ui/Onboarding'
import styles from '../../auth/ui/Onboarding.module.css'
import { bankingError } from '../../banking/utils/banking.js'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { kycApi } from '../api/kycApi.js'
import { DiditVerification } from '../components/DiditVerification.jsx'
import { useKyc } from '../components/kycContext'

interface Session { url: string; launch: string }

export function KycPage() {
  const { text: t } = useWorkspaceText()
  const { user, request, logout } = useAuth()
  const { status, pending, error, load } = useKyc()
  const [session, setSession] = useState<Session | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  if (!user) return null
  const confirmed = user.emailConfirmed || (!user.email && user.phoneConfirmed)
  const state = status?.status
  const mayStart = Boolean(confirmed && state && ['NotStarted', 'InProgress', 'NeedsResubmission', 'Expired'].includes(state))

  async function act(task: () => Promise<unknown>) {
    setBusy(true); setActionError('')
    try { await task() } catch (failure) { setActionError(bankingError(failure)) } finally { setBusy(false) }
  }
  const start = () => act(async () => {
    const result = await kycApi.session(request) as { url: string }
    setSession({ ...result, launch: crypto.randomUUID() })
    await load()
  })
  const refresh = () => act(() => load(Boolean(state && state !== 'NotStarted')))
  const title = t('Identity verification', 'Підтвердження особи')
  const alerts = <><Alert>{error}</Alert><Alert>{actionError}</Alert></>
  const secondary = <div className={styles.centered} style={{ display: 'flex', justifyContent: 'center', gap: 32 }}>
    <button type="button" className={styles.link} disabled={busy || pending} onClick={() => void refresh()}>{t('Refresh status', 'Оновити статус')}</button>
    <button type="button" className={styles.link} disabled={busy} onClick={() => void logout().catch(() => {})}>{t('Sign out', 'Вийти')}</button>
  </div>
  const sandbox = status?.sandbox && <p className={styles.small}>{t('Didit test environment. Sandbox results do not verify real documents.', 'Тестове середовище Didit. Результати sandbox не є перевіркою реальних документів.')}</p>

  if (status?.canAccess) return <OnboardingLayout title={title} back="/">
    <TwoColumn steps={3} badge={{ icon: 'shield-tick', tone: 'success' }} eyebrow={t('Identity verified', 'Особу підтверджено')} title={t('Approved', 'Підтверджено')} description={t(`You’re verified, ${user.displayName}! You can now enjoy everything FLENTA has to offer.`, `${user.displayName}, твою особу підтверджено! Тепер доступні всі можливості FLENTA.`)}>
      <div className={styles.box}><h2>{t('You’ve unlocked', 'Тобі доступно')}</h2><ul className={`${styles.list} ${styles.bright}`}>
        {[t('Transfers and payments', 'Перекази та платежі'), t('Multi-currency accounts', 'Мультивалютні рахунки'), t('Card management', 'Керування картками')].map(label => <li key={label} data-done="true"><FlowIcon name="check" size={20}/>{label}</li>)}</ul></div>
      <Link className={styles.primary} to="/">{t('Get started', 'Почати')}<FlowIcon name="arrow-right"/></Link>
    </TwoColumn>
  </OnboardingLayout>

  if (state === 'PendingReview' && !session) return <OnboardingLayout title={title}>
    <TwoColumn steps={3} badge={{ icon: 'clock', tone: 'warning' }} eyebrow={t('Step 3 of 3 · Status', 'Крок 3 з 3 · Статус')} title={t('Under review', 'На перевірці')} description={t('We’ve received your documents and are reviewing your details. You can close this screen; access opens after approval.', 'Ми отримали документи й перевіряємо дані. Можеш закрити цей екран — доступ відкриється після підтвердження.')}>
      {alerts}
      <div className={styles.box}><ul className={`${styles.list} ${styles.bright}`}>
        <li data-done="true"><FlowIcon name="check-circle" size={20}/>{t('Details received', 'Дані отримано')}</li><li data-done="true"><FlowIcon name="check-circle" size={20}/>{t('Documents uploaded', 'Документи завантажено')}</li><li data-pending="true"><FlowIcon name="clock" size={20}/>{t('Verifying your identity', 'Перевіряємо твою особу')}</li>
      </ul><div className={styles.loadingBar}><span/></div></div>
      {sandbox}
      <button type="button" className={styles.outline} disabled={busy} onClick={() => void refresh()}>{busy ? t('Checking…', 'Перевіряємо…') : t('Refresh status', 'Оновити статус')}</button>
      <button type="button" className={`${styles.link} ${styles.centered}`} disabled={busy} onClick={() => void logout().catch(() => {})}>{t('Sign out', 'Вийти')}</button>
    </TwoColumn>
  </OnboardingLayout>

  if ((state === 'Rejected' || state === 'NeedsResubmission') && !session) return <OnboardingLayout title={title}>
    <TwoColumn badge={{ icon: 'alert-circle', tone: 'danger' }} eyebrow={state === 'Rejected' ? t('Verification declined', 'У перевірці відмовлено') : t('A new photo is needed', 'Потрібне нове фото')} title={t('Not approved', 'Не підтверджено')}
      description={state === 'Rejected' ? t('We couldn’t verify your identity. Contact support for next steps.', 'Не вдалося підтвердити особу. Звернися до підтримки щодо подальших дій.') : t('We couldn’t verify your identity. Please take a new photo and submit your ID again.', 'Не вдалося підтвердити особу. Зроби нове фото й подай документ ще раз.')}>
      {alerts}
      {status?.failureCode === 'kyc.requirements_not_met' && <InfoBox danger icon="alert-circle" title={t('Why it wasn’t approved', 'Чому не підтверджено')}>{t('A Ukrainian ID card or international passport and a successful face check are required.', 'Потрібні українська ID-картка або закордонний паспорт та успішна перевірка обличчя.')}</InfoBox>}
      <div className={styles.box}><h2>{t('How to fix it', 'Як це виправити')}</h2><p className={styles.note}>{t('Place your ID on a flat surface in daylight. Turn off the flash and make sure all text is clearly visible.', 'Поклади документ на рівну поверхню при денному світлі. Вимкни спалах і переконайся, що весь текст чіткий.')}</p></div>
      {sandbox}
      <div className={styles.actions}>{mayStart && <button type="button" className={styles.primary} disabled={busy} onClick={() => void start()}>{t('Try again', 'Спробувати ще')}<FlowIcon name="refresh-ccw-05"/></button>}
        <Link className={styles.outline} to="/support">{t('Contact support', 'Звернутися до підтримки')}</Link></div>
      {secondary}
    </TwoColumn>
  </OnboardingLayout>

  return <OnboardingLayout title={title}>
    <TwoColumn wide steps={session || state === 'InProgress' ? 2 : 1} eyebrow={session || state === 'InProgress' ? t('Step 2 of 3 · Documents', 'Крок 2 з 3 · Документи') : t('Step 1 of 3 · Get ready', 'Крок 1 з 3 · Підготовка')} title={t('Upload your ID', 'Завантаж документ')}
      description={state === 'Expired' ? t('Your previous check expired. Start a new one with your ID and camera.', 'Термін попередньої перевірки минув. Почни нову з документом і камерою.') : t('Take a photo of your ID and complete a short face check. Access opens after approval.', 'Сфотографуй документ і пройди коротку перевірку обличчя. Доступ відкриється після підтвердження.')}>
      {!confirmed && <Alert>{t('Confirm your email using the link we sent you.', 'Спочатку підтвердь пошту за посиланням із листа.')}</Alert>}
      {alerts}
      {session ? <DiditVerification key={session.launch} session={session} refresh={load}/> : <>
        <div className={styles.uploads}>
          <div><FlowIcon name="upload-cloud-02"/><strong>{t('ID document', 'Документ')}</strong><small>{t('ID card or passport', 'ID-картка або паспорт')}</small><em>{t('Take a photo of your ID', 'Сфотографуй документ')}</em></div>
          <div><FlowIcon name="scan-face" size={28}/><strong>{t('Face check', 'Перевірка обличчя')}</strong><small>{t('Webcam or phone camera', 'Вебкамера або камера телефона')}</small><em>{t('Follow the instructions', 'Виконуй підказки')}</em></div>
        </div>
        <div className={`${styles.box} ${styles.tint}`}><h2>{t('Get it right the first time', 'Зроби все з першого разу')}</h2><ul className={`${styles.list} ${styles.tips}`}>
          {[t('Keep all 4 corners in the frame', 'Усі 4 кути мають бути в кадрі'), t('Make sure text is clear, with no glare', 'Текст має бути чітким, без відблисків'), t('Use an original, valid document', 'Використовуй чинний оригінал документа')].map(label => <li key={label}><FlowIcon name="check" size={16}/>{label}</li>)}</ul></div>
      </>}
      {sandbox}
      <button type="button" className={session ? styles.outline : styles.primary} disabled={busy || !mayStart} onClick={() => void start()}>{pending ? t('Checking verification status…', 'Отримуємо статус перевірки…') : session ? t('Reopen form', 'Відкрити форму повторно') : t('Continue', 'Продовжити')}{!session && !pending && <FlowIcon name="arrow-right"/>}</button>
      {secondary}
    </TwoColumn>
  </OnboardingLayout>
}
