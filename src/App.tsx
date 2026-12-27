import { BrowserRouter, Link, Route, Routes, Navigate } from 'react-router-dom'
import { useLocation } from 'react-router-dom'

import { useDesktopShortcuts } from './features/workspace/ui/DesktopHistory'
import { AppProviders } from './context/AppProviders'
import { AppRoutes } from './app/routes/AppRoutes'

import { LanguageSwitcher } from './features/localization/index'
import { ThemeSwitcher } from './features/theme/index'

import { TestHomePage } from './test/index'
import
{
    FeaturesHomePage, FeaturesTestPage,
	UiHomePage, UiTestPage,
	ApiHomePage, ApiTestPage
} from './test/index'

import './App.css'



function NotFoundPage()
{
	const location = useLocation()

	return (
		<div>
			<h1>404 — no route for {location.pathname}</h1>
			<p><Link to="/">Home</Link></p>
		</div>
	);
}



function App()
{
	useDesktopShortcuts()
	return (
		<AppProviders>
			<BrowserRouter>
				<div style={{ position: 'fixed', top: '16px', right: '16px', zIndex: 100, display: 'flex', gap: '8px' }}>
					<LanguageSwitcher/>
					<ThemeSwitcher/>
				</div>


				<Routes>
					<Route path="/" element={<AppRoutes/>}/>
					<Route path="/home" element={<Navigate to="/" replace/>}/>
					<Route path="/auth/*" element={<AppRoutes/>}/>
					<Route path="/profile" element={<AppRoutes/>}/>
					<Route path="/banking" element={<AppRoutes/>}/>
					<Route path="/finance" element={<AppRoutes/>}/>
					<Route path="/kyc" element={<AppRoutes/>}/>
					<Route path="/cards/*" element={<AppRoutes/>}/>
					<Route path="/analytics" element={<AppRoutes/>}/>
					<Route path="/transfers" element={<AppRoutes/>}/>
					<Route path="/exchange" element={<AppRoutes/>}/>
                    <Route path="/savings" element={<AppRoutes/>}/>
                    <Route path="/notifications" element={<AppRoutes/>}/>
                    <Route path="/payments" element={<AppRoutes/>}/>
                    <Route path="/top-up" element={<AppRoutes/>}/>
                    <Route path="/statement" element={<AppRoutes/>}/>
                    <Route path="/transactions" element={<AppRoutes/>}/>
					<Route path="/support" element={<AppRoutes/>}/>
					<Route path="/settings" element={<AppRoutes/>}/>
					<Route path="/settings/*" element={<AppRoutes/>}/>
					<Route path="/admin" element={<AppRoutes/>}/>
					<Route path="/admin/clients" element={<AppRoutes/>}/>
                    <Route path="/admin/clients/:id" element={<AppRoutes/>}/>
                    <Route path="/admin/kyc" element={<AppRoutes/>}/>
                    <Route path="/admin/transactions" element={<AppRoutes/>}/>
                    <Route path="/admin/support" element={<AppRoutes/>}/>
                    <Route path="/admin/settings" element={<AppRoutes/>}/>
                    <Route path="/admin/notifications" element={<AppRoutes/>}/>



					<Route path="/test" element={<TestHomePage/>}/>

					<Route path="/features/test" element={<FeaturesHomePage/>}/>
					<Route path="/features/:featureName/test" element={<FeaturesTestPage/>}/>

					<Route path="/ui/test" element={<UiHomePage/>}/>
					<Route path="/ui/:uiComponentName/test" element={<UiTestPage/>}/>

					<Route path="/api/test" element={<ApiHomePage/>}/>
					<Route path="/api/:apiName/test" element={<ApiTestPage/>}/>



					<Route path="*" element={<NotFoundPage/>}/>
				</Routes>
			</BrowserRouter>
		</AppProviders>
	)
}



export default App
