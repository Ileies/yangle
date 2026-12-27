import { error, fail, redirect } from '@sveltejs/kit';
import { destroyAllSessions, updateDisplayName } from '#lib/server/auth.js';
import {
	disconnectRizinos,
	getRizinosConnection,
	rizinosEnabled,
	rizinosErrorMessage,
	startRizinosLogin
} from '#lib/server/rizinos.js';
import { requireUser } from '#lib/server/requireUser.js';
import { SESSION_COOKIE } from '#lib/constants.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);

	const connection = await getRizinosConnection(user.email);
	const result = event.url.searchParams.get('rizinos');
	return {
		user,
		rizinos: {
			enabled: rizinosEnabled,
			connectedAt: connection?.connectedAt ?? null,
			justConnected: result === 'done' && connection !== null,
			error: rizinosErrorMessage(result)
		}
	};
};

export const actions: Actions = {
	updateName: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/login');

		const data = await request.formData();
		const displayName = String(data.get('displayName') ?? '').trim();
		if (!displayName) return fail(400, { error: 'Display name cannot be empty.' });

		await updateDisplayName(locals.user.email, displayName);
		return { updated: true };
	},

	connectRizinos: async ({ cookies, locals }) => {
		if (!locals.user) redirect(303, '/login');
		if (!rizinosEnabled) error(404, 'Login with RizinOS is not set up');

		const url = await startRizinosLogin(cookies, { connectEmail: locals.user.email });
		if (url) redirect(303, url, { external: [url.origin] });
		redirect(303, '/profile?rizinos=unavailable');
	},

	disconnectRizinos: async ({ locals }) => {
		if (!locals.user) redirect(303, '/login');

		await disconnectRizinos(locals.user.email);
		redirect(303, '/profile');
	},

	logoutEverywhere: async ({ cookies, locals }) => {
		if (!locals.user) redirect(303, '/login');

		await destroyAllSessions(locals.user.email);
		cookies.delete(SESSION_COOKIE, { path: '/' });
		redirect(303, '/login');
	}
};
