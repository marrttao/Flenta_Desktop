import { useState } from 'react'
import { useAuth } from '../../auth/providers/authContext'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { Dialog } from '../../workspace/ui/Dialog'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import { bankingError } from '../../banking/utils/banking.js'
import { AuthenticatorQr } from '../ui/AuthenticatorQr'
import ui from '../../workspace/ui/Workspace.module.css'

interface Factor { id: string; name: string; status: string }

/** Authenticator enrolment and removal, with the dialogs both flows need. */
export function useMfa() {
  const { user, request, verifyMfa, refreshSession } = useAuth()
  const { text: t } = useWorkspaceText()
  const { state, reload } = useResource<Factor[]>('/api/auth/mfa')
  const [enrollment, setEnrollment] = useState<{ id: string; secret: string } | null>(null)
  const [remove, setRemove] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function act(task: () => Promise<void>) {
    setBusy(true); setError('')
    try { await task(); reload() } catch (failure) { setError(bankingError(failure)) } finally { setBusy(false) }
  }
  const dialogs = <>
    {enrollment && <Dialog title={t('Set up authenticator', 'Налаштувати автентифікатор')} onClose={() => { if (!busy) setEnrollment(null) }}>
      <Feedback error={error}/><AuthenticatorQr secret={enrollment.secret} account={user?.email || user?.displayName || 'Flenta'}/>
      <form onSubmit={event => { event.preventDefault(); const code = String(new FormData(event.currentTarget).get('code')); void act(async () => { await verifyMfa(enrollment.id, code); setEnrollment(null) }) }}>
        <fieldset disabled={busy}><label>{t('Six-digit code', 'Шестизначний код')}<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6}/></label>
          <button className={ui.buttonPrimary}>{t('Verify and enable', 'Підтвердити й увімкнути')}</button></fieldset>
      </form>
    </Dialog>}
    {remove && <Dialog title={t('Remove authenticator?', 'Видалити автентифікатор?')} onClose={() => { if (!busy) setRemove(null) }}>
      <Feedback error={error}/><p>{t('Removing your last authenticator turns off this extra sign-in protection.', 'Видалення останнього автентифікатора вимкне додаткову перевірку входу.')}</p>
      <button className={ui.buttonDanger} disabled={busy} onClick={() => void act(async () => { await request('/api/auth/mfa/' + remove, { method: 'DELETE' }); await refreshSession(); setRemove(null) })}>{t('Remove authenticator', 'Видалити автентифікатор')}</button>
    </Dialog>}
  </>
  return {
    factors: state.status === 'ready' ? state.data : [], loading: state.status === 'loading', failed: state.status === 'error', reload, busy, dialogs,
    error: state.status === 'error' ? state.error : enrollment || remove ? '' : error,
    enroll: () => void act(async () => { setEnrollment(await request('/api/auth/mfa/enroll', { method: 'POST' })) }), askRemove: setRemove,
  }
}
