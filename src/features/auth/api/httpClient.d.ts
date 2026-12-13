export interface Challenge { id: string; demoCode: string; expiresAt: string; remaining: number }
export interface ApiRequestOptions
{
	method?: string;
	body?: unknown;
	token?: string | null;
	idempotencyKey?: string;
	otp?: { id: string; code: string };
}

export class ApiError extends Error
{
	constructor(message: string, status: number, code?: string | null);

	status: number;
	challenge?: Challenge;
	remaining?: number;
	code: string | null;
}

export function apiRequest<Type = unknown>(path: string, options?: ApiRequestOptions): Promise<Type>;
