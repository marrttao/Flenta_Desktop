import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
export function PasswordFields() {
  const { text: t } = useWorkspaceText()
  return <>
    <p><label htmlFor="password">{t("New password (12–128 characters)", "Новий пароль (12–128 символів)")}</label><br />
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></p>
    <p><label htmlFor="confirmPassword">{t("Confirm password", "Повтори пароль")}</label><br />
      <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></p>
  </>
}
