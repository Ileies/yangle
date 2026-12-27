import { countDecisions } from '#lib/decisionMeta.js';
import { canContribute, requireAlbumAccess } from '#lib/server/albums.js';
import { getDecisionsFor } from '#lib/server/decisions.js';
import { listPendingDuplicateClusters, listResolvedUndecided } from '#lib/server/photos.js';
import { requireUser } from '#lib/server/requireUser.js';
import { DecisionMode, DecisionStatus, type DeckPhoto } from '#lib/types.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const albumId = Number(event.params.id);
	const { album, role } = await requireAlbumAccess(albumId, user.email);

	const [similar, resolved] = await Promise.all([
		listPendingDuplicateClusters(albumId),
		listResolvedUndecided(albumId)
	]);
	const decisions = await getDecisionsFor(
		user.email,
		resolved.map((photo) => photo.id)
	);
	const statusOf = (photo: { id: number }) => decisions.get(photo.id) ?? DecisionStatus.Undecided;
	const queue = resolved.filter((photo) => statusOf(photo) === DecisionStatus.Undecided);

	const toDeckPhoto = (photo: (typeof resolved)[number]): DeckPhoto => ({
		id: photo.id,
		contentHash: photo.contentHash,
		perceptualHash: photo.perceptualHash ?? '',
		displayName: photo.displayName,
		width: photo.width,
		height: photo.height,
		orientation: photo.orientation,
		duplicateGroupId: photo.duplicateGroupId
	});

	return {
		album: {
			id: album.id,
			name: album.name,
			together: album.decisionMode === DecisionMode.Together
		},
		canContribute: canContribute(role),
		photoCount: similar.length + resolved.length,
		// What was sorted before this session, so that the progress covers the whole album.
		sortedBefore: { ...countDecisions(resolved.map(statusOf)), undecided: 0 },
		similar: similar.map(toDeckPhoto),
		queue: queue.map(toDeckPhoto)
	};
};
