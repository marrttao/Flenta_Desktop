import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom'

import { useWorkspaceText } from '../../workspace/model/useWorkspaceText';
import { useAuth } from '../providers/authContext';



interface ProtectedRouteProps
{
	children: ReactNode;
	redirectTo?: string;
}



function ProtectedRoute({ children, redirectTo = '/auth/sign-in' }: ProtectedRouteProps)
{
	const { user, isRestoringSession } = useAuth();
	const { text: t } = useWorkspaceText();
	if (isRestoringSession) { return <p role="status">{t('Restoring session…', 'Відновлюємо сесію…')}</p>; }
	
	if (!user) { return <Navigate to={redirectTo} replace/> }

	return <>{children}</>
}



export type { ProtectedRouteProps };

export { ProtectedRoute };
