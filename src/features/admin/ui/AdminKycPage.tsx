import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { Icon } from '../../workspace/ui/Icon'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import type { KycItem, KycPage } from '../model/workflowTypes'
import { AdminConfirmation } from './AdminConfirmation'
import { DeskBadge, Metrics, Pager } from './AdminDesk'
import { AdminKycReview } from './AdminKycReview'
import styles from './AdminDesk.module.css'

export function AdminKycPage() {
  const { text: t, locale } = useWorkspaceText()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const { state, reload } = useResource<KycPage>('/api/admin/kyc?' + new URLSearchParams({ status, page: String(page), query }))
  const [selected, setSelected] = useState<KycItem | null>(null)
  const [decision, setDecision] = useState<{ approved: boolean; reason: string } | null>(null)
  useEffect(() => {
    if (search.trim() === query) return
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 300)
    return () => clearTimeout(timer)
  }, [search, query])
  const data = state.status === 'ready' ? state.data : null
  const statuses: [string, string][] = [['', t('All statuses', 'Усі статуси')], ['InProgress', t('In progress', 'У процесі')], ['PendingReview', t('In review', 'На перевірці')], ['Verified', t('Verified', 'Підтверджено')], ['Rejected', t('Rejected', 'Відхилено')], ['NeedsResubmission', t('Resubmission', 'Повторне подання')]]
  return <div className={styles.desk}>
    <Metrics items={[
      { label: t('Awaiting review', 'Очікують рішення'), caption: t('Active applications', 'Активні заявки'), value: data?.awaitingDecision },
      { label: t('In review', 'На перевірці'), caption: t('Sent for review by the provider', 'Направлено провайдером'), value: data?.inReview },
      { label: t('Approved today', 'Схвалено сьогодні'), caption: t('Decisions today · UTC', 'Рішення за сьогодні · UTC'), value: data?.approvedToday, tone: 'good' },
    ]}/>
    <div className={styles.kyc}>
      <section className={styles.panel}>
        <div className={styles.toolbar}><div><h2>{t('Verification queue', 'Черга перевірки')}</h2><p className={styles.muted}>{data ? `${data.total} ${t('requests', 'заявок')}` : '…'}</p></div>
          <select className={styles.select} aria-label={t('Status', 'Статус')} value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <label className={styles.search}><Icon name="search" size={20}/><input type="search" maxLength={254} value={search} aria-label={t('Search applications', 'Пошук заявок')} placeholder={t('Search name or user ID', 'Ім’я або ID клієнта')} onChange={event => setSearch(event.target.value)}/></label>
        </div>
        {state.status === 'error' ? <div className={styles.placeholder}><Feedback error={state.error}/><button type="button" className={styles.outline} onClick={reload}>{t('Retry', 'Повторити')}</button></div> : <>
          <div className={styles.scroll}><table className={styles.table} aria-busy={!data}>
            <thead><tr>{[t('User ID', 'ID'), t('Full name', 'Повне ім’я'), t('Tax ID', 'РНОКПП'), t('Submitted · UTC', 'Подано · UTC'), t('Status', 'Статус')].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{data?.items.map(row => <tr key={row.id} aria-selected={selected?.id === row.id}>
              <td><Link to={'/admin/clients/' + row.ownerId} title={row.ownerId}>#{row.ownerId.slice(-4)}</Link></td>
              <td><button type="button" className={styles.text} onClick={() => { setSelected(row); setDecision(null) }}>{row.displayName}</button></td>
              <td>{row.taxNumber || '—'}</td><td className={styles.date}>{new Date(row.createdAt).toLocaleString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })}</td>
              <td><DeskBadge status={row.manualDecision === null ? row.status : row.manualDecision ? 'Verified' : 'Rejected'}/></td></tr>)}
              {!data?.items.length && <tr><td colSpan={5} role="status">{data ? t('No applications found.', 'Заявок не знайдено.') : t('Loading…', 'Завантаження…')}</td></tr>}</tbody>
          </table></div>
          {data && <Pager page={page} total={data.total} noun={['requests', 'заявок']} onPage={setPage}/>}
        </>}
      </section>
      {selected ? <AdminKycReview key={selected.id} item={selected} onDecision={(approved, reason) => setDecision({ approved, reason })}/>
        : <section className={`${styles.panel} ${styles.placeholder}`}><FlowIcon name="shield-tick"/><h2>{t('Choose an application', 'Обери заявку')}</h2><p className={styles.muted}>{t('Documents and extracted data open here.', 'Тут відкриються документи та розпізнані дані.')}</p></section>}
    </div>
    {selected && decision && <AdminConfirmation title={decision.approved ? t('Approve identity verification', 'Схвалити перевірку особи') : t('Reject identity verification', 'Відхилити перевірку особи')} path={'/api/admin/kyc/' + selected.id + '/reviews'} payload={{ approved: decision.approved }} defaultReason={decision.reason}
      onClose={() => setDecision(null)} onDone={() => { setDecision(null); setSelected(null); reload() }}><p><strong>{selected.displayName}</strong></p><p>{selected.email}</p></AdminConfirmation>}
  </div>
}
