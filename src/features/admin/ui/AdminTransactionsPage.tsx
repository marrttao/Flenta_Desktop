import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { Icon } from '../../workspace/ui/Icon'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import type { TransactionPage } from '../model/workflowTypes'
import { AdminConfirmation } from './AdminConfirmation'
import { DeskBadge, Metrics, Pager, transactionLabel } from './AdminDesk'
import styles from './AdminDesk.module.css'

const kinds = ['TopUp', 'Purchase', 'InternalTransfer', 'IbanTransfer', 'CardTransfer', 'SavingsDeposit', 'SavingsWithdrawal', 'Exchange', 'MobileTopUp', 'LoanRepayment', 'CashWithdrawal', 'AdminAdjustment', 'Compensation']
const today = () => new Date().toISOString().slice(0, 10)
const reference = (id: string) => 'TXN-' + id.replace(/-/g, '').slice(-6).toUpperCase()

export function AdminTransactionsPage() {
  const { text: t, locale } = useWorkspaceText()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ query: '', status: '', kind: '', date: today(), page: 1 })
  const [selected, setSelected] = useState('')
  const [open, setOpen] = useState(false)
  const [action, setAction] = useState<boolean | null>(null)
  const { query, status, kind, date, page } = filters
  const change = (patch: Partial<typeof filters>) => setFilters(old => ({ ...old, page: 1, ...patch }))
  useEffect(() => {
    if (search.trim() === query) return
    const timer = setTimeout(() => setFilters(old => ({ ...old, query: search.trim(), page: 1 })), 300)
    return () => clearTimeout(timer)
  }, [search, query])
  const { state, reload } = useResource<TransactionPage>('/api/admin/transactions?' + new URLSearchParams({ query, status, page: String(page), ...(date ? { date } : {}), ...(kind ? { kind } : {}) }))
  const data = state.status === 'ready' ? state.data : null
  const row = data?.items.find(item => item.id === selected)
  const day = (data?.date ?? date) || t('All dates', 'Усі дати')
  const amount = (value: number) => value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const select = (id: string) => { setSelected(id); setOpen(true) }
  return <div className={styles.desk}>
    <Metrics items={[
      { label: t('Transactions', 'Усього операцій'), caption: `${day} · ${t('All currencies', 'Усі валюти')}`, value: data?.transactionsForDay },
      { label: t('Completed', 'Завершено'), caption: data?.transactionsForDay ? t(`${(data.completedForDay / data.transactionsForDay * 100).toFixed(1)}% of the day’s transactions`, `${(data.completedForDay / data.transactionsForDay * 100).toFixed(1)}% операцій за день`) : day, value: data?.completedForDay, tone: 'good' },
      { label: t('Needs attention', 'Потребують уваги'), caption: t('Pending or failed', 'Очікують або відхилені'), value: data?.attentionForDay, tone: 'warning' },
    ]}/>
    <section className={`${styles.panel} ${styles.records}`}>
      <div className={styles.toolbar}><div><h2>{t('All transactions', 'Усі операції')}</h2><p className={styles.muted}>{row ? `${t('1 selected', '1 обрано')} · ${reference(row.id)}` : t('Select a transaction', 'Обери операцію')}</p></div>
        <div className={styles.actions}><button type="button" className={styles.outline} disabled={!row} aria-expanded={Boolean(row) && open} onClick={() => setOpen(value => !value)}>{t('Inspect', 'Деталі')}<FlowIcon name="eye"/></button>
          <button type="button" className={styles.outline} disabled={!row} onClick={() => setAction(false)}>{t('Flag', 'Позначити')}<FlowIcon name="flag-01"/></button>
          <button type="button" className={styles.outline} disabled={row?.status !== 'Completed' || row.kind === 'Compensation'} onClick={() => setAction(true)}>{t('Compensate', 'Компенсувати')}<FlowIcon name="edit-01"/></button></div></div>
      <div className={styles.filters}>
        <label className={styles.search}><Icon name="search" size={20}/><input type="search" maxLength={254} value={search} aria-label={t('Search clients or transaction ID', 'Пошук клієнтів або ID операції')} placeholder={t('Search transaction or client', 'Операція або клієнт')} onChange={event => setSearch(event.target.value)}/></label>
        <select aria-label={t('Status', 'Статус')} value={status} onChange={event => change({ status: event.target.value })}><option value="">{t('All statuses', 'Усі статуси')}</option><option value="Completed">{t('Completed', 'Завершено')}</option><option value="Pending">{t('Pending', 'Очікує')}</option><option value="Rejected">{t('Rejected', 'Відхилено')}</option></select>
        <select aria-label={t('Operation type', 'Тип операції')} value={kind} onChange={event => change({ kind: event.target.value })}><option value="">{t('All operations', 'Усі операції')}</option>{kinds.map(value => <option key={value} value={value}>{transactionLabel(value, t)}</option>)}</select>
        <input type="date" aria-label={t('Date · UTC (clear for all dates)', 'Дата · UTC (порожнє — всі дати)')} value={date} max={today()} onChange={event => change({ date: event.target.value })}/>
        <button type="button" className={styles.text} onClick={() => { setSearch(''); change({ query: '', status: '', kind: '', date: today() }) }}>{t('Reset filters', 'Скинути фільтри')}</button>
      </div>
      {state.status === 'error' ? <div className={styles.placeholder}><Feedback error={state.error}/><button type="button" className={styles.outline} onClick={reload}>{t('Retry', 'Повторити')}</button></div> : <>
        <div className={styles.scroll}><table className={`${styles.table} ${styles.compact}`} aria-busy={!data}>
          <thead><tr>{[t('Transaction ID', 'ID операції'), t('Date · UTC', 'Дата · UTC'), t('Client name', 'Клієнт'), t('Operation type', 'Тип операції'), t('Amount', 'Сума'), t('Currency', 'Валюта'), t('Status', 'Статус'), ''].map((label, index) => <th key={index} scope="col" className={index === 4 ? styles.number : undefined}>{label}</th>)}</tr></thead>
          <tbody>{data?.items.map(item => <tr key={item.id} aria-selected={item.id === selected}><td title={item.id}>{reference(item.id)}</td><td className={styles.date}>{new Date(item.createdAt).toLocaleString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })}</td><td>{item.clientName}</td><td>{transactionLabel(item.kind, t)}</td><td className={styles.number}>{amount(item.amount)}</td><td>{item.currency}</td><td><DeskBadge status={item.status}/></td>
            <td>{item.id === selected ? t('Selected', 'Обрано') : <button type="button" className={styles.text} onClick={() => select(item.id)}>{t('Inspect', 'Деталі')}</button>}</td></tr>)}
            {!data?.items.length && <tr><td colSpan={8} role="status">{data ? t('No transactions found.', 'Операцій не знайдено.') : t('Loading…', 'Завантаження…')}</td></tr>}</tbody>
        </table></div>
        {data && <Pager page={page} total={data.total} noun={['transactions', 'операцій']} onPage={next => change({ page: next })}/>}
      </>}
    </section>
    {row && open && <section className={`${styles.panel} ${styles.detail}`}><div><h2>{t('Transaction details', 'Деталі операції')}</h2><button type="button" className={styles.text} onClick={() => setOpen(false)}>{t('Close', 'Закрити')}</button></div>
      <dl className={styles.facts}><div><dt>ID</dt><dd>{row.id}</dd></div><div><dt>{t('Client', 'Клієнт')}</dt><dd><Link to={'/admin/clients/' + row.clientId}>{row.clientName}</Link></dd></div><div><dt>{t('Operation', 'Операція')}</dt><dd>{transactionLabel(row.kind, t)}</dd></div><div><dt>{t('Amount', 'Сума')}</dt><dd>{amount(row.amount)} {row.currency}</dd></div></dl>
      <p className={styles.muted}>{t('Posted ledger entries are immutable. Adjustments are separate operations with a reason and password confirmation; the history is in the client profile.', 'Проведені записи незмінні. Коригування — окремі операції з причиною та підтвердженням пароля; історія зберігається у профілі клієнта.')}</p></section>}
    {row && action !== null && <AdminConfirmation title={action ? t('Compensate transaction', 'Компенсувати операцію') : t('Flag transaction', 'Позначити операцію')} path={'/api/admin/transactions/' + row.id + '/actions'} payload={{ compensate: action }}
      onClose={() => setAction(null)} onDone={() => { setAction(null); reload() }}><p>{t('Reference', 'Операція')}: {row.id}</p>{action && <p>{t('Every ledger entry will be reversed in a new transaction. All affected accounts must have sufficient funds. The original transaction stays unchanged.', 'Кожен запис ledger буде компенсовано новою операцією. На всіх задіяних рахунках має вистачати коштів. Оригінальна операція зберігається.')}</p>}</AdminConfirmation>}
  </div>
}
