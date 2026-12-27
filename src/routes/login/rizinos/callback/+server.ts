import { redirect } from '@sveltejs/kit';
import { createSession } from '#lib/server/auth.js';
import { finishRizinosLogin } from '#lib/server/rizinos.js';
import { setSessionCookie } from '#lib/server/sessionCookie.js';
import type { RequestHandler } from './$types';

// Where RizinOS sends the browser back to. The address of this route is registered there.
export const GET: RequestHandler = async ({ url, cookies, locals }) => {
	const result = await finishRizinosLogin(cookies, url.search, locals.user?.email ?? null);

	if (result.type === 'connected') redirect(303, '/profile?rizinos=done');
	if (result.type === 'signedIn') {
		setSessionCookie(cookies, await createSession(result.email));
		redirect(303, result.redirectTo ?? '/');
	}

	const params = new URLSearchParams({ rizinos: result.error });
	if (locals.user) redirect(303, `/profile?${params}`);
	// These two are solved in the profile, so signing in by email leads there.
	const solvedInProfile = result.error === 'connected' || result.error === 'unverified';
	const redirectTo = result.redirectTo ?? (solvedInProfile ? '/profile' : null);
	if (redirectTo) params.set('redirectTo', redirectTo);
	redirect(303, `/login?${params}`);
};
