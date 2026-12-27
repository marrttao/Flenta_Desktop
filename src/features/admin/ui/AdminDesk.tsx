import { transactionLabel } from '../../banking/utils/transactionLabel'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import styles from './AdminDesk.module.css'

export { transactionLabel }

export function Metrics({ items }: { items: { label: string; caption: string; value?: number; tone?: 'good' | 'warning' }[] }) {
  const { locale } = useWorkspaceText()
  return <div className={styles.metrics}>{items.map(item => <article key={item.label}><div>{item.label}<p>{item.caption}</p></div><strong data-tone={item.tone}>{item.value?.toLocaleString(locale) ?? '—'}</strong></article>)}</div>
}

export function Pager({ page, total, noun, onPage }: { page: number; total: number; noun: [english: string, ukrainian: string]; onPage: (page: number) => void }) {
  const { text: t } = useWorkspaceText()
  const last = Math.max(1, Math.ceil(total / 8))
  return <div className={styles.pager}><span>{total ? t(`Showing ${page * 8 - 7}–${Math.min(page * 8, total)} of ${total} ${noun[0]}`, `Показано ${page * 8 - 7}–${Math.min(page * 8, total)} із ${total} ${noun[1]}`) : `0 ${t(...noun)}`}</span>
    <span><button type="button" aria-label={t('Previous page', 'Попередня сторінка')} disabled={page <= 1} onClick={() => onPage(page - 1)}>‹</button>{page} / {last}<button type="button" aria-label={t('Next page', 'Наступна сторінка')} disabled={page >= last} onClick={() => onPage(page + 1)}>›</button></span></div>
}

export function AdminToggle({ label, description, checked, disabled, soon, onChange }: { label: string; description: string; checked: boolean; disabled?: boolean; soon?: boolean; onChange?: (value: boolean) => void }) {
  const { text: t } = useWorkspaceText()
  return <div className={styles.toggle}><div><strong>{label}</strong><small>{description}</small></div>
    {soon ? <em>{t('Soon', 'Незабаром')}</em> : <button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={() => onChange?.(!checked)}/>}</div>
}

export function DeskBadge({ status }: { status: string }) {
  const { text: t } = useWorkspaceText()
  const states: Record<string, [string, 'good' | 'warning' | 'danger' | undefined]> = {
    Verified: [t('Verified', 'Підтверджено'), 'good'], Completed: [t('Completed', 'Завершено'), 'good'], Pending: [t('Pending', 'Очікує'), 'warning'], InProgress: [t('In progress', 'У процесі'), undefined],
    PendingReview: [t('In review', 'На перевірці'), 'warning'], NeedsResubmission: [t('Resubmit', 'Повторити'), 'warning'], Rejected: [t('Rejected', 'Відхилено'), 'danger'], Expired: [t('Expired', 'Термін минув'), undefined], NotStarted: [t('Not started', 'Не розпочато'), undefined],
  }
  const [label, tone] = states[status] ?? [status, undefined]
  return <span className={styles.badge} data-tone={tone}>{label}</span>
}
