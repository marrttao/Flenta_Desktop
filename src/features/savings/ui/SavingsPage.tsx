import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDashboard } from '../../dashboard/model/useDashboard'
import { Feedback } from '../../dashboard/ui/DashboardLayout'
import { parseAmount } from '../../banking/utils/banking.js'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import ui from '../../workspace/ui/Workspace.module.css'
import actionStyles from '../../workspace/ui/WorkspaceAction.module.css'
import { SavingsPanel } from './SavingsPanel'
import styles from './Savings.module.css'

export function SavingsPage() {
  const model = useDashboard()
  const t = model.text
  const [goalId, setGoalId] = useState('')
  const active = model.goals.filter(goal => !goal.archived)
  const selected = active.find(goal => goal.id === goalId) ?? active[0]
  const fundingAccount = model.accounts.find(account => account.id === selected?.fundingAccountId)

  return <WorkspaceLayout section="savings" title={t('Piggy bank', 'Скарбничка')} homeBreadcrumb
    subtitle={t('Make room for the things you’re saving for.', 'Відкладай на те, що для тебе важливо.')}>
    <Feedback model={model}/>
    {selected && <div className={`${actionStyles.columns} ${styles.contribution}`}>
      <form className={`${ui.panel} ${actionStyles.form}`} onSubmit={async event => {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        if (await model.run(() => model.operation('/api/goals/' + selected.id + '/deposits', { amount: parseAmount(data.get('amount')) }),
          t('Savings balance updated.', 'Баланс накопичення оновлено.'))) form.reset()
      }}>
        <h2>{t('Add to your savings', 'Поповни заощадження')}</h2>
        <fieldset className={actionStyles.fields} disabled={model.disabled || !fundingAccount}>
          <label className={ui.field}>{t('Savings goal', 'Ціль накопичення')}
            <select value={selected.id} onChange={event => setGoalId(event.target.value)}>
              {active.map(goal => <option key={goal.id} value={goal.id}>{goal.name} · {model.format(goal.balance, goal.currency)} / {model.format(goal.target, goal.currency)}</option>)}
            </select>
          </label>
          <label className={ui.field}>{t('From account', 'З рахунку')}
            <input readOnly value={fundingAccount ? `Flenta · ${model.format(fundingAccount.balance, fundingAccount.currency)}` : '—'}/>
          </label>
          <label className={ui.field}>{t('Amount', 'Сума')} · {selected.currency}<input name="amount" inputMode="decimal" required/></label>
        </fieldset>
        <div className={actionStyles.actions}>
          <button type="submit" disabled={model.disabled || !fundingAccount} className={`${ui.button} ${actionStyles.confirm}`}>{t('Add to piggy bank', 'Поповнити скарбничку')}</button>
          <Link to="/" className={`${ui.button} ${actionStyles.cancel}`}>{t('Cancel', 'Скасувати')}</Link>
        </div>
      </form>
      <aside className={`${ui.panel} ${actionStyles.summary} ${styles.progressSummary}`}>
        <h2>{selected.name}</h2>
        <dl>
          <dt>{t('Saved so far', 'Відкладено')}</dt><dd>{model.format(selected.balance, selected.currency)}</dd>
          <dt>{t('Target', 'Ціль')}</dt><dd>{model.format(selected.target, selected.currency)}</dd>
          <dt>{t('Progress', 'Прогрес')}</dt><dd>{new Intl.NumberFormat(model.locale, { style: 'percent', maximumFractionDigits: 1 }).format(selected.progressPercent / 100)}</dd>
        </dl>
        <progress max={selected.target} value={Math.min(selected.balance, selected.target)} aria-label={t('Progress toward your goal', 'Прогрес накопичення')}/>
        <small>{t(`Keep going — you are ${Math.round(selected.progressPercent)}% of the way there.`, `Так тримати — уже ${Math.round(selected.progressPercent)}% шляху.`)}</small>
      </aside>
    </div>}
    <SavingsPanel model={model}/>
  </WorkspaceLayout>
}
