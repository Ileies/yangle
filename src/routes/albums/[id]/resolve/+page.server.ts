import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { listMembers, requireAlbumAccess, unsortedPerMember } from '#lib/server/albums.js';
import { listConflicts } from '#lib/server/conflicts.js';
import { requireUser } from '#lib/server/requireUser.js';
import { DecisionMode } from '#lib/types.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const albumId = Number(event.params.id);
	const { album } = await requireAlbumAccess(albumId, user.email);
	if (album.decisionMode !== DecisionMode.Together) {
		// The owner has switched it off again, for example. There is nothing to settle then.
		redirect(303, resolve('/albums/[id]', { id: event.params.id }));
	}

	const members = await listMembers(album);
	const [conflicts, unsorted] = await Promise.all([
		listConflicts(album, user.email, members),
		unsortedPerMember(albumId, members)
	]);
	return {
		album: { id: album.id, name: album.name },
		conflicts,
		alone: members.length === 1,
		stillSorting: members
			.map(({ email, name, pictureId }) => ({
				name,
				pictureId,
				you: email === user.email,
				left: unsorted.get(email) ?? 0
			}))
			.filter(({ left }) => left > 0)
	};
};
