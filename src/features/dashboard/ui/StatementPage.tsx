import { Link } from 'react-router-dom'
import { useDashboard, type Transaction } from '../model/useDashboard'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { Feedback } from './DashboardLayout'
import { currentMonthRange } from '../model/dateRange.js'
import ui from '../../workspace/ui/Workspace.module.css'
import styles from '../../workspace/ui/WorkspaceAction.module.css'

export function StatementPage() {
  const m = useDashboard()
  const t = m.text
  const range=currentMonthRange()
  return <WorkspaceLayout section="home" title={t('Statement', 'Виписка')} homeBreadcrumb
    subtitle={t('View your account activity and monthly statements.', 'Переглядай операції за рахунками й завантажуй щомісячні виписки.')}>
    <Feedback model={m}/>
    <div className={styles.columns}>
    <form className={`${ui.panel} ${styles.form}`} onSubmit={async e=>{
      e.preventDefault(); const data=new FormData(e.currentTarget)
      await m.run(async()=>{
        const rows=await m.request<Transaction[]>('/api/statements?'+new URLSearchParams({from:String(data.get('from')),through:String(data.get('through'))}))
        const cell=(value:unknown)=>{const s=String(value??'');return '"'+(/^[=+\-@\t\r]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"'}
        const values=[['Date UTC','ID','Operation','Amount','Currency','Fee','Status','Source account','Destination account','Recipient IBAN','Received amount','Received currency','Cashback','Savings','Message'],...rows.map(r=>[r.createdAt,r.id,r.kind,r.amount,r.currency,r.fee,r.status,r.sourceAccountId||'',r.destinationAccountId||'',r.destinationIban||'',r.receivedAmount??'',r.destinationCurrency||'',r.cashback??0,r.saved??0,r.memo||''])]
        const url=URL.createObjectURL(new Blob(['\uFEFF'+values.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
        const link=document.createElement('a');link.href=url;link.download='flenta-statement-'+data.get('from')+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      },m.text('Statement downloaded.', 'Виписку завантажено.'))
    }}>
      <h2>{t('Statement details', 'Параметри виписки')}</h2>
      <fieldset className={styles.fields} disabled={m.disabled}>
        <label className={ui.field}>{t('From', 'Від')}<input name="from" type="date" defaultValue={range.from} required/></label>
        <label className={ui.field}>{t('Through', 'До')}<input name="through" type="date" defaultValue={range.through} required/></label>
        <label className={ui.field}>{t('Format', 'Формат')}<input value={t('CSV · Account statement', 'CSV · Виписка за рахунками')} readOnly/></label>
      </fieldset>
      <div className={styles.actions}>
        <button type="submit" disabled={m.disabled} className={`${ui.button} ${styles.confirm}`}>{t('Download CSV', 'Завантажити CSV')}</button>
        <Link to="/" className={`${ui.button} ${styles.cancel}`}>{t('Cancel', 'Скасувати')}</Link>
      </div>
    </form>
    <aside className={`${ui.panel} ${styles.summary}`}>
      <h2>{t('Your monthly statement', 'Твоя щомісячна виписка')}</h2>
      <p>{t('All account transactions for the selected UTC dates, up to 10,000 rows. Choose a shorter period for larger histories.', 'Усі операції рахунків за обрані дати UTC, до 10 000 рядків. Для більшої історії обери коротший період.')}</p>
      <dl><dt>{t('Account holder', 'Власник рахунку')}</dt><dd>{m.user?.displayName}</dd></dl>
    </aside>
    </div>
  </WorkspaceLayout>
}
