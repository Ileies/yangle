import { db } from './db';
import { decisions, photoNameVariants, photos, users } from './db/schema';
import { and, eq, gt, inArray, isNull, notExists, notInArray } from 'drizzle-orm';
import { burstFingerprint, deleteStoredFiles, type StoredImage } from './storage';
import type { AlbumPhoto, Photo } from '#lib/types.js';
import { buildBurstClusters, type BurstCandidate } from './burstSimilarity';
import { compareImageNames } from '#lib/imageNames.js';

// Of these content hashes, which ones already exist in the album - keyed by hash so the
// upload flow can skip re-sending bytes it already has and instead surface a name conflict.
export async function findExistingByHash(
	albumId: number,
	hashes: string[]
): Promise<Map<string, Photo>> {
	if (hashes.length === 0) return new Map();
	const rows = await db.query.photos.findMany({
		where: and(eq(photos.albumId, albumId), inArray(photos.contentHash, hashes))
	});
	return new Map(rows.map((row) => [row.contentHash, row]));
}

export async function insertPhoto(
	albumId: number,
	uploadedBy: string,
	displayName: string,
	stored: StoredImage
): Promise<Photo> {
	const [photo] = await db
		.insert(photos)
		.values({
			albumId,
			uploadedBy,
			displayName,
			contentHash: stored.contentHash,
			perceptualHash: stored.perceptualHash,
			// Sorted like any other photo, unless groupSimilarShots finds others that look the same.
			duplicateResolved: true,
			originalPath: stored.originalPath,
			compatOriginalPath: stored.compatOriginalPath,
			thumbnailPath: stored.thumbnailPath,
			previewPath: stored.previewPath,
			width: stored.width,
			height: stored.height,
			orientation: stored.orientation,
			fileSize: stored.fileSize,
			takenAt: stored.takenAt,
			latitude: stored.latitude,
			longitude: stored.longitude,
			uploadedAt: Date.now()
		})
		.returning();
	return photo;
}

// Records that this content hash has also been seen under `name`, without changing which
// name the photo currently displays under - that choice is made explicitly via
// `setDisplayName` once the uploader resolves the conflict.
export async function recordNameVariant(photoId: number, name: string): Promise<void> {
	const existing = await db.query.photoNameVariants.findFirst({
		where: and(eq(photoNameVariants.photoId, photoId), eq(photoNameVariants.name, name))
	});
	if (existing) return;
	await db.insert(photoNameVariants).values({ photoId, name, seenAt: Date.now() });
}

export async function setDisplayName(photoId: number, displayName: string): Promise<void> {
	await db.update(photos).set({ displayName }).where(eq(photos.id, photoId));
}

export async function getPhoto(photoId: number): Promise<Photo | null> {
	const photo = await db.query.photos.findFirst({ where: eq(photos.id, photoId) });
	return photo ?? null;
}

// Confirms `photoId` actually belongs to `albumId` before a route acts on it - guards against a
// crafted/copy-pasted id from a different album being used to force a decision or resolution
// onto photos/participants the caller has no business touching.
export async function getPhotoInAlbum(albumId: number, photoId: number): Promise<Photo | null> {
	const photo = await db.query.photos.findFirst({
		where: and(eq(photos.albumId, albumId), eq(photos.id, photoId))
	});
	return photo ?? null;
}

// Batched version of getPhotoInAlbum, for validating every id in a decisions batch belongs to
// the album before any of them are written - returns just the matching ids.
export async function getPhotosInAlbum(albumId: number, photoIds: number[]): Promise<Photo[]> {
	if (photoIds.length === 0) return [];
	return db.query.photos.findMany({
		where: and(eq(photos.albumId, albumId), inArray(photos.id, photoIds))
	});
}

export async function listPhotos(albumId: number): Promise<Photo[]> {
	const rows = await db.query.photos.findMany({ where: eq(photos.albumId, albumId) });
	return rows.sort((a, b) => compareImageNames(a.displayName, b.displayName) || a.id - b.id);
}

// The album's photos for its page and the viewer, in the order of their file names.
export async function listAlbumPhotos(albumId: number): Promise<AlbumPhoto[]> {
	const rows = await db
		.select({
			id: photos.id,
			contentHash: photos.contentHash,
			displayName: photos.displayName,
			width: photos.width,
			height: photos.height,
			fileSize: photos.fileSize,
			takenAt: photos.takenAt,
			uploadedAt: photos.uploadedAt,
			uploaderName: users.displayName,
			uploaderPictureId: users.pictureId,
			latitude: photos.latitude,
			longitude: photos.longitude
		})
		.from(photos)
		.innerJoin(users, eq(users.email, photos.uploadedBy))
		.where(eq(photos.albumId, albumId));
	return rows.sort((a, b) => compareImageNames(a.displayName, b.displayName) || a.id - b.id);
}

export async function listPhotoNames(albumId: number): Promise<string[]> {
	const rows = await db.query.photos.findMany({
		where: eq(photos.albumId, albumId),
		columns: { displayName: true }
	});
	return rows.map((row) => row.displayName);
}

