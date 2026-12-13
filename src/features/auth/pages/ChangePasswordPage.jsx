import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { AuthForm } from '../components/AuthForm.jsx'
import { PasswordFields } from '../components/PasswordFields.jsx'
import { readPassword } from '../components/passwords.js'
import { useAuth } from '../components/authContext.js'
import { Link } from '../../../app/routes/Link.jsx'

export function ChangePasswordPage() {
  const { text: t } = useWorkspaceText()
  const { request } = useAuth()
  return <section><h1>{t("Change password", "Зміна пароля")}</h1>
    <AuthForm submitLabel={t("Save password", "Зберегти пароль")} successMessage={t("Password changed.", "Пароль змінено.")} onSubmit={async (data) => {
      await request('/api/auth/password', { method: 'PUT', body: { newPassword: readPassword(data) } })
    }}><PasswordFields /></AuthForm>
    <p><Link to="/profile">{t("Back to profile", "До профілю")}</Link></p>
  </section>
}
