import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useDashboard } from '../../dashboard/model/useDashboard'
import { parseAmount } from '../../banking/utils/banking.js'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { WorkspaceCompletion } from '../../workspace/ui/WorkspaceCompletion'
import { Dialog } from '../../workspace/ui/Dialog'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import ui from '../../workspace/ui/Workspace.module.css'
import styles from '../../workspace/ui/WorkspaceAction.module.css'
export function PaymentsPage() {
  const m=useDashboard(), t=m.text
  const [params, setParams]=useSearchParams()
  const mobile = params.get('kind') !== 'loan'
  const kind = mobile ? 'MobileTopUp' : 'LoanRepayment'
  const title = mobile ? t('Mobile top-up', 'Поповнення мобільного') : t('Loan repayment', 'Погашення кредиту')
  const [review, setReview]=useState<{ accountId:string;amount:number;kind:string;reference:string } | null>(null)
  const [completedKind, setCompletedKind] = useState('')
  const success = t('Sandbox payment completed.', 'Тестовий платіж виконано.')
  if (completedKind === kind) return <WorkspaceCompletion message={success}/>
  return <WorkspaceLayout section="home" title={title} homeBreadcrumb
    subtitle={mobile ? t('Recharge your phone in just a few steps.', 'Поповни мобільний рахунок за кілька кроків.') : t('Stay on track with your upcoming loan payments.', 'Стеж за майбутніми платежами за кредитом.')}>
    <Feedback error={m.error} notice={m.notice}/>
    <div className={styles.columns}>
      <form className={`${ui.panel} ${styles.form}`} onSubmit={async event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        await m.run(async () => { setReview({ accountId: String(data.get('accountId')), amount: parseAmount(data.get('amount')), kind, reference: String(data.get('reference')).trim() }) }, '')
      }}>
        <h2>{mobile ? t('Phone and payment', 'Телефон і оплата') : t('Make a repayment', 'Погасити кредит')}</h2>
        <fieldset className={styles.fields} disabled={m.disabled || !m.accounts.length}>
          <label className={ui.field}>{mobile ? t('Phone number', 'Номер телефону') : t('Loan reference', 'Номер кредитного договору')}
            <input key={kind} name="reference" type={mobile ? 'tel' : 'text'} required minLength={mobile ? 8 : 4} maxLength={mobile ? 16 : 50} placeholder={mobile ? '+380…' : 'TEST-0001'}/>
          </label>
          <label className={ui.field}>{t('Amount', 'Сума')}<input name="amount" required inputMode="decimal"/></label>
          <label className={ui.field}>{t('Pay from', 'З рахунку')}
            <select name="accountId" required value={m.activeAccount?.id ?? ''} onChange={event => m.selectAccount(event.target.value)}>
              {m.accounts.map(a => <option key={a.id} value={a.id}>{a.currency} · …{a.iban.slice(-6)} · {m.format(a.balance, a.currency)}</option>)}
            </select>
          </label>
          <label className={ui.field}>{t('Payment type', 'Тип платежу')}
            <select value={params.get('kind') === 'loan' ? 'loan' : 'mobile'} onChange={event => { setParams({ kind: event.target.value }); m.clearFeedback(); setReview(null) }}>
              <option value="mobile">{t('Mobile top-up', 'Поповнення мобільного')}</option>
              <option value="loan">{t('Loan repayment', 'Погашення кредиту')}</option>
            </select>
          </label>
        </fieldset>
        <div className={styles.actions}>
          <button type="submit" disabled={m.disabled || !m.accounts.length} className={`${ui.button} ${styles.confirm}`}>{t('Review payment', 'Перевірити платіж')}</button>
          <Link to="/" className={`${ui.button} ${styles.cancel}`}>{t('Cancel', 'Скасувати')}</Link>
        </div>
      </form>
      <aside className={`${ui.panel} ${styles.summary}`}>
        <h2>{t('Payment summary', 'Підсумок платежу')}</h2>
        <p>{t('Sandbox payments use virtual funds. Review the details before confirming.', 'Тестові платежі використовують віртуальні кошти. Перевір дані перед підтвердженням.')}</p>
        {m.activeAccount && <dl><dt>{t('Pay from', 'З рахунку')}</dt><dd>{m.format(m.activeAccount.balance, m.activeAccount.currency)}</dd></dl>}
      </aside>
    </div>
    {review && <Dialog title={t('Confirm sandbox payment', 'Підтвердити тестовий платіж')} onClose={() => { if(!m.busy) setReview(null) }}>
      <Feedback error={m.error}/><p>{review.reference} · {m.format(review.amount,m.accounts.find(a=>a.id===review.accountId)?.currency || 'UAH')}</p>
      <button className={ui.buttonPrimary} disabled={m.disabled} onClick={async () => {
        if (await m.run(() => m.operation('/api/payments', review), success)) {
          setReview(null)
          setCompletedKind(kind)
        }
      }}>{t('Confirm payment', 'Підтвердити платіж')}</button>
    </Dialog>}
  </WorkspaceLayout>
}
