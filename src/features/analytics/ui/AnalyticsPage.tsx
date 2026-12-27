import { useState } from 'react'
import { Link } from 'react-router-dom'
import { transactionLabel, transactionStatus } from '../../banking/utils/transactionLabel'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import ui from '../../workspace/ui/Workspace.module.css'
import { change, monthPeriods, shortDate, summarize, type Category, type Period } from '../../transactions/model/activity.js'
import { useActivity } from '../../transactions/model/useActivity'
import styles from './Analytics.module.css'

const currency = 'UAH'
const colors = ['var(--chart-1)', 'url(#analytics-second)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)']
const radius = 91

function Donut({ categories, selected, label }: { categories: Category[]; selected: string; label: string }) {
  const length = 2 * Math.PI * radius
  const gap = categories.length > 1 ? 2 : 0
  const arcs = categories.map((item, index) => ({ ...item, index, start: categories.slice(0, index).reduce((sum, other) => sum + other.share, 0) }))
  return <svg width="204" height="204" viewBox="0 0 204 204" role="img" aria-label={label}>
    <defs><linearGradient id="analytics-second" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#d6ceff"/><stop offset=".5" stopColor="#a99aff"/><stop offset="1" stopColor="#5c4fc4"/></linearGradient></defs>
    {!categories.length && <circle cx="102" cy="102" r={radius} fill="none" stroke="var(--line)" strokeWidth="22"/>}
    {arcs.filter(item => !selected || item.kind === selected).map(item => <circle key={item.kind} cx="102" cy="102" r={radius} fill="none" stroke={colors[item.index % colors.length]} strokeWidth="22"
      strokeDasharray={`${Math.max(1, item.share * length - gap)} ${length}`} strokeDashoffset={-item.start * length} transform="rotate(-90 102 102)"/>)}
  </svg>
}

