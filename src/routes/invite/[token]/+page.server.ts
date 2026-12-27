import { error } from '@sveltejs/kit';
import { getAlbumByInviteToken, getAlbumRole, listMembers } from '#lib/server/albums.js';
import { albumTone } from '#lib/tones.js';
import type { PageServerLoad } from './$types';

// Also for visitors who are not signed in: they should see who invites them to what before being
// asked for an email address. Whoever has the link could find that out by signing in anyway.
export const load: PageServerLoad = async ({ params, locals }) => {
	const album = await getAlbumByInviteToken(params.token);
	if (!album || !album.inviteRole) error(404, 'This invite link is invalid or has been revoked');

	const [owner] = await listMembers(album);
	const existingRole = locals.user ? await getAlbumRole(album.id, locals.user.email) : null;
	return {
		// The id only matters to members. Everyone else gets it by joining.
		albumId: existingRole ? album.id : null,
		tone: albumTone(album.id),
		albumName: album.name,
		ownerName: owner.name,
		inviteRole: album.inviteRole,
		token: params.token
	};
};
