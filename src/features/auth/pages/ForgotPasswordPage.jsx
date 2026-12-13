import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { AuthForm } from '../components/AuthForm.jsx'
import { useAuth } from '../components/authContext.js'
import { Link } from '../../../app/routes/Link.jsx'

export function ForgotPasswordPage() {
  const { text: t } = useWorkspaceText()
  const { recover } = useAuth()
  return <section><h1>{t("Recover access", "Відновлення доступу")}</h1>
    <AuthForm submitLabel={t("Send link", "Надіслати посилання")} successMessage={t("If the email is registered, a link will arrive shortly. Open it in this browser.", "Якщо адреса зареєстрована, на неї надійде лист. Відкрий його в цьому браузері.")} onSubmit={(data) => recover(data.get('email'))}>
      <p><label htmlFor="email">{t("Email", "Електронна пошта")}</label><br />
        <input id="email" name="email" type="email" autoComplete="username" maxLength={254} required /></p>
    </AuthForm>
    <p><Link to="/auth/sign-in">{t("Back to login", "До входу")}</Link></p>
  </section>
}
