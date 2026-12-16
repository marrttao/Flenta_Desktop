
import { useCallback, useEffect, useState, useMemo, useRef, type ReactNode } from 'react';

import { useOperationConfirmation } from '../ui/OperationConfirmation';
import { AuthContext } from './authContext';

import { authApi } from '../api/authApi';
import { ApiError, apiRequest, type ApiRequestOptions } from '../api/httpClient';
import { clearVerifier, getVerifier, startPkce } from '../api/pkce';

import { storageService, StorageKeys } from '../../../storage/index';

import type
{
	AuthContextValue,
	AuthRegisterResult,
	AuthRequestOptions,
	AuthSession,
	AuthSessionInfo,
	AuthUser
} from '../types';

import { useIdleTimeout } from '../hooks/useIdleTimeout';
import { useTokenExpiry } from '../hooks/useTokenExpiry';
import { getTokenExpiryMs } from '../utils/jwtUtils';
import { createSessionRefresh } from '../utils/sessionRefresh.js';

import { IdleTimeoutModal } from '../components/IdleTimeoutModal/IdleTimeoutModal';

interface AuthProviderProps
{
	children: ReactNode;
}

function readStatus(error: unknown): number | undefined
{
	if (typeof error === 'object' && error !== null && 'status' in error)
	{
		const value = (error as { status: unknown }).status;
		if (typeof value === 'number') { return value; }
	}
	return undefined;
}

function persist(value: AuthSession | null): void
{
	try
	{
		if (value)
		{
			storageService.setItem(StorageKeys.ACCESS_TOKEN, value.accessToken);
			storageService.setItem(StorageKeys.REFRESH_TOKEN, value.refreshToken);
			storageService.setItem(StorageKeys.SESSION_USER_ID, value.user.id);
		}
		else
		{
			storageService.removeItem(StorageKeys.ACCESS_TOKEN);
			storageService.removeItem(StorageKeys.REFRESH_TOKEN);
			storageService.removeItem(StorageKeys.SESSION_USER_ID);
		}
	}
	catch {}
}

function resolveExpiresAt(value: AuthSession | null): number | null
{
	if (!value) { return null; }
	if (typeof value.expiresIn === 'number' && value.expiresIn > 0) { return Date.now() + value.expiresIn * 1000; }
	return getTokenExpiryMs(value.accessToken);
}

