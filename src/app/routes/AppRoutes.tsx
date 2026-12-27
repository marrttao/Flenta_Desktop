import { useWorkspaceText } from '../../features/workspace/model/useWorkspaceText'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { usePathname } from './navigation.js'
import { Link } from './Link.jsx'
import { useAuth } from '../../features/auth/providers/authContext'
import { ProtectedRoute } from '../../features/auth/components/ProtectedRoute'
import { SignInPage } from '../../features/auth/ui/SignInPage'
import { SignUpPage } from '../../features/auth/ui/SignUpPage'
import { ChangePasswordPage, ConfirmEmailPage, ForgotPasswordPage, ResetPasswordPage } from '../../features/auth/ui/RecoveryPages'
import { SplashScreen, WelcomePage } from '../../features/auth/ui/Onboarding'
import { DashboardPage } from '../../features/dashboard/ui/DashboardPage'
import { TopUpPage } from '../../features/dashboard/ui/TopUpPage'
import { StatementPage } from '../../features/dashboard/ui/StatementPage'
import { TransactionsPage } from '../../features/transactions/ui/TransactionsPage'
import { AnalyticsPage } from '../../features/analytics/ui/AnalyticsPage'
import { CardsPage } from '../../features/cards/ui/CardsPage'
import { CardSettingsPage, CardLimitsPage, CardPinPage, CardOrderPage, CardDesignPage, CardWalletsPage, CardTypePage, CardDetailsPage } from '../../features/cards/ui/CardFlowPages'
import { TransfersPage } from '../../features/transfers/ui/TransfersPage'
import { CurrencyExchangePage } from '../../features/currency/ui/CurrencyExchangePage'
import { SupportPage } from '../../features/support/ui/SupportPage'
import { SessionsPage } from '../../features/settings/ui/SessionsPage'
import { SettingsPage } from '../../features/settings/ui/SettingsPage'
import { PhotoSettingsPage, PasswordSettingsPage, TwoFactorSettingsPage, VerificationSettingsPage, LanguageSettingsPage, CurrencySettingsPage, NotificationSettingsPage } from '../../features/settings/ui/SettingsDetailPages'
import { KycProvider } from '../../features/kyc/components/KycProvider.jsx'
import { useKyc } from '../../features/kyc/components/kycContext'
import { KycPage } from '../../features/kyc/ui/KycPage'
import { PaymentsPage } from '../../features/payments/ui/PaymentsPage'
import { NotificationsPage } from '../../features/notifications/ui/NotificationsPage'
import { SavingsPage } from '../../features/savings/ui/SavingsPage'
import { MfaPage } from '../../features/auth/ui/MfaPage'
const AdminRoutes = lazy(() => import('../../features/admin/ui/AdminRoutes').then(module => ({ default: module.AdminRoutes })))

export function AppRoutes() {
  const { text: t } = useWorkspaceText()
  const path = usePathname()
  const { user, isRestoringSession } = useAuth()
  if (isRestoringSession && !user) return <SplashScreen/>
  if (user?.mfaEnabled && !user.mfaVerified) return <MfaPage key={user.id}/>
  if (path === '/admin' || path.startsWith('/admin/')) return <Suspense fallback={<p role="status">{t('Loading…', 'Завантаження…')}</p>}><AdminRoutes /></Suspense>
  return <KycProvider><ApplicationRoutes /></KycProvider>
}