export function AnalyticsPage() {
  const { text: t, locale, money } = useWorkspaceText()
  const [back, setBack] = useState(0)
  const [view, setView] = useState<'spending' | 'income'>('spending')
  const [category, setCategory] = useState('')
  const { current, previous } = monthPeriods(back)
  const now = useActivity(current.from, current.through)
  const before = useActivity(previous.from, previous.through)
  const total = summarize(now.rows, now.ownIds, currency)
  const compared = summarize(before.rows, before.ownIds, currency)
  const selected = total.categories.find(item => item.kind === category)
  const monthName = (value: string) => { const name = new Date(value + 'T00:00:00').toLocaleDateString(locale, { month: 'long' }); return name[0].toUpperCase() + name.slice(1) }
  const range = (period: Period) => `1–${Number(period.through.slice(-2))} ${monthName(period.from)}`
  const percent = (value: number) => new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 }).format(Math.abs(value))
  const compare = (value: number, old: number, against: string) => {
    const difference = before.ready ? change(value, old) : null
    if (difference === null) return t('No earlier period to compare', 'Немає даних для порівняння')
    if (Math.abs(difference) < .05) return `${t('Same as', 'Стільки ж, як')} ${against}`
    return `${percent(difference)}% ${difference < 0 ? t('less than', 'менше, ніж') : t('more than', 'більше, ніж')} ${against}`
  }
  const incomeChange = before.ready ? change(total.received, compared.received) : null
  const incomeText = incomeChange === null ? t('No earlier period to compare', 'Немає даних для порівняння')
    : Math.abs(incomeChange) < .05 ? `${t('Same as', 'Стільки ж, як')} ${range(previous)}` : `${incomeChange < 0 ? '−' : '+'}${percent(incomeChange)}% ${t('compared with', 'порівняно з')} ${range(previous)}`
  const button = (active: boolean) => `${active ? ui.action : ui.outline} ${ui.compact}`
  const error = now.error || before.error

  return <WorkspaceLayout section="home" back={{ to: '/', label: t('Home', 'Головна') }} title={t('Analytics', 'Аналітика')}
    subtitle={t('Track your spending and income in Ukrainian hryvnia.', 'Стеж за витратами й надходженнями у гривні.')}>
    <div className={styles.controls}>
      <p>{t('Reporting period', 'Звітний період')}  ·  {shortDate(current.from)}–{shortDate(current.through)}</p>
      <div role="group" aria-label={t('Month', 'Місяць')}>{[0, 1].map(value => <button key={value} type="button" aria-pressed={back === value} className={button(back === value)} onClick={() => { setBack(value); setCategory('') }}>{monthName(monthPeriods(value).current.from)}</button>)}</div>
    </div>
    <div className={styles.views} role="group" aria-label={t('View', 'Вигляд')}>
      <button type="button" aria-pressed={view === 'spending'} className={button(view === 'spending')} onClick={() => setView('spending')}>{t('Spending', 'Витрати')}</button>
      <button type="button" aria-pressed={view === 'income'} className={button(view === 'income')} onClick={() => setView('income')}>{t('Income', 'Надходження')}</button>
    </div>
    <Feedback error={error}/>
    {error && <button type="button" className={ui.button} onClick={() => { now.reload(); before.reload() }}>{t('Retry', 'Повторити')}</button>}
    <div className={styles.columns}>
      {view === 'spending' ? <section className={styles.panel}>
        <h2>{selected ? transactionLabel(selected.kind, t) : t('Spending by category', 'Витрати за категоріями')}</h2>
        <div className={styles.breakdown}>
          <div className={styles.donut}>
            <div><Donut categories={total.categories} selected={selected?.kind ?? ''} label={t('Spending by category', 'Витрати за категоріями')}/>
              <p><strong>{now.ready ? money(selected?.amount ?? total.spent, currency) : '…'}</strong><small>{selected ? transactionLabel(selected.kind, t) : t('Total spent', 'Усього витрачено')}</small></p></div>
            {selected ? <span className={styles.shareNote}>{Math.round(selected.share * 100)}% {t('of', 'від')} {money(total.spent, currency)} {t('spent', 'витрат')}</span>
              : <span>{compare(total.spent, compared.spent, `${shortDate(previous.from)}–${shortDate(previous.through)}`)}</span>}
          </div>
          <div className={styles.legend}>
            <h3>{t('Category breakdown', 'Розподіл за категоріями')}</h3>
            {total.categories.length ? <ul>{total.categories.map((item, index) => <li key={item.kind}><button type="button" aria-pressed={item.kind === category} onClick={() => setCategory(item.kind === category ? '' : item.kind)}>
              <svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill={index === 1 ? '#a99aff' : colors[index % colors.length]}/></svg>
              <span>{transactionLabel(item.kind, t)}</span><strong>{money(item.amount, currency)} · {Math.round(item.share * 100)}%</strong>
            </button></li>)}</ul> : <p>{now.ready ? t('No completed spending in this period.', 'За цей період немає завершених витрат.') : t('Loading…', 'Завантаження…')}</p>}
            {selected && <button type="button" className={`${ui.outline} ${ui.compact} ${styles.allCategories}`} onClick={() => setCategory('')}>{t('All categories', 'Усі категорії')}</button>}
          </div>
        </div>
      </section> : <section className={styles.panel}>
        <h2 className={styles.received}>{money(total.received, currency)} {t('received', 'надійшло')}</h2>
        <p className={styles.receivedNote}>{incomeText}</p>
        <div className={styles.income}>{total.income.length ? total.income.map(({ row, amount }) => <article key={row.id}>
          <div><strong>{transactionLabel(row.kind, t)}</strong><small>{shortDate(row.createdAt)} · {new Date(row.createdAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}</small></div>
          <div><b>+{money(amount, currency)}</b><small>{t('Income', 'Надходження')}</small><i>{transactionStatus(row.status, t)}</i></div>
        </article>) : <p className={styles.receivedNote}>{now.ready ? t('No income in this period.', 'За цей період надходжень немає.') : t('Loading…', 'Завантаження…')}</p>}</div>
      </section>}
      <aside className={styles.flow}>
        <h2>{t('Cash flow', 'Рух коштів')}</h2>
        <div className={styles.value}><small>{t('Income', 'Надходження')}</small><strong>{money(total.received, currency)}</strong></div>
        <p>{incomeText}</p>
        <div className={styles.value}><small>{t('Expenses', 'Витрати')}</small><strong>{money(total.spent, currency)}</strong></div>
        <p className={styles.centered}>{compare(total.spent, compared.spent, range(previous))}</p>
        <Link className={`${ui.outline} ${ui.compact}`} to="/transactions">{t('View transactions', 'Переглянути операції')}</Link>
      </aside>
    </div>
  </WorkspaceLayout>
}
