import { error } from '@sveltejs/kit';
import { listMembers, requireAlbumAccess } from '#lib/server/albums.js';
import { requireUser } from '#lib/server/requireUser.js';
import { AlbumRole } from '#lib/types.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const { album, role } = await requireAlbumAccess(Number(event.params.id), user.email);
	if (role !== AlbumRole.Owner) error(403, 'Only the owner of the album can change its settings');

	const [, ...members] = await listMembers(album);
	return {
		album: {
			id: album.id,
			name: album.name,
			decisionMode: album.decisionMode,
			inviteToken: album.inviteToken,
			inviteRole: album.inviteRole
		},
		members
	};
};
