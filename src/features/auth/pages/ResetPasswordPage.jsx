import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { ChangePasswordPage } from './ChangePasswordPage.jsx'
import { useEmailCallback } from '../components/useEmailCallback.js'
import { useAuth } from '../components/authContext.js'
import { Link } from '../../../app/routes/Link.jsx'

export function ResetPasswordPage() {
  const { text: t } = useWorkspaceText()
  const { user } = useAuth()
  const { pending, error } = useEmailCallback(true)
  return <section><h1>{t("Reset password", "Новий пароль після відновлення")}</h1>
    {pending && <p role="status">{t("Checking link…", "Перевіряємо посилання…")}</p>}
    {error && <p role="alert">{error}</p>}
    {!pending && !error && (user ? <ChangePasswordPage /> : <p>{t("Open the link in your email to set a new password.", "Відкрий посилання з листа, щоб встановити новий пароль.")}</p>)}
    <p><Link to="/auth/forgot-password">{t("Request another link", "Запросити нове посилання")}</Link></p>
  </section>
}
