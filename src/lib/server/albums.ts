import { db } from './db';
import { albums, albumShares, decisions, photos, users } from './db/schema';
import { and, count, eq, inArray, max, ne, or } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { deleteFilesOf } from './photos';
import { randomToken } from '#lib/utils.js';
import { AlbumRole, DecisionMode, DecisionStatus, ResolveMode } from '#lib/types.js';
import type { Album, AlbumMember, AlbumShare, AlbumSummary, PhotoUrlRef } from '#lib/types.js';

const COVER_PHOTOS_PER_ALBUM = 3;

// Evenly spaced picks across the full upload timeline, rather than just the first n - a
// burst of near-identical shots uploaded back to back would otherwise fill every cover
// slot with what's effectively the same photo.
function spreadSample<T>(items: T[], count: number): T[] {
	if (items.length <= count) return items;
	if (count <= 1) return [items[0]];
	const picked: T[] = [];
	for (let i = 0; i < count; i++) {
		picked.push(items[Math.round((i * (items.length - 1)) / (count - 1))]);
	}
	return picked;
}

// Up to 3 photos per album, spread across its upload timeline, for the album cards.
async function coverPhotosFor(albumIds: number[]): Promise<Map<number, PhotoUrlRef[]>> {
	if (albumIds.length === 0) return new Map();
	const rows = await db.query.photos.findMany({
		where: inArray(photos.albumId, albumIds),
		columns: { id: true, albumId: true, contentHash: true },
		orderBy: (photo, { asc }) => asc(photo.uploadedAt)
	});
	const byAlbum = Map.groupBy(rows, (row) => row.albumId);
	const covers = new Map<number, PhotoUrlRef[]>();
	for (const [albumId, albumPhotos] of byAlbum) {
		covers.set(
			albumId,
			spreadSample(albumPhotos, COVER_PHOTOS_PER_ALBUM).map(({ id, contentHash }) => ({
				id,
				contentHash
			}))
		);
	}
	return covers;
}

function emptyCounts(): AlbumSummary['counts'] {
	return {
		[DecisionStatus.Undecided]: 0,
		[DecisionStatus.Keep]: 0,
		[DecisionStatus.Favorite]: 0,
		[DecisionStatus.Delete]: 0
	};
}

// Every album this user owns or was invited to, the one with the latest photos first.
export async function listAlbumsFor(email: string): Promise<AlbumSummary[]> {
	const shares = await db.query.albumShares.findMany({ where: eq(albumShares.email, email) });

	const rows = await db
		.select({
			id: albums.id,
			name: albums.name,
			ownerEmail: albums.ownerEmail,
			ownerName: users.displayName,
			createdAt: albums.createdAt
		})
		.from(albums)
		.innerJoin(users, eq(users.email, albums.ownerEmail))
		.where(
			or(
				eq(albums.ownerEmail, email),
				inArray(
					albums.id,
					shares.map((share) => share.albumId)
				)
			)
		);
	const albumIds = rows.map((row) => row.id);

	const [covers, statusRows, uploadRows, shareRows] = await Promise.all([
		coverPhotosFor(albumIds),
		db
			.select({ albumId: photos.albumId, status: decisions.status, photos: count() })
			.from(photos)
			.leftJoin(decisions, and(eq(decisions.photoId, photos.id), eq(decisions.email, email)))
			.where(inArray(photos.albumId, albumIds))
			.groupBy(photos.albumId, decisions.status),
		db
			.select({ albumId: photos.albumId, latest: max(photos.uploadedAt) })
			.from(photos)
			.where(inArray(photos.albumId, albumIds))
			.groupBy(photos.albumId),
		db
			.select({
				albumId: albumShares.albumId,
				person: { email: users.email, name: users.displayName, pictureId: users.pictureId }
			})
			.from(albumShares)
			.innerJoin(albums, eq(albums.id, albumShares.albumId))
			.innerJoin(users, eq(users.email, albumShares.email))
			.where(eq(albums.ownerEmail, email))
			.orderBy(albumShares.invitedAt)
	]);

	const latestUpload = new Map(uploadRows.map((row) => [row.albumId, row.latest ?? 0]));
	const sharesByAlbum = Map.groupBy(shareRows, (row) => row.albumId);
	const counts = new Map(albumIds.map((id) => [id, emptyCounts()]));
	for (const row of statusRows) {
		// No row in `decisions` yet means the same as `undecided`.
		counts.get(row.albumId)![row.status ?? DecisionStatus.Undecided] += row.photos;
	}

	const lastActivity = (row: (typeof rows)[number]) =>
		Math.max(latestUpload.get(row.id) ?? 0, row.createdAt);
	return rows
		.sort((a, b) => lastActivity(b) - lastActivity(a))
		.map((row) => ({
			id: row.id,
			name: row.name,
			ownerName: row.ownerEmail === email ? null : row.ownerName,
			sharedWith: (sharesByAlbum.get(row.id) ?? []).map(({ person }) => person),
			counts: counts.get(row.id)!,
			coverPhotos: covers.get(row.id) ?? []
		}));
}

