import { redirect } from '@sveltejs/kit';
import { consumeMagicLink } from '#lib/server/auth.js';
import { safeRedirectTo } from '#lib/server/redirectTo.js';
import { setSessionCookie } from '#lib/server/sessionCookie.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const token = url.searchParams.get('token');
	if (!token) redirect(303, '/login?error=missing');

	const consumed = await consumeMagicLink(token);
	if (!consumed) redirect(303, '/login?error=invalid');

	setSessionCookie(cookies, consumed.sessionToken);
	redirect(303, safeRedirectTo(consumed.redirectTo) ?? '/');
};
