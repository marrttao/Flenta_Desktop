import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/providers/authContext'
import type { AuthUser } from '../../auth/types'
import { getProfile, updateProfile } from '../../profile/api/profileApi.js'
import { useKyc } from '../../kyc/components/kycContext'
import { bankingError } from '../../banking/utils/banking.js'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import ui from '../../workspace/ui/Workspace.module.css'
import { DevicesPanel, PersonalInfoPanel, PreferencesPanel, PROFILE_FORM_ID, SecurityPanel } from './SettingsPanels'
import styles from './Settings.module.css'
import { useResource } from '../../workspace/model/useResource'
import type { AccountSettings } from '../model/accountSettings'

export function SettingsPage() {
  const { user, request, updateUser, logout } = useAuth()
  const { status } = useKyc()
  const text = useWorkspaceText()
  const { state, reload } = useResource<AccountSettings>('/api/settings', true)
  const mfa = useResource<{ status: string }[]>('/api/auth/mfa')
  const settings = state.status === 'ready' ? state.data : null
  const t = text.text
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true
    getProfile(request).then((profile: unknown) => { if (active) updateUser(profile as AuthUser) })
      .catch((failure: unknown) => { if (active) setError(bankingError(failure)) })
    return () => { active = false }
  }, [request, updateUser])

  async function save(displayName: string, phone: string) {
    if (!displayName) return
    setBusy(true); setError(''); setNotice('')
    try {
      updateUser(await updateProfile(request, displayName) as AuthUser)
      if (settings && phone !== settings.phone) { await request('/api/settings', { method: 'PUT', body: { ...settings, phone } }); reload() }
      setNotice(t('Changes saved.', 'Зміни збережено.'))
    }
    catch (failure) { setError(bankingError(failure)) }
    finally { setBusy(false) }
  }

  async function saveNotifications(transactionNotifications: boolean) {
    if (!settings) return
    setBusy(true); setError(''); setNotice('')
    try { await request('/api/settings', { method: 'PUT', body: { ...settings, transactionNotifications } }); reload() }
    catch (failure) { setError(bankingError(failure)) }
    finally { setBusy(false) }
  }

  async function signOut() {
    setSigningOut(true); setError('')
    try { await logout() } catch { setError(t('Signed out locally. The server did not confirm sign-out.', 'Локальну сесію завершено. Сервер не підтвердив вихід.')) }
    finally { setSigningOut(false) }
  }

  if (!user) return null
  return <WorkspaceLayout section="settings" title={t('Settings', 'Налаштування')} subtitle={t('Make Flenta feel like you.', 'Зроби Flenta зручною для себе.')}
    actions={<button type="submit" form={PROFILE_FORM_ID} className={`${ui.button} ${styles.save}`} disabled={busy}>{busy ? t('Saving…', 'Зберігаємо…') : t('Save changes', 'Зберегти зміни')}</button>}>
    <Feedback error={error || (state.status === 'error' ? state.error : '')} notice={notice}/>
    <div className={styles.grid}>
      <PersonalInfoPanel user={user} settings={settings} text={text} busy={busy} onSave={(name, phone) => void save(name, phone)}/>
      <SecurityPanel kyc={status} text={text} factors={mfa.state.status === 'ready' ? mfa.state.data.some(factor => factor.status === 'verified') : null}/>
    </div>
    <div className={styles.grid}>
      <PreferencesPanel settings={settings} busy={busy} text={text} onNotifications={value => void saveNotifications(value)}/>
      <DevicesPanel text={text} signingOut={signingOut} onSignOut={() => void signOut()}/>
    </div>
  </WorkspaceLayout>
}
