import { fail, redirect } from '@sveltejs/kit';
import { createAlbum } from '#lib/server/albums.js';
import { requireUser } from '#lib/server/requireUser.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	requireUser(event);
};

export const actions: Actions = {
	default: async (event) => {
		const user = requireUser(event);

		const data = await event.request.formData();
		const name = String(data.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Give the album a name.' });

		const album = await createAlbum(user.email, name);
		// An album without photos is no use yet, so adding them is always the next step.
		redirect(303, `/albums/${album.id}/upload`);
	}
};