function ApplicationRoutes() {
  const { text: t } = useWorkspaceText()
  const path = usePathname()
  const { user, logout } = useAuth()
  const { status } = useKyc()
  const verified = status?.canAccess === true
  const [logoutError, setLogoutError] = useState('')
  const routes: Record<string, ReactNode> = {
    '/': user ? <DashboardPage key={user.id} /> : <WelcomePage />,
    '/banking': <Navigate to="/" replace />,
    '/cards': <ProtectedRoute><CardsPage key={user?.id} /></ProtectedRoute>,
    '/analytics': <ProtectedRoute><AnalyticsPage key={user?.id}/></ProtectedRoute>,
    '/cards/settings': <ProtectedRoute><CardSettingsPage key={user?.id}/></ProtectedRoute>,
    '/cards/limits': <ProtectedRoute><CardLimitsPage key={user?.id}/></ProtectedRoute>,
    '/cards/pin': <ProtectedRoute><CardPinPage key={user?.id}/></ProtectedRoute>,
    '/cards/order': <ProtectedRoute><CardOrderPage key={user?.id}/></ProtectedRoute>,
    '/cards/design': <ProtectedRoute><CardDesignPage key={user?.id}/></ProtectedRoute>,
    '/cards/wallets': <ProtectedRoute><CardWalletsPage key={user?.id}/></ProtectedRoute>,
    '/cards/type': <ProtectedRoute><CardTypePage key={user?.id}/></ProtectedRoute>,
    '/cards/details': <ProtectedRoute><CardDetailsPage key={user?.id}/></ProtectedRoute>,
    '/transfers': <ProtectedRoute><TransfersPage key={user?.id} /></ProtectedRoute>,
    '/exchange': <ProtectedRoute><CurrencyExchangePage key={user?.id} /></ProtectedRoute>,
    '/support': <SupportPage />,
    '/settings/sessions': <ProtectedRoute><SessionsPage key={user?.id} /></ProtectedRoute>,
    '/settings/photo': <ProtectedRoute><PhotoSettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings/password': <ProtectedRoute><PasswordSettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings/two-factor': <ProtectedRoute><TwoFactorSettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings/verification': <ProtectedRoute><VerificationSettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings/language': <ProtectedRoute><LanguageSettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings/currency': <ProtectedRoute><CurrencySettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings/notifications': <ProtectedRoute><NotificationSettingsPage key={user?.id}/></ProtectedRoute>,
    '/settings': <ProtectedRoute><SettingsPage key={user?.id} /></ProtectedRoute>,
    '/auth/sign-in': <SignInPage />,
    '/auth/sign-up': <SignUpPage />,
    '/auth/confirm-email': <ConfirmEmailPage />,
    '/auth/forgot-password': <ForgotPasswordPage />,
    '/auth/reset-password': <ResetPasswordPage />,
    '/auth/change-password': <ProtectedRoute><ChangePasswordPage /></ProtectedRoute>,
    '/profile': <Navigate to="/settings" replace />,
    '/finance': <Navigate to="/savings" replace />,
    '/savings': <ProtectedRoute><SavingsPage key={user?.id}/></ProtectedRoute>,
    '/notifications': <ProtectedRoute><NotificationsPage key={user?.id}/></ProtectedRoute>,
    '/payments': <ProtectedRoute><PaymentsPage key={user?.id}/></ProtectedRoute>,
    '/top-up': <ProtectedRoute><TopUpPage key={user?.id}/></ProtectedRoute>,
    '/statement': <ProtectedRoute><StatementPage key={user?.id}/></ProtectedRoute>,
    '/transactions': <ProtectedRoute><TransactionsPage key={user?.id}/></ProtectedRoute>,
    '/kyc': <ProtectedRoute><KycPage /></ProtectedRoute>,
  }

  const recovery = ['/auth/forgot-password', '/auth/reset-password', '/auth/confirm-email', '/support'].includes(path)
  const content = user && !verified && !recovery ? <KycPage key={user.id} /> : routes[path]

  return <>
    <header><nav aria-label={t("Main navigation", "Основна навігація")}>
      <Link to="/">{t('Home', 'Головна')}</Link>{' | '}
      <Link to="/test">{t('Tests', 'Тести')}</Link>{' | '}
      <Link to="/" aria-current={path === '/' ? 'page' : undefined}>{t('My bank', 'Мій банк')}</Link>{' | '}
      {user ? <Link to="/settings" aria-current={path === '/settings' ? 'page' : undefined}>{t("Profile", "Профіль")}</Link> : <>
        <Link to="/auth/sign-in" aria-current={path === '/auth/sign-in' ? 'page' : undefined}>{t('Log in', 'Вхід')}</Link>{' | '}
        <Link to="/auth/sign-up" aria-current={path === '/auth/sign-up' ? 'page' : undefined}>{t("Create account", "Реєстрація")}</Link></>}
      {user && !verified && <>{' | '}<Link to="/kyc">{t("Identity verification", "Підтвердження особи")}</Link></>}
      {user && verified && <>{' | '}<Link to="/exchange" aria-current={path === '/exchange' ? 'page' : undefined}>{t("Currency exchange", "Обмін валют")}</Link></>}
      {user && <>{' | '}<span>{user.displayName}</span>{' '}<button type="button" onClick={async () => {
        setLogoutError('')
        try { await logout() } catch { setLogoutError(t("You signed out locally. The server did not confirm sign-out.", "Локальну сесію завершено, але сервер не підтвердив вихід.")) }
      }}>{t("Sign out", "Вийти")}</button></>}
    </nav></header>
    {logoutError && <p role="alert">{logoutError}</p>}
    <main key={path}>{content || <section><h1>{t("Page not found", "Сторінку не знайдено")}</h1><Link to="/">{t("Go home", "На головну")}</Link></section>}</main>
  </>
}
