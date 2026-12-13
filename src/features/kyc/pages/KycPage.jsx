import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { useState } from 'react'
import { useAuth } from '../../auth/components/authContext.js'
import { useKyc } from '../components/kycContext'
import { kycApi } from '../api/kycApi.js'
import { DiditVerification } from '../components/DiditVerification.jsx'

function statusMessages(t) {
  return {
    NotStarted: t("Verify your identity to complete registration.", "Підтвердь особу, щоб завершити реєстрацію."),
    InProgress: t("Verification started. Upload your document and complete the face check.", "Перевірку розпочато. Завантаж документ і пройди перевірку обличчя."),
    PendingReview: t("Your documents are under review. Access will open after approval.", "Документи на перевірці. Доступ відкриється після підтвердження."),
    NeedsResubmission: t("Please correct or resubmit your documents in the verification form.", "Потрібно виправити або повторно надати документи. Відкрий форму перевірки."),
    Rejected: t("Verification was declined. Contact support for next steps.", "У підтвердженні особи відмовлено. Для подальших дій звернися до підтримки."),
    Verified: t("Identity verified.", "Особу підтверджено."),
    Expired: t("Verification expired. Start a new check.", "Термін перевірки минув. Почни нову перевірку."),
  }
}

export function KycPage() {
  const { text: t } = useWorkspaceText()
  const { user, request } = useAuth()
  const { status, pending, error, load } = useKyc()
  const [session, setSession] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const confirmed = user.emailConfirmed || (!user.email && user.phoneConfirmed)
  const mayStart = confirmed && status && ['NotStarted', 'InProgress', 'NeedsResubmission', 'Expired'].includes(status.status)
  return <section><h1>{t("Identity verification", "Підтвердження особи")}</h1>
    <p>{t("Registration is complete once KYC is approved. Other Flenta features are unavailable until then.", "Реєстрація завершиться після успішної перевірки KYC. До цього інші розділи Flenta недоступні.")}</p>
    {!confirmed && <p role="alert">{t("Confirm your email using the link we sent you.", "Спочатку підтвердь пошту за посиланням із листа.")}</p>}
    {pending && <p role="status">{t("Checking verification status…", "Отримуємо статус перевірки…")}</p>}
    {error && <p role="alert">{error}</p>}
    {actionError && <p role="alert">{actionError}</p>}
    {status && <p role="status">{statusMessages(t)[status.status] || t("Verification is still in progress.", "Перевірка ще не завершена.")}</p>}
    {status?.sandbox && <p>{t("Didit test environment. Sandbox results do not verify real documents.", "Тестове середовище Didit. Результати sandbox не є перевіркою реальних документів.")}</p>}
    {status?.failureCode === 'kyc.requirements_not_met' && <p>{t("A Ukrainian ID card or international passport and a successful face check are required.", "Потрібні українська ID-картка або закордонний паспорт та успішна перевірка обличчя.")}</p>}
    <button type="button" disabled={busy || pending} onClick={async () => {
      setBusy(true); setActionError('')
      try { await load(Boolean(status && status.status !== 'NotStarted')) } catch (failure) { setActionError(failure.message) }
      finally { setBusy(false) }
    }}>{t("Refresh status", "Оновити статус")}</button>
    {mayStart && <button type="button" disabled={busy} onClick={async () => {
      setBusy(true); setActionError('')
      try {
        const result = await kycApi.session(request)
        setSession({ ...result, launch: crypto.randomUUID() })
        await load()
      } catch (failure) { setActionError(failure.message) }
      finally { setBusy(false) }
    }}>{session ? t("Reopen form", "Відкрити форму повторно") : status.status === 'NotStarted' ? t("Start verification", "Почати перевірку") : t("Continue verification", "Продовжити перевірку")}</button>}
    {session && <DiditVerification key={session.launch} session={session} refresh={load} />}
  </section>
}
