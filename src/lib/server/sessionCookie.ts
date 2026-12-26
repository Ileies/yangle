import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';
import { SESSION_COOKIE, SESSION_TTL_MS } from '#lib/constants.js';

export function setSessionCookie(cookies: Cookies, sessionToken: string): void {
	cookies.set(SESSION_COOKIE, sessionToken, {
		path: '/',
		httpOnly: true,
		secure: !dev,
		sameSite: 'lax',
		maxAge: SESSION_TTL_MS / 1000
	});
}
