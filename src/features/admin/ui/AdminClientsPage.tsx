import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/providers/authContext'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { Icon } from '../../workspace/ui/Icon'
import { adminApi } from '../api/adminApi'
import { useAdminLoad } from '../model/useAdmin'
import { AdminBadge, AdminState, SkeletonRows } from './AdminStates'
import styles from './Admin.module.css'

function pagesAround(page: number, total: number): (number | string)[] {
  const pages = Array.from(new Set([1, page - 1, page, page + 1, page <= 2 ? 3 : page >= total - 1 ? total - 2 : page, total]))
    .filter(p => p >= 1 && p <= total).sort((a, b) => a - b)
  return pages.flatMap((p, index) => index && p - pages[index - 1] > 1 ? ['gap-' + p, p] : [p])
}

export function AdminClientsPage() {
  const { request } = useAuth()
  const { text: t, locale } = useWorkspaceText()
  const [search, setSearch] = useState('')
  const [email, setEmail] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => {
    if (search.trim() === email) return
    const timer = setTimeout(() => { setEmail(search.trim()); setPage(1) }, 300)
    return () => clearTimeout(timer)
  }, [search, email])
  const load = useCallback(() => adminApi.clients(request, email, page), [request, email, page])
  const { state, reload } = useAdminLoad('clients:' + email + ':' + page, load)
  const data = state.status === 'ready' ? state.data : undefined
  const loading = state.status === 'loading' || email !== search.trim()
  const failed = state.status === 'error'
  const empty = data?.total === 0
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : page
  useEffect(() => {
    if (data && page > totalPages) setPage(totalPages)
  }, [data, page, totalPages])
  const integer = (value: number) => value.toLocaleString(locale)
  const clearSearch = () => { setSearch(''); setEmail(''); setPage(1) }
  const directoryCaption = loading ? t('Loading client information…', 'Завантажуємо інформацію про клієнтів…')
    : failed ? t('Directory is currently unavailable', 'Список клієнтів недоступний')
    : empty ? email ? t('No matches for your email search', 'За цією адресою немає збігів') : t('No registered clients yet', 'Зареєстрованих клієнтів поки немає')
    : t(integer(data?.totalClients ?? 0) + ' registered clients', integer(data?.totalClients ?? 0) + ' зареєстрованих клієнтів')
  let clientCount = t('Client count unavailable', 'Кількість клієнтів недоступна')
  if (loading) clientCount = t('Loading clients…', 'Завантажуємо клієнтів…')
  else if (empty) clientCount = email ? t('0 matching clients', '0 клієнтів за запитом') : t('0 clients', '0 клієнтів')
  else if (data) {
    const first = (page - 1) * data.pageSize + 1
    const last = Math.min(page * data.pageSize, data.total)
    clientCount = t(`Showing ${first}–${last} of ${integer(data.total)} clients`, `Показано ${first}–${last} із ${integer(data.total)} клієнтів`)
  }
  return <section className={styles.panel + ' ' + styles.clientsPanel}>
    <div className={styles.clientsHeader}><div><h2>{t('All Clients', 'Усі клієнти')}</h2>
      <p>{directoryCaption}</p></div>
      <form role="search" onSubmit={event => { event.preventDefault(); setEmail(search.trim()); setPage(1) }}>
        <label htmlFor="admin-email-search">{t('Search by email', 'Пошук за email')}</label>
        <div className={styles.searchInput}><input id="admin-email-search" type="search" maxLength={254} value={search} onChange={event => setSearch(event.target.value)}
          placeholder={t('Enter an email address', 'Введи адресу електронної пошти')}/><Icon name="search" size={18}/></div>
      </form></div>
    <div className={styles.tableScroll}><table className={styles.table} aria-busy={loading}>
        <caption className={styles.srOnly}>{t('Clients and verification status', 'Клієнти та статус перевірки')}</caption>
        <thead><tr>{[t('Name', 'Ім’я'), t('Email', 'Email'), t('Email Verification', 'Підтвердження email'), t('KYC Status', 'Статус KYC')].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{loading ? <SkeletonRows rows={8} columns={4}/> : failed || empty ? <tr><td className={styles.stateCell} colSpan={4}>
          {failed ? state.forbidden ? <AdminState kind="forbidden"/> : <AdminState kind="error" retry={reload}
            title={t('We couldn’t load your clients', 'Не вдалося завантажити список клієнтів')}
            description={t('The client directory is temporarily unavailable. Please try again to view client and verification information.', 'Список клієнтів тимчасово недоступний. Спробуй ще раз, щоб переглянути клієнтів і статус перевірки.')}/>
            : email ? <AdminState kind="empty" retry={clearSearch} actionLabel={t('Clear search', 'Очистити пошук')}
              title={t('No matching clients', 'Клієнтів за запитом не знайдено')}
              description={t(`No clients match “${email}”. Check the email address or clear your search to see all clients.`, `За запитом «${email}» клієнтів немає. Перевір адресу або очисть пошук.`)}/>
              : <AdminState kind="empty" emptyIcon="user" title={t('No clients registered yet', 'Зареєстрованих клієнтів поки немає')}
                description={t('New clients will appear here after they register in Flenta. Their email and KYC statuses will be shown automatically.', 'Нові клієнти з’являться тут після реєстрації у Flenta. Статуси email і KYC відобразяться автоматично.')}/>}
        </td></tr> : data?.items.map(client => <tr key={client.id}>
          <td title={client.id}><Link to={'/admin/clients/' + client.id}>{client.displayName} ↗</Link></td><td>{client.email ?? '—'}</td>
          <td><AdminBadge status={client.emailConfirmed ? 'Verified' : 'NotVerified'}/></td><td><AdminBadge status={client.kycStatus === 'Rejected' ? 'VerificationRejected' : client.kycStatus}/></td>
        </tr>)}</tbody>
      </table></div>
    <div className={styles.tableFooter}><span>{clientCount}</span>
      <nav className={styles.pagination} aria-label={t('Client pages', 'Сторінки клієнтів')}>
        <button type="button" disabled={loading || page <= 1} aria-label={t('Previous page', 'Попередня сторінка')} onClick={() => setPage(value => value - 1)}>‹</button>
        {pagesAround(page, totalPages).map(p => typeof p === 'string' ? <span key={p}>…</span> : <button type="button" key={p}
          disabled={loading} aria-label={t('Page ' + p, 'Сторінка ' + p)} aria-current={page === p ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>)}
        <button type="button" disabled={loading || !data || page >= totalPages} aria-label={t('Next page', 'Наступна сторінка')} onClick={() => setPage(value => value + 1)}>›</button>
      </nav></div>
  </section>
}
