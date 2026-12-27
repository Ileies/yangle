import { redirect } from '@sveltejs/kit';
import { heicSupported } from '#lib/server/storage.js';
import type { PageServerLoad } from './$types';

// Visitors get to know Yangle first. Whoever is signed in already knows it.
export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/albums');
	return { heicSupported };
};
