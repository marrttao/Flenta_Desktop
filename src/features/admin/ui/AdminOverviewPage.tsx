import { useCallback } from 'react'
import { useAuth } from '../../auth/providers/authContext'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { transactionLabel } from '../../banking/utils/transactionLabel'
import { adminApi } from '../api/adminApi'
import { useAdminLoad } from '../model/useAdmin'
import { AdminBadge, AdminState, SkeletonRows } from './AdminStates'
import styles from './Admin.module.css'

export function AdminOverviewPage() {
  const { request } = useAuth()
  const { text: t, locale } = useWorkspaceText()
  const dateLocale = locale.startsWith('en') ? 'en-GB' : locale
  const load = useCallback(() => adminApi.overview(request), [request])
  const { state, reload } = useAdminLoad('overview', load)
  const data = state.status === 'ready' ? state.data : undefined
  const loading = state.status === 'loading'
  const failed = state.status === 'error'
  const empty = data?.recentTransactions.length === 0
  const date = data ? new Date(data.date + 'T00:00:00Z').toLocaleDateString(dateLocale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) + ' · UTC' : '—'
  const integer = (value: number) => value.toLocaleString(locale)
  const metrics = [
    { label: t('Total Clients', 'Усього клієнтів'), value: data && integer(data.totalClients),
      caption: data?.totalClients === 0 ? t('No clients registered', 'Зареєстрованих клієнтів немає') : t('Registered clients', 'Зареєстровані клієнти'), icon: 'users-01' as const },
    { label: t('Verified KYC Clients', 'Клієнти з підтвердженим KYC'), value: data && integer(data.verifiedKycClients),
      caption: data?.verifiedKycClients ? t((data.verifiedKycClients / data.totalClients * 100).toFixed(1) + '% of all clients',
        (data.verifiedKycClients / data.totalClients * 100).toFixed(1) + '% усіх клієнтів')
        : t('No verified clients yet', 'Підтверджених клієнтів поки немає'), icon: 'user-check-01' as const },
    { label: t('Today’s Transactions', 'Операцій сьогодні'), value: data && integer(data.todayTransactions), caption: date, icon: 'refresh-ccw-01' as const },
  ]
  const activityCaption = loading ? t('Loading the latest activity…', 'Завантажуємо останню активність…')
    : failed ? t('Activity is currently unavailable', 'Дані про активність недоступні')
    : t('Latest activity across all clients', 'Остання активність усіх клієнтів')
  const activityCount = loading ? t('Loading transactions…', 'Завантажуємо операції…')
    : failed ? t('No activity loaded', 'Операції не завантажено')
    : empty ? t('0 transactions', '0 операцій')
    : t((data?.recentTransactions.length ?? 0) + ' most recent transactions', (data?.recentTransactions.length ?? 0) + ' останніх операцій')
  return <>
    <section className={styles.metrics} aria-label={t('Overview statistics', 'Загальна статистика')} aria-busy={loading}>
      {metrics.map(metric => <article key={metric.label} className={styles.metric}><FlowIcon name={metric.icon} size={20}/><h2>{metric.label}</h2>
        {loading ? <><span className={styles.metricSkeleton}/><span className={styles.skeleton}/></> : <><strong>{metric.value ?? '—'}</strong>
          <p>{failed ? t('Unavailable', 'Недоступно') : metric.caption}</p></>}</article>)}
    </section>
    <section className={styles.panel + ' ' + styles.overviewPanel}>
      <div className={styles.panelHeader}><div><h2>{t('Recent Transactions', 'Останні операції')}</h2>
        <p>{activityCaption}</p></div><span>{date}</span></div>
      <div className={styles.tableScroll}><table className={styles.table} aria-busy={loading}>
          <caption className={styles.srOnly}>{t('Recent transactions, times in UTC', 'Останні операції, час UTC')}</caption>
          <thead><tr>{[t('Date & Time', 'Дата й час'), t('Client', 'Клієнт'), t('Operation Type', 'Тип операції'), t('Amount + Currency', 'Сума й валюта'), t('Status', 'Статус')].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{loading ? <SkeletonRows rows={7} columns={5}/> : failed || empty ? <tr><td className={styles.stateCell} colSpan={5}>
            {failed ? state.forbidden ? <AdminState kind="forbidden"/> : <AdminState kind="error" retry={reload}
              title={t('We couldn’t load your overview', 'Не вдалося завантажити огляд')}
              description={t('Client statistics and recent transactions are unavailable. Please try again to load the latest information.', 'Статистика клієнтів і останні операції недоступні. Спробуй завантажити їх ще раз.')}/>
              : <AdminState kind="empty" emptyIcon="user" title={t('No transactions yet', 'Операцій поки немає')}
                description={t('Transactions will appear here when registered clients start using Flenta.', 'Операції з’являться тут, щойно зареєстровані клієнти почнуть користуватися Flenta.')}/>}
          </td></tr> : data?.recentTransactions.map(row => {
            const timestamp = new Date(row.createdAt)
            return <tr key={row.id}><td><time dateTime={row.createdAt}>{timestamp.toLocaleDateString(dateLocale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}<small>{timestamp.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })} UTC</small></time></td>
              <td title={row.clientEmail ?? row.clientId}>{row.clientName}</td><td>{transactionLabel(row.kind, t)}</td>
              <td className={styles.amount}>{row.amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {row.currency}</td><td><AdminBadge status={row.status}/></td></tr>
          })}</tbody>
        </table></div>
      <div className={styles.tableFooter}><span>{activityCount}</span><span>{t('All times in UTC', 'Увесь час в UTC')}</span></div>
    </section>
  </>
}
