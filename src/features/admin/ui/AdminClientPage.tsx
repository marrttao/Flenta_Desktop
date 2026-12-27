import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import type { ClientDetail } from '../model/workflowTypes'
import { AdminConfirmation } from './AdminConfirmation'
import { AdminToggle, DeskBadge } from './AdminDesk'
import styles from './AdminDesk.module.css'

interface Action { title: string; path: string; payload: object; preview: string; reason?: string }

export function AdminClientPage() {
  const { id } = useParams()
  const { text: t, format, locale } = useWorkspaceText()
  const { state, reload } = useResource<ClientDetail>('/api/admin/clients/' + id)
  const [action, setAction] = useState<Action | null>(null)
  const [accountId, setAccount] = useState('')
  const [credit, setCredit] = useState(true)
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  if (state.status === 'loading') return <p role="status">{t('Loading client…', 'Завантажуємо клієнта…')}</p>
  if (state.status === 'error') return <div className={styles.desk}><Feedback error={state.error}/><div><button type="button" className={styles.outline} onClick={reload}>{t('Retry', 'Повторити')}</button></div></div>
  const d = state.data
  const name = d.identity?.fullName || d.client.displayName
  const account = d.accounts.find(item => item.id === accountId) ?? d.accounts[0]
  const base = '/api/admin/clients/' + id
  const controls = (patch: Partial<{ blocked: boolean; cardsFrozen: boolean }>) => setAction({ title: t('Confirm account controls', 'Підтвердити обмеження'), path: base + '/controls', payload: patch,
    preview: `${t('Account blocked', 'Рахунок заблоковано')}: ${patch.blocked ?? d.blocked ? t('yes', 'так') : t('no', 'ні')} · ${t('Cards frozen', 'Картки заморожено')}: ${patch.cardsFrozen ?? d.cardsFrozen ? t('yes', 'так') : t('no', 'ні')}` })
  const fields: [string, string | null | undefined][] = [[t('Full legal name', 'Повне ім’я'), name], [t('Tax ID (RNOKPP)', 'РНОКПП'), d.identity?.taxNumber], [t('Email address', 'Електронна пошта'), d.client.email], [t('Phone number', 'Номер телефону'), d.phone], [t('Date of birth', 'Дата народження'), d.identity?.dateOfBirth], [t('Country of residence', 'Країна'), d.identity?.country]]
  return <div className={styles.desk}>
    <section className={`${styles.panel} ${styles.summary}`}>
      <div><h2>{name}</h2><p className={styles.muted}>{t('Joined', 'Зареєстровано')} {new Date(d.client.createdAt).toLocaleDateString(locale, { dateStyle: 'medium' })} · <Link to="/admin/clients">{t('All clients', 'Усі клієнти')}</Link></p></div>
      <dl><dt>{t('Verification', 'Перевірка')}</dt><dd><DeskBadge status={d.client.kycStatus}/></dd></dl>
      <dl><dt>{t('Account status', 'Стан рахунку')}</dt><dd className={d.blocked ? styles.bad : styles.good}>{d.blocked ? t('Blocked', 'Заблоковано') : t('Active', 'Активний')}</dd></dl>
      <dl><dt>{t('Email', 'Пошта')}</dt><dd>{d.client.emailConfirmed ? t('Confirmed', 'Підтверджено') : t('Not confirmed', 'Не підтверджено')}</dd></dl>
    </section>
    <div className={styles.client}>
      <section className={`${styles.panel} ${styles.info}`}>
        <header><h2>{t('Personal information', 'Особисті дані')}</h2><p className={styles.muted}>{t('Read-only. Identity details come from the approved KYC documents.', 'Лише для перегляду. Дані особи беруться з підтверджених документів KYC.')}</p></header>
        <div className={styles.pair}>{fields.map(([label, value]) => <label key={label} className={styles.field}>{label}<input readOnly value={value || '—'}/></label>)}</div>
        <div className={styles.account}><h3>{t('Account details', 'Дані рахунку')}</h3><dl><div><dt>{t('Client ID', 'ID клієнта')}</dt><dd>{d.client.id}</dd></div><div><dt>{t('Accounts', 'Рахунки')}</dt><dd>{d.accounts.map(item => item.currency).join(', ') || '—'}</dd></div><div><dt>{t('Cards', 'Картки')}</dt><dd>{d.cards?.length ?? 0}</dd></div></dl></div>
        <div className={styles.actions}><Link className={styles.outline} to="/admin/kyc">{t('Review KYC applications', 'Перевірити заявки KYC')}</Link></div>
        <p className={styles.muted}>{t('All administrative changes are linked to your administrator ID.', 'Усі адміністративні зміни пов’язані з твоїм ID адміністратора.')}</p>
      </section>
      <div className={styles.side}>
        <section className={`${styles.panel} ${styles.controls}`}><h2>{t('Account & card controls', 'Обмеження рахунку та карток')}</h2>
          <AdminToggle label={t('Block account', 'Заблокувати рахунок')} description={d.blocked ? t('On · Sign-in and debits are denied', 'Увімкнено · вхід і списання заборонено') : t('Off · Account is active', 'Вимкнено · рахунок активний')} checked={d.blocked} onChange={blocked => controls({ blocked })}/>
          <AdminToggle label={t('Freeze all cards', 'Заморозити всі картки')} description={d.cardsFrozen ? t('On · Clients cannot override it', 'Увімкнено · клієнт не може скасувати') : t('Off · Individual restrictions still apply', 'Вимкнено · окремі обмеження діють')} checked={d.cardsFrozen} onChange={cardsFrozen => controls({ cardsFrozen })}/>
          {d.cards?.map(card => <AdminToggle key={card.id} label={card.maskedNumber} description={card.status === 'Closed' ? t('Closed', 'Закрита') : t('Individual freeze', 'Окреме блокування')} disabled={card.status === 'Closed'} checked={card.individuallyFrozen}
            onChange={frozen => setAction({ title: frozen ? t('Freeze card', 'Заблокувати картку') : t('Unfreeze card', 'Розблокувати картку'), path: base + '/cards/' + card.id + '/controls', preview: card.maskedNumber, payload: { frozen } })}/>)}
        </section>
        <section className={styles.panel}>{account ? <form className={styles.adjust} onSubmit={event => { event.preventDefault(); setAction({ title: t('Confirm adjustment', 'Підтвердити коригування'), path: base + '/adjustments', payload: { accountId: account.id, credit, amount: Number(amount) }, reason: reason.trim(), preview: `${format(Number(amount), account.currency)} · ${credit ? t('Credit (+)', 'Зарахування (+)') : t('Debit (−)', 'Списання (−)')} · ${account.iban ?? ''}` }) }}>
          <header><div><span className={styles.muted}>{t('Available balance', 'Доступний баланс')}</span><strong>{format(account.balance, account.currency)}</strong></div><span className={styles.tag}>{t('Manual adjustment', 'Ручне коригування')}</span></header>
          {d.accounts.length > 1 && <label className={styles.field}>{t('Account', 'Рахунок')}<select value={account.id} onChange={event => setAccount(event.target.value)}>{d.accounts.map(item => <option key={item.id} value={item.id}>{item.currency} · …{item.iban?.slice(-6)}</option>)}</select></label>}
          <div className={styles.pair}><label className={styles.field}>{t('Operation', 'Операція')}<select value={String(credit)} onChange={event => setCredit(event.target.value === 'true')}><option value="true">{t('Credit (+)', 'Зарахування (+)')}</option><option value="false">{t('Debit (−)', 'Списання (−)')}</option></select></label>
            <label className={styles.field}>{t('Amount', 'Сума')} · {account.currency}<input type="number" min=".01" max="10000000000" step=".01" required value={amount} onChange={event => setAmount(event.target.value)}/></label></div>
          <label className={styles.field}>{t('Audit reason · Required', 'Причина для журналу · Обов’язково')}<input required minLength={5} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)}/></label>
          <p className={styles.newBalance}>{t('New balance', 'Новий баланс')}<strong>{format(account.balance + (credit ? 1 : -1) * (Number(amount) || 0), account.currency)}</strong></p>
          <button className={styles.primary}>{t('Review adjustment', 'Перевірити коригування')}</button>
          <p className={styles.muted}>{t('Requires confirmation. The amount and audit reason are saved to the ledger.', 'Потрібне підтвердження. Суму й причину буде записано до журналу.')}</p>
        </form> : <p className={styles.adjust}>{t('No bank accounts.', 'Банківських рахунків немає.')}</p>}</section>
      </div>
    </div>
    <section className={`${styles.panel} ${styles.audit}`}><h2>{t('Administrative audit log', 'Журнал дій адміністраторів')}</h2>
      {d.audit.length ? <ul>{d.audit.map(item => <li key={item.id}><span className={styles.muted}>{new Date(item.createdAt).toLocaleString(locale)}</span><span>{item.action}</span><span>{item.reason}</span><span className={styles.muted}>{item.transactionId ?? item.actorId}</span></li>)}</ul> : <p className={styles.muted} style={{ marginTop: 12 }}>{t('No administrative changes recorded.', 'Адміністративних змін не зафіксовано.')}</p>}
    </section>
    {action && <AdminConfirmation title={action.title} path={action.path} payload={action.payload} defaultReason={action.reason} onClose={() => setAction(null)} onDone={() => { setAction(null); setAmount(''); setReason(''); reload() }}><p><strong>{name}</strong></p><p>{action.preview}</p></AdminConfirmation>}
  </div>
}
