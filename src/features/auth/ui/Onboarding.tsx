import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '../../../assets/fonts/manrope/manrope.css'
import { useTranslation } from '../../localization/index'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlentaLogo, FlowIcon, type FlowIconName } from '../../workspace/ui/FlowIcon'
import { mapAuthError } from '../utils/mapAuthError'
import artwork from './assets/flow-artwork.svg'
import styles from './Onboarding.module.css'

interface LayoutProps { title?: string; back?: string; className?: string; children: ReactNode }

/** Page frame of the sign-in, registration, recovery, verification and help screens. */
export function OnboardingLayout({ title, back, className = '', children }: LayoutProps) {
  const { text: t } = useWorkspaceText()
  return <div className={styles.layout}>
    <div className={styles.header}>
      <Link to="/" className={styles.logo} aria-label="Flenta"><FlentaLogo/></Link>
      {title && <><span className={styles.separator}/>{back ? <Link className={styles.back} to={back}><FlowIcon name="chevron-left"/><span className={styles.srOnly}>{t('Back', 'Назад')}: </span>{title}</Link> : <span className={styles.back}>{title}</span>}</>}
    </div>
    <div className={`${styles.main} ${className}`}>{children}</div>
  </div>
}

interface TwoColumnProps { eyebrow: string; title: ReactNode; description: ReactNode; steps?: number; badge?: { icon: FlowIconName; tone?: 'warning' | 'success' | 'danger' }; artwork?: boolean; wide?: boolean; children: ReactNode }

export function TwoColumn({ eyebrow, title, description, steps, badge, artwork: art, wide, children }: TwoColumnProps) {
  return <div className={`${styles.columns} ${wide ? styles.wide : ''}`}>
    <div className={styles.context}>
      {steps !== undefined && <div className={styles.steps} aria-hidden="true">{[1, 2, 3].map(step => <span key={step} data-done={step <= steps}/>)}</div>}
      {badge && <span className={styles.badge} data-tone={badge.tone}><FlowIcon name={badge.icon} size={48}/></span>}
      <div><p className={styles.eyebrow}>{eyebrow}</p><h1>{title}</h1><p className={styles.lead}>{description}</p></div>
      {art && <div className={styles.artwork}><img src={artwork} alt="" width={416} height={311}/></div>}
    </div>
    <section className={styles.panel}>{children}</section>
  </div>
}

export function InfoBox({ icon, title, danger, children }: { icon: FlowIconName; title: string; danger?: boolean; children: ReactNode }) {
  return <div className={styles.info} data-danger={danger}><FlowIcon name={icon} size={20}/><div><strong>{title}</strong><p>{children}</p></div></div>
}

export function Alert({ children }: { children: ReactNode }) { return children ? <p role="alert" className={styles.alert}>{children}</p> : null }

export function FlowField({ label, icon, id, help, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; icon?: FlowIconName; help?: string }) {
  return <div className={styles.field}><label htmlFor={id}>{label}</label>
    <span className={styles.surface}><input id={id} aria-describedby={help ? id + '-help' : undefined} {...input}/>{icon && <FlowIcon name={icon} size={20}/>}</span>
    {help && <small id={id + '-help'}>{help}</small>}
  </div>
}

/** Submits FormData and keeps the busy and error state; the children receive `busy` for their own submit button. */
export function FlowForm({ onSubmit, className, children }: { onSubmit: (data: FormData) => Promise<unknown>; className?: string; children: (busy: boolean, error: ReactNode) => ReactNode }) {
  const { translate } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true); setError('')
    try { await onSubmit(data) } catch (failure) { setError(mapAuthError(failure as Error, translate)) } finally { setBusy(false) }
  }
  return <form className={className} onSubmit={submit} aria-busy={busy}><fieldset disabled={busy}>{children(busy, <Alert>{error}</Alert>)}</fieldset></form>
}

export function WelcomePage() {
  const { text: t } = useWorkspaceText()
  return <OnboardingLayout>
    <div className={styles.welcome}>
      <div><h1>{t('More control.', 'Більше контролю.')}<br/>{t('Less noise.', 'Менше шуму.')}</h1><p className={styles.lead}>{t('Your finances, completely streamlined.', 'Твої фінанси — просто й зрозуміло.')}</p>
        <div className={styles.welcomeActions}><Link className={styles.primary} to="/auth/sign-up">{t('Create account', 'Створити рахунок')}<FlowIcon name="arrow-right"/></Link><Link className={styles.outline} to="/auth/sign-in">{t('Log in', 'Увійти')}</Link></div></div>
      <div className={styles.welcomeArt}><img src={artwork} alt="" width={620} height={463}/></div>
    </div>
  </OnboardingLayout>
}

export function SplashScreen() {
  const { text: t } = useWorkspaceText()
  return <div className={`${styles.layout} ${styles.splash}`} role="status">
    <FlentaLogo width={267}/><p className={styles.lead}>{t('Your money. Your flow.', 'Твої гроші. Твій ритм.')}</p>
    <span className={styles.track}/><small>{t('Loading…', 'Завантаження…')}</small>
  </div>
}
