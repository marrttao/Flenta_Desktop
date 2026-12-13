import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDashboard } from '../model/useDashboard'
import { parseAmount } from '../../banking/utils/banking.js'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { WorkspaceCompletion } from '../../workspace/ui/WorkspaceCompletion'
import { Feedback } from './DashboardLayout'
import ui from '../../workspace/ui/Workspace.module.css'
import styles from '../../workspace/ui/WorkspaceAction.module.css'

export function TopUpPage() {
  const model = useDashboard()
  const t = model.text
  const [amount, setAmount] = useState('1000')
  const [completed, setCompleted] = useState(false)
  const account = model.activeAccount
  const amountValue = Number(amount.trim().replace(',', '.'))
  const success = t('Virtual top-up completed.', 'Тестове поповнення виконано.')

  if (completed) return <WorkspaceCompletion message={success}/>

  return <WorkspaceLayout section="home" title={t('Top up', 'Поповнення')} homeBreadcrumb
    subtitle={t('Add money to your Flenta account.', 'Поповни свій рахунок Flenta.')}>
    <Feedback model={model}/>
    <div className={styles.columns}>
      <form className={`${ui.panel} ${styles.form}`} onSubmit={async event => {
        event.preventDefault()
        if (!account) return
        if (await model.run(() => model.operation('/api/accounts/' + account.id + '/top-ups', { amount: parseAmount(amount) }), success)) setCompleted(true)
      }}>
        <h2>{t('Add funds', 'Поповнити рахунок')}</h2>
        <fieldset className={styles.fields} disabled={model.disabled || !account}>
          <label className={ui.field}>{t('To account', 'На рахунок')}
            <select value={account?.id ?? ''} onChange={event => model.selectAccount(event.target.value)} required>
              {model.accounts.map(item => <option key={item.id} value={item.id}>{item.currency} · …{item.iban.slice(-6)} · {model.format(item.balance, item.currency)}</option>)}
            </select>
          </label>
          <label className={ui.field}>{t('Amount', 'Сума')}{account && ` · ${account.currency}`}
            <input value={amount} onChange={event => setAmount(event.target.value)} inputMode="decimal" required/>
          </label>
        </fieldset>
        {model.loaded && !account && <p>{t('You do not have an account yet.', 'У тебе ще немає рахунку.')} <Link to="/cards">{t('Open one on the Cards page.', 'Відкрий його на сторінці «Картки».')}</Link></p>}
        <div className={styles.actions}>
          <button type="submit" className={`${ui.button} ${styles.confirm}`} disabled={model.disabled || !account}>{t('Confirm top up', 'Підтвердити поповнення')}</button>
          <Link className={`${ui.button} ${styles.cancel}`} to="/">{t('Cancel', 'Скасувати')}</Link>
        </div>
      </form>
      <aside className={`${ui.panel} ${styles.summary}`}>
        <h2>{t('Top-up summary', 'Підсумок поповнення')}</h2>
        <p>{t('This top-up adds virtual funds to your Flenta account.', 'Це поповнення додає віртуальні кошти на рахунок Flenta.')}</p>
        <dl><dt>{t('Top-up amount', 'Сума поповнення')}</dt><dd>{account && Number.isFinite(amountValue) && amountValue > 0 ? model.format(amountValue, account.currency) : '—'}</dd></dl>
      </aside>
    </div>
  </WorkspaceLayout>
}