function AuthProvider({ children }: AuthProviderProps)
{
	const [user, setUser] = useState<AuthUser | null>(null);
	const [kycEpoch, setKycEpoch] = useState(0);
	const [isRestoringSession, setIsRestoringSession] = useState(true);
	const [expiresAt, setExpiresAt] = useState<number | null>(null);

	const { msUntilExpiry } = useTokenExpiry(expiresAt);

	const { confirm, cancel, dialog } = useOperationConfirmation();
	const session = useRef<AuthSession | null>(null);
	const version = useRef<number>(0);
	const restoring = useRef<Promise<AuthSession> | null>(null);

	const acceptSession = useCallback
	(
		(value: AuthSession | null) =>
		{
			const ownerChanged = session.current?.user.id !== value?.user.id;
			session.current = value;

			setUser(value?.user ?? null);
			if (ownerChanged) { cancel(); setKycEpoch((epoch) => epoch + 1); }
			setExpiresAt(resolveExpiresAt(value));
			persist(value);
		},
		[cancel]
	);

	const refreshCurrentSession = useMemo(() => createSessionRefresh({
		getSession: () => session.current,
		getVersion: () => version.current,
		refresh: (token: string) => authApi.refresh(token) as Promise<AuthSession>,
		acceptSession,
		endSession: () => { version.current += 1; acceptSession(null); },
	}), [acceptSession]);

	const request = useCallback
	(
		async <Type = unknown,>(path: string, options?: AuthRequestOptions): Promise<Type> =>
		{
			if (!session.current) { throw new Error("You need to login first"); }

			const currentVersion = version.current;
			const usedToken = session.current.accessToken;
			const send = async (requestOptions: ApiRequestOptions): Promise<Type> =>
			{
				try
				{
					const result = await apiRequest<Type>(path, requestOptions).catch(error => {
						if (!(error instanceof ApiError) || !error.challenge || currentVersion !== version.current) throw error;
						const challenge = error.challenge;
						return confirm<Type>(challenge, code => {
							if (currentVersion !== version.current) throw new Error('Session was closed!');
							return apiRequest<Type>(path, { ...requestOptions, otp: { id: challenge.id, code } });
						});
					});
					if (currentVersion !== version.current) { throw new Error('Session was closed!'); }
					return result;
				}
				catch (error)
				{
					if (currentVersion === version.current && error instanceof ApiError && error.code === 'auth.blocked') {
						version.current += 1;
						acceptSession(null);
					}
					if (currentVersion === version.current && !path.startsWith('/api/kyc')
						&& error instanceof ApiError && error.code?.startsWith('kyc.'))
						setKycEpoch((epoch) => epoch + 1);
					throw error;
				}
			};

			try { return await send({ ...options, token: usedToken }); }
			catch (error)
			{
				if (readStatus(error) !== 401 || !session.current || currentVersion !== version.current) { throw error; }
				if (session.current.accessToken !== usedToken) { return send({ ...options, token: session.current.accessToken }); }
				const refreshedSession = await refreshCurrentSession();
				if (currentVersion !== version.current) { throw new Error('Session was closed!'); }
				return send({ ...options, token: refreshedSession.accessToken });
			}
		},
		[refreshCurrentSession, confirm, acceptSession]
	);

	const verifyMfa = useCallback(async (factorId: string, code: string) => {
		const original = session.current;
		const currentVersion = version.current;
		if (!original) throw new Error('Sign in first.');
		const upgraded = await request<AuthSession>('/api/auth/mfa/verify', { method: 'POST', body: { factorId, code } });
		if (version.current !== currentVersion || session.current?.user.id !== original.user.id) return;
		if (upgraded.user.id !== original.user.id || !upgraded.user.mfaVerified) throw new Error('Authenticator confirmation failed.');
		version.current += 1;
		acceptSession(upgraded);
	}, [request, acceptSession]);

	const login = useCallback
	(
		async (email: string, password: string) =>
		{
			const value = await (authApi.login({email, password}) as Promise<AuthSession>);
			version.current++;
			acceptSession(value);
		},
		[acceptSession]
	);

	const register = useCallback
	(
		async (email: string, password: string, displayName: string, contactPhone?: string): Promise<AuthRegisterResult> =>
		{
			const codeChallenge = await startPkce();
			const result = await (authApi.register({email, password, displayName, codeChallenge, contactPhone}) as Promise<AuthRegisterResult>);

			if (result.session)
			{
				clearVerifier();
				version.current++;
				acceptSession(result.session);
			}

			return result;
		},
		[acceptSession]
	);

	const logout = useCallback
	(
		async () =>
		{
			const token = session.current?.accessToken;

			version.current++;
			acceptSession(null);

			if (token)
			{
				try { await authApi.logout(token); }
				catch {}
			}
		},
		[acceptSession]
	);

	const recover = useCallback
	(
		async (email: string) =>
		{
			await authApi.recover({ email });
		},
		[]
	);

	const verifyRecoveryCode = useCallback
	(
		async (email: string, code: string) =>
		{
			const value = await (authApi.verifyRecovery({ email, code }) as Promise<AuthSession>);
			version.current++;
			acceptSession(value);
		},
		[acceptSession]
	);

	const exchangeCode = useCallback
	(
		async (code: string) =>
		{
			const value = await (authApi.exchange(code, getVerifier()) as Promise<AuthSession>);

			clearVerifier();
			version.current++;
			acceptSession(value);
		},
		[acceptSession]
	);

	const updateUser = useCallback
	(
		(profile: AuthUser) =>
		{
			if (session.current?.user.id === profile.id) { acceptSession({ ...session.current, user: profile }); }
		},
		[acceptSession]
	);

	const refreshSession = useCallback
	(
		async () =>
		{
			if (!session.current?.refreshToken) { return; }

			await refreshCurrentSession();
		},
		[refreshCurrentSession]
	);

	useEffect
	(
		() =>
		{
			let active = true;
			const restoringVersion = version.current;
			const refreshToken = storageService.getItem(StorageKeys.REFRESH_TOKEN);
			if (!refreshToken) { setIsRestoringSession(false); return; }

			(
				async () =>
				{
					try
					{
						restoring.current ??= authApi.refresh(refreshToken) as Promise<AuthSession>;
						const restored = await restoring.current;

						if (!active || restoringVersion !== version.current) { return; }
						acceptSession(restored);
					}
					catch (error)
					{
						if (!active || restoringVersion !== version.current) { return; }
						if ([400, 401, 403].includes(readStatus(error) ?? 0)) { acceptSession(null); }
					}
					finally
					{
						if (active) { restoring.current = null; setIsRestoringSession(false); }
					}
				}
			)();

			return () => { active = false; };
		},
		[acceptSession]
	);

	const idle = useIdleTimeout
	(
		{
			expiresAt,
			msBeforeExpiry: 30_000,
			onRefresh: refreshSession,
			onLogout: logout
		}
	);

	const sessionInfo = useMemo<AuthSessionInfo | null>
	(
		() =>
		{
			if (!session.current) { return null; }

			const current = session.current;

			return {
				expiresAt,
				msUntilExpiry,
				expiresIn: current?.expiresIn ?? null
			};
		},
		[user, expiresAt, msUntilExpiry]
	);

	const value = useMemo<AuthContextValue>
	(
		() => ({
			user,
			kycEpoch,
			isRestoringSession,
			sessionInfo,
			request,
			verifyMfa,
			login,
			register,
			recover,
			verifyRecoveryCode,
			exchangeCode,
			logout,
			updateUser,
			refreshSession
		}),
		[
			user,
			kycEpoch,
			isRestoringSession,
			sessionInfo,
			request,
			verifyMfa,
			login,
			register,
			recover,
			verifyRecoveryCode,
			exchangeCode,
			logout,
			updateUser,
			refreshSession
		]
	);

	return (
		<AuthContext.Provider value={value}>
			{children}
			{dialog}
			<IdleTimeoutModal isOpen={idle.isModalOpen} secondsLeft={idle.secondsLeft} onStay={idle.stayHere} onLogout={idle.logoutNow}/>
		</AuthContext.Provider>
	);
}

export type { AuthProviderProps };

export { AuthProvider };
