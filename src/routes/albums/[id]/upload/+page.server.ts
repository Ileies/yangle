import { error } from '@sveltejs/kit';
import { canContribute, requireAlbumAccess } from '#lib/server/albums.js';
import { requireUser } from '#lib/server/requireUser.js';
import { heicSupported } from '#lib/server/storage.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const { album, role } = await requireAlbumAccess(Number(event.params.id), user.email);
	if (!canContribute(role)) error(403, 'You may not add photos to this album');

	return { album: { id: album.id, name: album.name }, heicSupported };
};
