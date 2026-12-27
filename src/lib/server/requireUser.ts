import { redirect, type RequestEvent } from '@sveltejs/kit';
import type { User } from '#lib/types.js';

// For pages that need an account. Signing in leads back to the page that was asked for, so a link
// to an album works for someone who is not signed in yet.
export function requireUser({ locals, url }: Pick<RequestEvent, 'locals' | 'url'>): User {
	if (locals.user) return locals.user;
	const params = new URLSearchParams({ redirectTo: url.pathname + url.search });
	redirect(303, `/login?${params}`);
}
