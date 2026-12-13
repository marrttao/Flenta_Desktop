import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { useEmailCallback } from '../components/useEmailCallback.js'
import { Link } from '../../../app/routes/Link.jsx'

export function ConfirmEmailPage() {
  const { text: t } = useWorkspaceText()
  const { pending, error } = useEmailCallback()
  return <section><h1>{t("Confirm email", "Підтвердження пошти")}</h1>
    {pending ? <p role="status">{t("Confirming email…", "Підтверджуємо пошту…")}</p> : <p>{t("Check your inbox and open the link in this browser. If confirmation is required, an email will be sent to the address you provided.", "Перевір пошту та відкрий посилання в тому самому браузері. Якщо обліковий запис потребує підтвердження, лист надійде на вказану адресу.")}</p>}
    {error && <p role="alert">{error}</p>}
    <p><Link to="/auth/sign-in">{t("Back to login", "До входу")}</Link></p>
  </section>
}
