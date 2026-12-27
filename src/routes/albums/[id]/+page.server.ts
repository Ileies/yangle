import {
	canContribute,
	listMembers,
	requireAlbumAccess,
	unsortedPerMember
} from '#lib/server/albums.js';
import { listConflicts } from '#lib/server/conflicts.js';
import { getDecisionsFor } from '#lib/server/decisions.js';
import { listAlbumPhotos } from '#lib/server/photos.js';
import { requireUser } from '#lib/server/requireUser.js';
import { AlbumRole, DecisionMode } from '#lib/types.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const albumId = Number(event.params.id);
	const { album, role } = await requireAlbumAccess(albumId, user.email);

	const [photos, members] = await Promise.all([listAlbumPhotos(albumId), listMembers(album)]);
	const decisions = await getDecisionsFor(
		user.email,
		photos.map((photo) => photo.id)
	);

	// What the others are up to only matters, and is only shown, when the result is a joint one.
	const isTogether = album.decisionMode === DecisionMode.Together && members.length > 1;
	const [conflicts, unsorted] = isTogether
		? await Promise.all([
				listConflicts(album, user.email, members),
				unsortedPerMember(albumId, members)
			])
		: [[], new Map<string, number>()];

	return {
		album: { id: album.id, name: album.name },
		isOwner: role === AlbumRole.Owner,
		ownerName: members[0].name,
		memberCount: members.length,
		canContribute: canContribute(role),
		photos,
		decisions: Array.from(decisions),
		together: isTogether
			? {
					conflicts: conflicts.length,
					stillSorting: members
						.filter(({ email }) => email !== user.email && (unsorted.get(email) ?? 0) > 0)
						.map(({ name }) => name)
				}
			: null
	};
};
