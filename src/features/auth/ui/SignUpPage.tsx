import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from '../../localization/index'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { SecretInput } from '../../workspace/ui/SecretInput'
import { readPassword } from '../components/passwords.js'
import { useAuth } from '../providers/authContext'
import { authCopy } from './authCopy'
import { FlowField, FlowForm, OnboardingLayout } from './Onboarding'
import styles from './Onboarding.module.css'

export function SignUpPage() {
  const { language } = useTranslation()
  const copy = authCopy[language]
  const { register } = useAuth()
  const navigate = useNavigate()

  return <OnboardingLayout>
    <div className={styles.registration}>
      <h1>{copy.createShort}</h1><p className={styles.lead}>{copy.signUpLead}</p>
      <FlowForm onSubmit={async data => {
        const firstName = String(data.get('firstName') ?? '').trim()
        const lastName = String(data.get('lastName') ?? '').trim()
        if (!firstName || !lastName) throw new Error(copy.nameRequired)
        const displayName = `${firstName} ${lastName}`.replace(/\s+/g, ' ')
        if (displayName.length > 100) throw new Error(copy.nameTooLong)
        const result = await register(String(data.get('email') ?? '').trim(), readPassword(data), displayName, String(data.get('phone') ?? '').trim() || undefined)
        navigate(result.requiresEmailConfirmation ? '/auth/confirm-email' : '/kyc')
      }}>{(busy, error) => <>{error}
        <section className={styles.card}><h2>{copy.details}</h2>
          <div className={styles.pair}>
            <FlowField id="auth-first-name" label={copy.firstName} icon="user-round" name="firstName" autoComplete="given-name" maxLength={100} required/>
            <FlowField id="auth-last-name" label={copy.lastName} icon="user-round" name="lastName" autoComplete="family-name" maxLength={100} required/>
          </div>
          <FlowField id="auth-phone" label={copy.phone} icon="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern="\+[1-9][0-9]{7,14}" placeholder="+380…" maxLength={16}/>
          <FlowField id="auth-email" label={copy.email} icon="mail" name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required help={copy.detailsHelp}/>
        </section>
        <section className={styles.card}><h2>{copy.verify}</h2>
          <div className={styles.identityCard}><span><FlowIcon name="scan-face"/></span><div><strong>{copy.document}</strong><p className={styles.small}>{copy.documentHelp}</p></div></div>
          <p className={styles.nextStep}><FlowIcon name="scan-line"/>{copy.nextStep}</p>
          <h2>{copy.keepSecure}</h2>
          <SecretInput id="auth-password" label={copy.password} name="password" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby="auth-password-help" required/>
          <p id="auth-password-help" className={styles.small}>{copy.passwordTips}</p>
          <SecretInput id="auth-confirm-password" label={copy.confirm} name="confirmPassword" autoComplete="new-password" minLength={12} maxLength={128} required/>
        </section>
        <section className={styles.consent}>
          <div><label><input type="checkbox" name="consent" required/><span>{copy.consent}</span></label>
            <p className={`${styles.small} ${styles.secure}`}><FlowIcon name="lock-keyhole"/>{copy.encrypted}</p></div>
          <div className={styles.actions}><button className={styles.primary}>{busy ? copy.wait : copy.createShort}</button><p className={styles.note}>{copy.hasAccount} <Link className={styles.link} to="/auth/sign-in">{copy.logIn}</Link></p></div>
        </section>
      </>}</FlowForm>
    </div>
  </OnboardingLayout>
}
