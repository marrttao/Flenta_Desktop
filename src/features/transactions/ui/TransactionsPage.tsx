import { useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import type { Transaction } from '../../dashboard/model/useDashboard'
import { transactionLabel, transactionStatus } from '../../banking/utils/transactionLabel'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import { Icon } from '../../workspace/ui/Icon'
import ui from '../../workspace/ui/Workspace.module.css'
import { activityEntry, matchesQuery, monthPeriods, shortDate, type Direction } from '../model/activity.js'
import { useActivity } from '../model/useActivity'
import styles from './Transactions.module.css'

type Filter = 'all' | 'incoming' | 'outgoing'
const pageSize = 8
const statusClass: Record<string, string> = { Completed: styles.completed, Pending: styles.pending, Rejected: styles.rejected }
const signs: Record<Direction, string> = { incoming: '+', outgoing: '−', internal: '' }

export function TransactionsPage() {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const currency = ['USD', 'EUR'].includes(params.get('currency') || '') ? params.get('currency')! : 'UAH'
  const query = params.get('q')?.trim() || ''
  return <History key={currency + ':' + query} currency={currency} initialQuery={query} initialCategory={params.get('category') || ''}/>
}

function History({ currency, initialQuery, initialCategory }: { currency: string; initialQuery: string; initialCategory: string }) {
  const { text: t, money } = useWorkspaceText()
  const [, setParams] = useSearchParams()
  const initial = useMemo(() => monthPeriods(0).current, [])
  const [period, setPeriod] = useState(initial)
  const [editingPeriod, setEditingPeriod] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState(initialCategory)
  const [choosing, setChoosing] = useState(false)
  const [page, setPage] = useState(0)
  const { rows, ownIds, ready, error, reload } = useActivity(period.from, period.through)

  const recipient = (row: Transaction) => row.destinationIban ? `IBAN ···· ${row.destinationIban.slice(-4)}` : 'Flenta'
  const all = rows.flatMap(row => { const entry = activityEntry(row, ownIds, currency); return entry ? [{ row, ...entry }] : [] })
  const categories = [...new Set(all.map(item => item.row.kind))]
  const shown = all.filter(item => (filter === 'all' || item.direction === filter) && (!category || item.row.kind === category)
    && matchesQuery([recipient(item.row), transactionLabel(item.row.kind, t), item.row.memo, item.row.destinationIban, item.row.id, item.amount, money(item.amount, currency)], query))
  const pages = Math.max(1, Math.ceil(shown.length / pageSize))
  const current = Math.min(page, pages - 1)
  const periodChanged = period.from !== initial.from || period.through !== initial.through
  const filtered = Boolean(query.trim() || category || periodChanged || filter !== 'all')
  const reset = () => { setPeriod(initial); setFilter('all'); setQuery(''); setCategory(''); setChoosing(false); setEditingPeriod(false); setPage(0); if (initialQuery) setParams(currency === 'UAH' ? {} : { currency }) }
  const heading = choosing ? t('Choose category', 'Обери категорію') : query.trim() ? t('Search results', 'Результати пошуку')
    : category ? transactionLabel(category, t) : periodChanged ? t('Date range', 'Період') : t('Recent transactions', 'Останні операції')
  const names: Record<string, [string, string]> = { UAH: ['Ukrainian hryvnia', 'гривні'], USD: ['US dollars', 'доларах США'], EUR: ['euros', 'євро'] }
  const symbol = money(0, currency).split(/\s/).pop()
  const filters: [Filter, string][] = [['all', t('All transactions', 'Усі операції')], ['incoming', t('Incoming', 'Надходження')], ['outgoing', t('Outgoing', 'Витрати')]]

  return <WorkspaceLayout section="home" title={t('Transactions', 'Операції')} homeBreadcrumb
    subtitle={t(`Review your recent account activity in ${names[currency][0]}.`, `Переглядай останні операції у ${names[currency][1]}.`)}>
    <Feedback error={error}/>
    {error && <button type="button" className={ui.button} onClick={reload}>{t('Retry', 'Повторити')}</button>}
    <div className={styles.columns}>
      <section className={styles.history}>
        <h2>{heading}</h2>
        <div className={styles.filters} role="group" aria-label={t('Direction', 'Напрям')}>
          {filters.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} className={`${filter === id && !category && !query.trim() && !periodChanged && !choosing || filter === id && id !== 'all' ? ui.action : ui.outline} ${ui.compact}`}
            onClick={() => { setFilter(id); setPage(0) }}>{label}</button>)}
        </div>
        <div className={styles.scroll}><table className={styles.table}>
          <colgroup><col style={{ width: '20.2%' }}/><col style={{ width: '20.8%' }}/><col style={{ width: '20.8%' }}/><col style={{ width: '18.9%' }}/><col style={{ width: '19.3%' }}/></colgroup>
          <thead><tr><th>{t('Date', 'Дата')}</th><th>{t('Recipient', 'Одержувач')}</th><th>{t('Category', 'Категорія')}</th><th>{t('Amount', 'Сума')} ({symbol})</th><th>{t('Status', 'Статус')}</th></tr></thead>
          <tbody>{shown.slice(current * pageSize, (current + 1) * pageSize).map(({ row, amount, direction }) => <tr key={row.id}>
            <td className={styles.date}>{shortDate(row.createdAt)}</td><td>{recipient(row)}</td><td>{transactionLabel(row.kind, t)}</td>
            <td>{signs[direction]}{money(amount, currency)}</td>
            <td><span className={`${styles.status} ${statusClass[row.status] ?? ''}`}>{transactionStatus(row.status, t)}</span></td>
          </tr>)}
          {!shown.length && <tr><td colSpan={5} className={styles.empty}>{!ready && !error ? t('Loading transactions…', 'Завантажуємо операції…') : t('No matching transactions.', 'Операцій не знайдено.')}</td></tr>}</tbody>
        </table></div>
        {pages > 1 && <nav className={styles.pages} aria-label={t('Transaction pages', 'Сторінки операцій')}>
          <button type="button" className={`${ui.outline} ${ui.compact}`} disabled={current === 0} onClick={() => setPage(current - 1)}>{t('Previous', 'Попередня')}</button>
          <span>{current + 1} / {pages}</span>
          <button type="button" className={`${ui.outline} ${ui.compact}`} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>{t('Next', 'Наступна')}</button>
        </nav>}
        <p className={styles.count} role="status">{t('Showing', 'Показано')} {shown.length} {t('of', 'з')} {all.length} {t('transactions', 'операцій')} · {currency} ({symbol})</p>
        <p className={styles.note}>{t('Pending and failed payments are excluded from spending totals.', 'Незавершені та відхилені платежі не входять до суми витрат.')}</p>
      </section>
      <aside className={styles.tools}>
        <h2>{t('Search & filters', 'Пошук і фільтри')}</h2>
        <label className={styles.search}>{t('Search transactions', 'Пошук операцій')}
          <span><Icon name="search" size={24}/><input type="search" maxLength={100} value={query} placeholder={t('Recipient, amount or reference', 'Одержувач, сума або номер')} onChange={event => { setQuery(event.target.value); setPage(0) }}/></span>
        </label>
        <p className={styles.hint}>{query.trim() ? `${t('Showing matches for', 'Збіги за запитом')} “${query.trim()}”` : t('Search within the selected dates', 'Пошук у межах обраних дат')}</p>
        <h3>{t('Date range', 'Період')}</h3>
        {editingPeriod ? <form className={styles.period} onSubmit={event => {
          event.preventDefault(); const data = new FormData(event.currentTarget)
          const from = String(data.get('from')), through = String(data.get('through'))
          if (from <= through) { setPeriod({ from, through }); setEditingPeriod(false); setPage(0) }
        }}>
          <input name="from" type="date" required defaultValue={period.from} aria-label={t('From', 'Від')}/><input name="through" type="date" required defaultValue={period.through} aria-label={t('Through', 'До')}/>
          <button className={`${ui.action} ${ui.compact}`}>{t('Apply', 'Застосувати')}</button>
        </form> : <button type="button" className={`${periodChanged ? ui.action : ui.outline} ${ui.compact} ${styles.wide}`} onClick={() => setEditingPeriod(true)}>{shortDate(period.from)}–{shortDate(period.through)}</button>}
        <h3>{t('Category', 'Категорія')}</h3>
        {choosing ? <div className={styles.categories}>{categories.length ? categories.map(kind => <button key={kind} type="button" className={`${ui.outline} ${ui.compact}`} onClick={() => { setCategory(kind); setChoosing(false); setPage(0) }}>{transactionLabel(kind, t)}</button>)
          : <button type="button" className={`${ui.outline} ${ui.compact} ${styles.wide}`} onClick={() => setChoosing(false)}>{t('All categories', 'Усі категорії')}</button>}</div>
          : <button type="button" className={`${category ? ui.action : ui.outline} ${ui.compact} ${styles.wide}`} onClick={() => { setCategory(''); setChoosing(true) }}>{category ? transactionLabel(category, t) : t('All categories', 'Усі категорії')}</button>}
        <button type="button" className={`${ui.outline} ${ui.compact} ${styles.wide} ${styles.clear}`} disabled={!filtered && !choosing} onClick={reset}>{t('Clear search & filters', 'Скинути пошук і фільтри')}</button>
        <Link className={styles.statement} to="/statement">{t('View statement', 'Переглянути виписку')}</Link>
        <Link className={styles.currency} to={currency === 'UAH' ? '/transactions?currency=USD' : '/transactions'}>{currency === 'UAH' ? t('View USD activity', 'Операції в USD') : t('Back to UAH transactions', 'Назад до операцій у UAH')} ›</Link>
      </aside>
    </div>
  </WorkspaceLayout>
}
