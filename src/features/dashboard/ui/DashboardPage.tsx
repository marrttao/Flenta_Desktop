import { Link, useNavigate } from 'react-router-dom'
import { useDashboard, type DashboardModel, type Transaction } from '../model/useDashboard'
import { transactionLabel, transactionStatus } from '../../banking/utils/transactionLabel'
import { change, monthPeriods } from '../../transactions/model/activity.js'
import { useResource } from '../../workspace/model/useResource'
import type { IconName } from '../../workspace/ui/Icon'
import { DashboardLayout, Icon } from './DashboardLayout'
import { useCardPreferences } from '../../cards/model/cardPreferences'
import styles from './Dashboard.module.css'

function BalanceCard({ model: m }: { model: DashboardModel }) {
  const account = m.activeAccount
  const card = m.activeCard
  const { hidden } = useCardPreferences(m.user?.id, card?.id)
  return <section className={styles.card} aria-label={m.text('Current account', 'Поточний рахунок')}>
    <span className={styles.cardBrand}>Flenta</span>
    <span className={styles.cardBalance}>{m.user && m.loaded && account ? hidden ? '•••••• ' + account.currency : m.format(account.balance, account.currency) : '—'}</span>
    {card && <span className={styles.cardExpiry}>{String(card.expiryMonth).padStart(2, '0')}/{String(card.expiryYear).slice(-2)}</span>}
    <Link to="/cards" className={styles.otherCards}>{m.text('Other cards', 'Інші картки')}<Icon name="grid" size={26}/></Link>
  </section>
}

interface PreviousAnalytics { currencies: { currency: string; expenses: number }[] }

function SpendingWidget({ model: m }: { model: DashboardModel }) {
  const t = m.text
  const currency = m.activeAccount?.currency ?? 'UAH'
  const { current, previous } = monthPeriods(0)
  const { state } = useResource<PreviousAnalytics>(`/api/finance/analytics?from=${previous.from}&through=${previous.through}`)
  const spending = m.analytics?.currencies.find(c => c.currency === currency)
  const hasData = Boolean(spending && spending.expenses > 0)
  const month = (date: string, options: Intl.DateTimeFormatOptions) => new Date(date + 'T00:00:00').toLocaleDateString(m.locale, options)
  const days = (period: { from: string; through: string }) => `1–${Number(period.through.slice(-2))} ${month(period.from, { month: 'long' })}`
  const before = state.status === 'ready' ? state.data.currencies.find(c => c.currency === currency)?.expenses ?? 0 : 0
  const difference = hasData && spending ? change(spending.expenses, before) : null
  return <section className={styles.spending}>
    <header className={styles.widgetHeader}>
      <div className={styles.widgetTitle}><span className={styles.widgetIcon}><Icon name="coins" size={18}/></span>
        <div><h2>{t('Monthly Spending', 'Витрати за місяць')}</h2><small>{month(current.from, { month: 'long', year: 'numeric' })}</small></div></div>
      <span className={styles.pill}>{hasData ? month(current.from, { month: 'short' }) : t('No Data', 'Немає даних')}</span>
    </header>
    <div className={styles.widgetBody}>
      {m.analyticsError ? <p role="alert">{m.analyticsError}</p> : <>
        <span className={styles.illustration}><Icon name="card" size={18}/></span>
        <div>{hasData && spending ? <><strong>{m.money(spending.expenses, currency)} {t('spent', 'витрачено')}</strong>
          <p>{t('Card purchases', 'Покупок карткою')}: {spending.purchases} · {days(current)}</p></>
          : <><strong>{t('No spending data available', 'Даних про витрати поки немає')}</strong>
            <p>{t('Your monthly spending summary will appear here once transactions are processed.', 'Огляд витрат за місяць з’явиться тут після обробки операцій.')}</p></>}</div>
      </>}
    </div>
    <footer className={styles.widgetFooter}>
      <span>{difference === null ? t('Check back later for your summary.', 'Зазирни пізніше, щоб побачити підсумок.')
        : Math.round(difference) === 0 ? `${t('Same as', 'Стільки ж, як')} ${days(previous)}` : `${Math.abs(Math.round(difference))}% ${difference < 0 ? t('less than', 'менше, ніж') : t('more than', 'більше, ніж')} ${days(previous)}`}</span>
      <Link className={styles.widgetLink} to={m.user ? '/analytics' : '/#recent-transactions'}>{t('View analytics', 'До аналітики')}<Icon name="arrow" size={18}/></Link>
    </footer>
  </section>
}

function counterparty(row: Transaction, m: DashboardModel) {
  if (row.destinationIban) return `IBAN ···· ${row.destinationIban.slice(-4)}`
  if (row.destinationAccountId && m.accounts.some(a => a.id === row.destinationAccountId) && row.kind !== 'TopUp') return m.text('My account', 'Мій рахунок')
  return 'Flenta'
}


const statusClass: Record<string, string> = { Completed: styles.statusCompleted, Pending: styles.statusPending, Rejected: styles.statusRejected }