// Removes the files of photos that are about to be deleted. Files are named after their content,
// so the same picture in another album, possibly somebody else's, is the same file on disk: it may
// only go together with the last photo that uses it.
export async function deleteFilesOf(rows: Photo[]): Promise<void> {
	if (rows.length === 0) return;
	const shared = await db
		.selectDistinct({ contentHash: photos.contentHash })
		.from(photos)
		.where(
			and(
				inArray(
					photos.contentHash,
					rows.map((row) => row.contentHash)
				),
				notInArray(
					photos.id,
					rows.map((row) => row.id)
				)
			)
		);
	const stillUsed = new Set(shared.map((row) => row.contentHash));
	await Promise.all(
		rows.filter((row) => !stillUsed.has(row.contentHash)).map((row) => deleteStoredFiles(row))
	);
}

// Permanently removes the given photos (must belong to `albumId`, so a crafted id from another
// album can't be deleted through here) - the DB rows plus every rendition on disk. Unlike a
// decision status, this can't be undone. Deletes files first while `rows` still holds their
// paths, then the DB rows (same ordering as deleteAlbum, and for the same reason - a crash
// between the two steps should leave orphaned-but-findable rows, not orphaned files with
// nothing left pointing at them).
export async function deletePhotos(albumId: number, ids: number[]): Promise<void> {
	if (ids.length === 0) return;
	const rows = await db.query.photos.findMany({
		where: and(eq(photos.albumId, albumId), inArray(photos.id, ids))
	});
	if (rows.length === 0) return;
	await deleteFilesOf(rows);
	await db.delete(photos).where(
		inArray(
			photos.id,
			rows.map((row) => row.id)
		)
	);
}

// Photos still awaiting a decision from this user, excluding ones stuck in an unresolved
// duplicate cluster (those must go through the bracket first, see groupSimilarShots below).
export async function listResolvedUndecided(albumId: number): Promise<Photo[]> {
	return db.query.photos.findMany({
		where: and(eq(photos.albumId, albumId), eq(photos.duplicateResolved, true)),
		orderBy: (photo, { asc }) => asc(photo.uploadedAt)
	});
}

// Every photo still sitting in an unresolved duplicate cluster, grouped by duplicateGroupId.
// The bracket itself (pairing/rounds) is derived client-side from this list, not stored.
export async function listPendingDuplicateClusters(albumId: number): Promise<Photo[]> {
	return db.query.photos.findMany({
		where: and(eq(photos.albumId, albumId), eq(photos.duplicateResolved, false)),
		orderBy: (photo, { asc }) => asc(photo.uploadedAt)
	});
}

const GROUPING_WINDOW_MS = 24 * 60 * 60 * 1000;
const FINGERPRINTS_AT_ONCE = 8;

// Groups the near-identical shots among the photos of one upload, once all of them have arrived
// (each file is sent in its own request). Photos from earlier uploads are intentionally left out:
// this identifies camera bursts, not similar scenes taken days apart. Complete-link matching and
// the stronger fingerprints live in burstSimilarity.ts. Returns the number of groups.
export async function groupSimilarShots(
	albumId: number,
	uploaderEmail: string,
	photoIds: number[]
): Promise<number> {
	if (photoIds.length < 2) return 0;

	// `photoIds` comes from the browser, so it only narrows down what this person really just
	// uploaded. Photos somebody already sorted stay where they are.
	const uploaded = await db.query.photos.findMany({
		where: and(
			eq(photos.albumId, albumId),
			eq(photos.uploadedBy, uploaderEmail),
			inArray(photos.id, photoIds),
			isNull(photos.duplicateGroupId),
			gt(photos.uploadedAt, Date.now() - GROUPING_WINDOW_MS),
			notExists(db.select().from(decisions).where(eq(decisions.photoId, photos.id)))
		),
		orderBy: (photo, { asc }) => asc(photo.id)
	});

	const candidates: BurstCandidate<Photo>[] = [];
	for (let i = 0; i < uploaded.length; i += FINGERPRINTS_AT_ONCE) {
		candidates.push(
			...(await Promise.all(
				uploaded
					.slice(i, i + FINGERPRINTS_AT_ONCE)
					.map(async (photo) => ({ photo, fingerprint: await burstFingerprint(photo) }))
			))
		);
	}

	const groups = buildBurstClusters(candidates).filter((cluster) => cluster.length > 1);
	for (const group of groups) {
		const memberIds = group.map(({ photo }) => photo.id);
		await db
			.update(photos)
			.set({ duplicateGroupId: Math.min(...memberIds), duplicateResolved: false })
			.where(inArray(photos.id, memberIds));
	}
	return groups.length;
}

// Called once a duplicate bracket narrows a cluster down to its single surviving photo - it
// no longer needs bracket resolution and flows into the normal swipe deck queue.
export async function resolveDuplicateSurvivor(photoId: number): Promise<void> {
	await db.update(photos).set({ duplicateResolved: true }).where(eq(photos.id, photoId));
}