async function albumIdsOf(email: string): Promise<number[]> {
	const [owned, shared] = await Promise.all([
		db.select({ id: albums.id }).from(albums).where(eq(albums.ownerEmail, email)),
		db.select({ id: albumShares.albumId }).from(albumShares).where(eq(albumShares.email, email))
	]);
	return [...owned, ...shared].map(({ id }) => id);
}

// Whether there is an album both of them are in, no matter whose it is.
export async function shareAnAlbum(email: string, otherEmail: string): Promise<boolean> {
	const [albumIds, others] = await Promise.all([albumIdsOf(email), albumIdsOf(otherEmail)]);
	return albumIds.some((id) => others.includes(id));
}

// The owner always has full (contributor-equivalent) rights, even without an albumShares row.
export async function getAlbumRole(albumId: number, email: string): Promise<AlbumRole | null> {
	const album = await db.query.albums.findFirst({ where: eq(albums.id, albumId) });
	if (!album) return null;
	if (album.ownerEmail === email) return AlbumRole.Owner;

	const share = await db.query.albumShares.findFirst({
		where: and(eq(albumShares.albumId, albumId), eq(albumShares.email, email))
	});
	return share?.role ?? null;
}

export function canContribute(role: AlbumRole | null): boolean {
	return role === AlbumRole.Owner || role === AlbumRole.Contributor;
}

// Shared "does this user have access" gate for every album-scoped route - fetches the album and
// the caller's role in one place so every route gets consistent 404-for-bad-id/missing-album vs.
// 403-for-no-access behavior instead of each repeating (and subtly diverging on) the same
// boilerplate. Throws via SvelteKit's `error()`, so callers can just await it and use the result.
export async function requireAlbumAccess(
	albumId: number,
	email: string
): Promise<{ album: Album; role: AlbumRole }> {
	if (!Number.isInteger(albumId)) error(404, 'Album not found');

	const album = await db.query.albums.findFirst({ where: eq(albums.id, albumId) });
	if (!album) error(404, 'Album not found');

	const role = await getAlbumRole(albumId, email);
	if (!role) error(403, 'No access to this album');

	return { album, role };
}

export async function createAlbum(ownerEmail: string, name: string): Promise<Album> {
	const [album] = await db
		.insert(albums)
		.values({ ownerEmail, name, decisionMode: DecisionMode.Independent, createdAt: Date.now() })
		.returning();
	return album;
}

export async function renameAlbum(albumId: number, name: string): Promise<void> {
	await db.update(albums).set({ name }).where(eq(albums.id, albumId));
}

export async function listShares(albumId: number): Promise<AlbumShare[]> {
	return db.query.albumShares.findMany({ where: eq(albumShares.albumId, albumId) });
}

// Every email with any access to the album - owner plus every share - used wherever a
// "together" decision needs to fan out to (or be compared across) all participants.
export async function listParticipants(albumId: number): Promise<string[]> {
	const album = await db.query.albums.findFirst({ where: eq(albums.id, albumId) });
	if (!album) return [];
	const shares = await listShares(albumId);
	return [album.ownerEmail, ...shares.map((share) => share.email)];
}

// The owner first, then everyone else in the order they were invited.
export async function listMembers(album: Pick<Album, 'id' | 'ownerEmail'>): Promise<AlbumMember[]> {
	const [owner, invited] = await Promise.all([
		db.query.users.findFirst({ where: eq(users.email, album.ownerEmail) }),
		db
			.select({
				email: albumShares.email,
				name: users.displayName,
				pictureId: users.pictureId,
				role: albumShares.role
			})
			.from(albumShares)
			.innerJoin(users, eq(users.email, albumShares.email))
			.where(eq(albumShares.albumId, album.id))
			.orderBy(albumShares.invitedAt)
	]);
	return [
		{
			email: album.ownerEmail,
			name: owner?.displayName ?? '',
			pictureId: owner?.pictureId ?? null,
			role: AlbumRole.Owner
		},
		...invited
	];
}