function RecentTransactions({ model: m }: { model: DashboardModel }) {
  const t = m.text
  const locale = m.locale
  const tableAmount = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const rows = m.transactions.slice(0, 10)
  const currency = m.activeAccount?.currency || rows[0]?.currency || 'UAH'
  return <section id="recent-transactions">
    <div className={styles.sectionHead}><h2 className={styles.sectionTitle}>{t('Recent transactions:', 'Останні операції:')}</h2>
      <Link className={styles.viewAll} to="/transactions">{t('View all', 'Усі операції')} ›</Link></div>
    <table className={styles.table}>
      <colgroup><col style={{ width: '20.9%' }}/><col style={{ width: '21.5%' }}/><col style={{ width: '21.5%' }}/><col style={{ width: '17.2%' }}/><col style={{ width: '18.9%' }}/></colgroup>
      <thead><tr><th>{t('Date', 'Дата')}</th><th>{t('Recipient', 'Одержувач')}</th><th>{t('Category', 'Категорія')}</th><th>{t('Amount', 'Сума')} ({currency})</th><th>{t('Status', 'Статус')}</th></tr></thead>
      <tbody>{rows.length ? rows.map(row => <tr key={row.id}>
        <td className={styles.date}>{new Date(row.createdAt).toLocaleDateString(locale, { month: 'short', day: '2-digit', year: 'numeric' })}</td>
        <td>{counterparty(row, m)}</td>
        <td>{transactionLabel(row.kind, t)}</td>
        <td>{tableAmount.format(row.amount)}{row.currency !== currency && ` ${row.currency}`}</td>
        <td><span className={`${styles.status} ${statusClass[row.status] || styles.statusOther}`}>{transactionStatus(row.status, t)}</span></td>
      </tr>) : <tr className={styles.emptyRow}><td colSpan={5}>{m.loading ? t('Loading transactions…', 'Завантажуємо операції…') : t('Your top-ups, transfers and purchases will appear here.', 'Тут з’являться твої поповнення, перекази та покупки.')}</td></tr>}</tbody>
    </table>
  </section>
}

interface Rates { uahPerUnit: Record<string, number> }

function ExchangeRates({ model: m }: { model: DashboardModel }) {
  const t = m.text
  const { state } = useResource<Rates>('/api/finance/rates')
  return <section className={styles.ratesPanel}>
    <div className={styles.ratesHead}><h2>{t('Exchange rates', 'Курси валют')}</h2><span>{t('Indicative rates per 1 unit', 'Орієнтовний курс за 1 одиницю')}</span></div>
    <div className={styles.ratesRow}>
      {['USD', 'EUR'].map(code => <strong key={code}>{code}&nbsp; · &nbsp;{state.status === 'ready' && state.data.uahPerUnit[code] ? m.money(state.data.uahPerUnit[code], 'UAH') : '—'}</strong>)}
      <Link to="/exchange">{t('Open currency exchange', 'До обміну валют')} ›</Link>
    </div>
  </section>
}

interface QuickAction { icon: IconName; title: string; description: string; to: string }

function ActionList({ actions, disabled }: { actions: QuickAction[]; disabled?: boolean }) {
  const navigate = useNavigate()
  return <>{actions.map(action => <button key={action.icon} type="button" className={styles.action} disabled={disabled} onClick={() => navigate(action.to)}>
    <span className={styles.actionIcon}><Icon name={action.icon} size={18}/></span>
    <span className={styles.actionText}><strong>{action.title}</strong><small>{action.description}</small></span>
    <Icon name="arrow" size={18}/>
  </button>)}</>
}

function QuickActions({ model: m }: { model: DashboardModel }) {
  const t = m.text
  return <div>
    <section>
      <h2 className={styles.sectionTitle}>{t('Quick actions', 'Швидкі дії')}</h2>
      <div className={styles.actions}><ActionList disabled={!m.user} actions={[
        { icon: 'coins', title: t('Top Up', 'Поповнення'), description: t('Add funds to your account', 'Додай кошти на рахунок'), to: '/top-up' },
        { icon: 'transfer', title: t('Transfer', 'Переказ'), description: t('Send money to contacts', 'Надсилай кошти іншим'), to: '/transfers' },
        { icon: 'phonePlus', title: t('Mobile Top Up', 'Поповнення мобільного'), description: t('Recharge your phone plan', 'Поповни рахунок телефону'), to: '/payments?kind=mobile' },
        { icon: 'exchange', title: t('Buy Currency', 'Купити валюту'), description: t('Exchange UAH, USD and EUR', 'Обмінюй UAH, USD та EUR'), to: '/exchange' },
      ]}/></div>
    </section>
    <section className={styles.services}>
      <h2>{t('Services', 'Сервіси')}</h2>
      <ActionList disabled={!m.user} actions={[
        { icon: 'help', title: t('Statement', 'Виписка'), description: t('Download your monthly CSV', 'Завантаж виписку за місяць у CSV'), to: '/statement' },
        { icon: 'cardRefresh', title: t('Loan repayment', 'Погашення кредиту'), description: t('Manage upcoming payments', 'Керуй майбутніми платежами'), to: '/payments?kind=loan' },
        { icon: 'savings', title: t('Piggy bank', 'Скарбничка'), description: t('Save for your goals', 'Відкладай на свої цілі'), to: '/savings' },
      ]}/>
    </section>
  </div>
}

export function DashboardPage() {
  const m = useDashboard()
  return <DashboardLayout model={m}>
    <div className={styles.row}><BalanceCard model={m}/><SpendingWidget model={m}/></div>
    <div className={`${styles.row} ${styles.lower}`}><div><RecentTransactions model={m}/><ExchangeRates model={m}/></div><QuickActions model={m}/></div>
  </DashboardLayout>
}
