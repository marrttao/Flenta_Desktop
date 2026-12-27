import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import styles from './SettingsDetail.module.css'

interface DetailProps { title: string; subtitle: string; heading: string; aside: [title: string, text: string]; actions: ReactNode; children: ReactNode; onSubmit?: () => void }

/** Settings subpage: a 720×640 panel with actions at the bottom and a helpful note on the right. */
export function SettingsDetail({ title, subtitle, heading, aside, actions, children, onSubmit }: DetailProps) {
  const content = <><h2>{heading}</h2><div className={styles.body}>{children}</div><div className={styles.actions}>{actions}</div></>
  return <WorkspaceLayout section="settings" homeBreadcrumb title={title} subtitle={subtitle}>
    <div className={styles.columns}>
      {onSubmit ? <form className={styles.panel} onSubmit={event => { event.preventDefault(); onSubmit() }}>{content}</form> : <section className={styles.panel}>{content}</section>}
      <aside className={styles.aside}><h2>{aside[0]}</h2><p>{aside[1]}</p></aside>
    </div>
  </WorkspaceLayout>
}

export function CancelLink() {
  const { text: t } = useWorkspaceText()
  return <Link className={styles.secondary} to="/settings">{t('Cancel', 'Скасувати')}</Link>
}

export function SettingsSaved({ rows }: { rows: [string, string][] }) {
  const { text: t } = useWorkspaceText()
  return <WorkspaceLayout section="settings" homeBreadcrumb title={t('Changes saved', 'Зміни збережено')} subtitle={t('Your preferences have been updated.', 'Твої налаштування оновлено.')}>
    <div className={styles.columns}>
      <section className={`${styles.panel} ${styles.saved}`} role="status">
        <FlowIcon name="check-circle" size={112}/>
        <h2>{t('Your changes are saved', 'Твої зміни збережено')}</h2>
        <p>{t('Your profile and preferences are up to date.', 'Профіль і налаштування оновлено.')}<br/>{t('You can change them again at any time.', 'Їх можна змінити будь-коли.')}</p>
        <dl>{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <div className={styles.actions}><Link className={styles.primary} to="/settings">{t('Back to settings', 'До налаштувань')}</Link></div>
      </section>
      <aside className={styles.aside}><h2>{t('You are in control', 'Усе під твоїм контролем')}</h2><p>{t('You can return to Settings and update your preferences whenever you need.', 'Повертайся до налаштувань і змінюй їх, коли потрібно.')}</p></aside>
    </div>
  </WorkspaceLayout>
}

interface Option { value: string; title: string; description: string; soon?: boolean }

export function OptionList({ name, label, options, value, onChange }: { name: string; label: string; options: Option[]; value: string; onChange: (value: string) => void }) {
  const { text: t } = useWorkspaceText()
  return <div className={styles.options} role="radiogroup" aria-label={label}>{options.map(option => <label key={option.value} className={styles.option}>
    <input type="radio" name={name} value={option.value} checked={value === option.value} disabled={option.soon} onChange={() => onChange(option.value)}/>
    <span><strong>{option.title}</strong><small>{option.description}{option.soon && ` · ${t('Soon', 'Незабаром')}`}</small></span>
    {value === option.value ? <FlowIcon name="check-circle"/> : <i aria-hidden="true"/>}
  </label>)}</div>
}
