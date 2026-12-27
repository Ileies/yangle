import { requireAlbumAccess } from '#lib/server/albums.js';
import { listDownloadableFor } from '#lib/server/downloads.js';
import { requireUser } from '#lib/server/requireUser.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const albumId = Number(event.params.id);
	const { album } = await requireAlbumAccess(albumId, user.email);

	const entries = await listDownloadableFor(albumId, user.email);
	return {
		album: { id: album.id, name: album.name },
		entries: entries.map(({ photo, decision, badge }) => ({
			photo: {
				id: photo.id,
				contentHash: photo.contentHash,
				displayName: photo.displayName,
				width: photo.width,
				height: photo.height
			},
			fileSize: photo.fileSize,
			hasCompatible: photo.compatOriginalPath !== null,
			decision,
			badge
		}))
	};
};
