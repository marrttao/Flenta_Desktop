import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../providers/authContext'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { bankingError } from '../../banking/utils/banking.js'
import { Alert, FlowField, InfoBox, OnboardingLayout, TwoColumn } from './Onboarding'
import styles from './Onboarding.module.css'

interface Factor { id: string; name: string; status: string }

export function MfaPage() {
  const { user, verifyMfa, logout } = useAuth()
  const { text: t } = useWorkspaceText()
  const { state, reload } = useResource<Factor[]>('/api/auth/mfa')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user) return <Navigate to="/auth/sign-in" replace/>
  const factors = state.status === 'ready' ? state.data.filter(factor => factor.status === 'verified') : []
  return <OnboardingLayout title={t('Log in', 'Вхід')}>
    <TwoColumn artwork eyebrow={t('Account security', 'Безпека облікового запису')} title={t('Confirm it’s you', 'Підтвердь, що це ти')} description={t('Enter the six-digit code from your authenticator app.', 'Введи шестизначний код із застосунку автентифікатора.')}>
      <Alert>{state.status === 'error' ? state.error : error}</Alert>
      {state.status === 'error' ? <button type="button" className={styles.primary} onClick={reload}>{t('Retry', 'Повторити')}</button> : state.status === 'loading' ? <p role="status" className={styles.note}>{t('Loading…', 'Завантаження…')}</p> : <form onSubmit={async event => {
        event.preventDefault(); const data = new FormData(event.currentTarget); setBusy(true); setError('')
        try { await verifyMfa(String(data.get('factor')), String(data.get('code'))) } catch (failure) { setError(bankingError(failure)) } finally { setBusy(false) }
      }}><fieldset disabled={busy}>
        <div className={styles.stack}>
          <div className={styles.field}><label htmlFor="mfa-factor">{t('Authenticator', 'Автентифікатор')}</label><span className={styles.surface}><select id="mfa-factor" name="factor" required>{factors.map(factor => <option key={factor.id} value={factor.id}>{factor.name || 'Flenta'}</option>)}</select></span></div>
          <FlowField id="mfa-code" label={t('6-digit code', 'Шестизначний код')} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/>
        </div>
        <InfoBox icon="shield-tick" title={t('Keep your code private', 'Нікому не повідомляй код')}>{t('Our support team will never ask for your codes.', 'Служба підтримки ніколи не просить твої коди.')}</InfoBox>
        <button className={styles.primary}>{busy ? t('Checking…', 'Перевіряємо…') : t('Continue', 'Продовжити')}</button>
      </fieldset></form>}
      <button type="button" className={styles.outline} disabled={busy} onClick={() => void logout()}>{t('Sign out', 'Вийти')}</button>
    </TwoColumn>
  </OnboardingLayout>
}