// How many photos of the album each of these members still has to sort.
export async function unsortedPerMember(
	albumId: number,
	members: AlbumMember[]
): Promise<Map<string, number>> {
	const [[album], sorted] = await Promise.all([
		db.select({ photos: count() }).from(photos).where(eq(photos.albumId, albumId)),
		db
			.select({ email: decisions.email, photos: count() })
			.from(decisions)
			.innerJoin(photos, eq(photos.id, decisions.photoId))
			.where(and(eq(photos.albumId, albumId), ne(decisions.status, DecisionStatus.Undecided)))
			.groupBy(decisions.email)
	]);
	const sortedBy = new Map(sorted.map((row) => [row.email, row.photos]));
	return new Map(members.map(({ email }) => [email, album.photos - (sortedBy.get(email) ?? 0)]));
}

// Changes what an existing member may do. Unlike `addOrUpdateShare` it never adds anyone.
export async function updateShareRole(
	albumId: number,
	email: string,
	role: AlbumRole
): Promise<boolean> {
	const updated = await db
		.update(albumShares)
		.set({ role })
		.where(and(eq(albumShares.albumId, albumId), eq(albumShares.email, email)))
		.returning({ id: albumShares.id });
	return updated.length > 0;
}

// Upsert - inviting someone already shared with just changes their role, it doesn't create a
// second row (the schema's unique(albumId, email) would reject that anyway).
export async function addOrUpdateShare(
	albumId: number,
	email: string,
	role: AlbumRole
): Promise<void> {
	// `album_shares.email` has an FK on `users.email` - inviting someone who's never signed in
	// needs a placeholder row first (same shape `consumeMagicLink` creates on first login; it
	// just fills in for real once they actually verify a magic link).
	const normalizedEmail = email.trim().toLowerCase();

	const existingUser = await db.query.users.findFirst({ where: eq(users.email, normalizedEmail) });
	if (!existingUser) {
		await db.insert(users).values({
			email: normalizedEmail,
			displayName: normalizedEmail.split('@')[0],
			createdAt: Date.now()
		});
	}

	await db
		.insert(albumShares)
		.values({ albumId, email: normalizedEmail, role, invitedAt: Date.now() })
		.onConflictDoUpdate({ target: [albumShares.albumId, albumShares.email], set: { role } });
}

export async function removeShare(albumId: number, email: string): Promise<void> {
	await db
		.delete(albumShares)
		.where(and(eq(albumShares.albumId, albumId), eq(albumShares.email, email)));
}

// Regenerates the shareable link, invalidating any previously issued one (there's only ever
// one active link per album, at a fixed role chosen when it's (re)created).
export async function setInviteLink(albumId: number, role: AlbumRole): Promise<string> {
	const inviteToken = randomToken(16);
	await db.update(albums).set({ inviteToken, inviteRole: role }).where(eq(albums.id, albumId));
	return inviteToken;
}

export async function revokeInviteLink(albumId: number): Promise<void> {
	await db
		.update(albums)
		.set({ inviteToken: null, inviteRole: null })
		.where(eq(albums.id, albumId));
}

export async function getAlbumByInviteToken(token: string): Promise<Album | null> {
	const album = await db.query.albums.findFirst({ where: eq(albums.inviteToken, token) });
	return album ?? null;
}

// Joining via a link is always additive - it never downgrades an existing share (e.g. a
// contributor clicking a viewer-role link stays a contributor). The owner already has full
// access and isn't affected either way.
export async function acceptInvite(token: string, email: string): Promise<Album | null> {
	const album = await getAlbumByInviteToken(token);
	if (!album || !album.inviteRole) return null;
	if (album.ownerEmail === email) return album;

	const existing = await db.query.albumShares.findFirst({
		where: and(eq(albumShares.albumId, album.id), eq(albumShares.email, email))
	});
	if (!existing || (existing.role === AlbumRole.Viewer && album.inviteRole !== AlbumRole.Viewer)) {
		await addOrUpdateShare(album.id, email, album.inviteRole);
	}
	return album;
}

export async function updateDecisionSettings(
	albumId: number,
	decisionMode: DecisionMode,
	resolveMode: ResolveMode | null
): Promise<void> {
	await db
		.update(albums)
		.set({
			decisionMode,
			resolveMode: decisionMode === DecisionMode.Together ? resolveMode : null
		})
		.where(eq(albums.id, albumId));
}

// Removes every photo's disk files, then the album row itself - `photos`/`album_shares`/
// `decisions`/`download_batches` all cascade via FK on delete, but the files under `storage/`
// don't, so those have to go first while we still have the rows to read paths from.
export async function deleteAlbum(albumId: number): Promise<void> {
	await deleteFilesOf(await db.query.photos.findMany({ where: eq(photos.albumId, albumId) }));
	await db.delete(albums).where(eq(albums.id, albumId));
}
