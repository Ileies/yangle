import { db } from './db';
import { decisions } from './db/schema';
import { inArray } from 'drizzle-orm';
import { listMembers } from './albums';
import { listResolvedUndecided } from './photos';
import { DecisionStatus } from '#lib/types.js';
import type { Album, AlbumMember } from '#lib/types.js';

export type ConflictEntry = {
	photo: { id: number; contentHash: string; displayName: string; width: number; height: number };
	votes: { name: string; pictureId: string | null; you: boolean; status: DecisionStatus }[];
};

// The photos of a `together` album that need a joint call: every member has made a real decision
// (not Undecided) AND those decisions don't all agree. Photos somebody hasn't sorted yet and photos
// everyone agrees on are both excluded - there is nothing to settle for either.
export async function listConflicts(
	album: Pick<Album, 'id' | 'ownerEmail'>,
	viewerEmail: string,
	members?: AlbumMember[]
): Promise<ConflictEntry[]> {
	const everyone = members ?? (await listMembers(album));
	if (everyone.length <= 1) return [];

	const photos = await listResolvedUndecided(album.id);
	if (photos.length === 0) return [];

	const rows = await db.query.decisions.findMany({
		where: inArray(
			decisions.photoId,
			photos.map((photo) => photo.id)
		)
	});
	const byPhoto = Map.groupBy(rows, (row) => row.photoId);

	const conflicts: ConflictEntry[] = [];
	for (const photo of photos) {
		const byEmail = new Map(byPhoto.get(photo.id)?.map((row) => [row.email, row.status]));
		const votes = everyone.map(({ email, name, pictureId }) => ({
			name,
			pictureId,
			you: email === viewerEmail,
			status: byEmail.get(email) ?? DecisionStatus.Undecided
		}));
		const allDecided = votes.every((vote) => vote.status !== DecisionStatus.Undecided);
		const allAgree = votes.every((vote) => vote.status === votes[0].status);
		if (!allDecided || allAgree) continue;

		const { id, contentHash, displayName, width, height } = photo;
		conflicts.push({ photo: { id, contentHash, displayName, width, height }, votes });
	}
	return conflicts;
}
