import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from '../../localization/index'
import { SecretInput } from '../../workspace/ui/SecretInput'
import { useAuth } from '../providers/authContext'
import { authCopy } from './authCopy'
import { FlowField, FlowForm, OnboardingLayout, TwoColumn } from './Onboarding'
import styles from './Onboarding.module.css'

export function SignInPage() {
  const { language } = useTranslation()
  const copy = authCopy[language]
  const { login } = useAuth()
  const navigate = useNavigate()
  const { search } = useLocation()

  return <OnboardingLayout title={copy.logIn} back="/">
    <TwoColumn artwork eyebrow={copy.welcomeBack} title={<>{copy.flowTitle[0]}<br/>{copy.flowTitle[1]}</>} description={copy.flowDescription}>
      <FlowForm onSubmit={async data => {
        await login(String(data.get('email') ?? '').trim(), String(data.get('password') ?? ''))
        const returnTo = new URLSearchParams(search).get('returnTo')
        navigate(returnTo && /^\/admin(?:\/(?:clients(?:\/[0-9a-f-]{36})?|kyc|transactions|support|settings|notifications))?$/.test(returnTo) ? returnTo : '/banking')
      }}>{(busy, error) => <>{error}
        <div className={styles.stack}>
          <FlowField id="auth-email" label={copy.email} icon="mail" name="email" type="email" autoComplete="username" inputMode="email" maxLength={254} required/>
          <SecretInput id="auth-password" label={copy.password} name="password" autoComplete="current-password" maxLength={128} required/>
          <Link className={`${styles.link} ${styles.right}`} to="/auth/forgot-password">{copy.forgot}</Link>
        </div>
        <div className={`${styles.actions} ${styles.centered}`}>
          <button className={styles.primary}>{busy ? copy.wait : copy.logIn}</button>
          <Link className={styles.link} to="/auth/sign-up">{copy.newHere}  {copy.createAccount}</Link>
          <p className={styles.small}>{copy.secure}</p>
        </div>
      </>}</FlowForm>
    </TwoColumn>
  </OnboardingLayout>
}
