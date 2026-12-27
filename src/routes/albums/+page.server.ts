import { listAlbumsFor } from '#lib/server/albums.js';
import { requireUser } from '#lib/server/requireUser.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	return { albums: await listAlbumsFor(user.email) };
};
