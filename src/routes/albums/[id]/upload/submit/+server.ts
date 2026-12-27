import { error } from '@sveltejs/kit';
import { canContribute, getAlbumRole } from '#lib/server/albums.js';
import { flattenImageName, uniqueImageName } from '#lib/imageNames.js';
import { insertPhoto, listPhotoNames } from '#lib/server/photos.js';
import { storeUpload } from '#lib/server/storage.js';
import type { RequestHandler } from './$types';

// Bytes only reach here for files the client's /upload/check call determined are genuinely
// new to the album - already-present content hashes are resolved as name conflicts instead
// (see /upload/resolve), never re-uploaded.
export const POST: RequestHandler = async ({ params, request, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	const albumId = Number(params.id);
	const role = await getAlbumRole(albumId, locals.user.email);
	if (!canContribute(role)) error(403, 'No upload access to this album');

	let form: FormData;
	try {
		form = await request.formData();
	} catch {
		error(400, 'Invalid upload form');
	}
	const entries = form.getAll('files');
	if (entries.length === 0 || !entries.every((entry): entry is File => entry instanceof File)) {
		error(400, 'Expected one or more image files');
	}
	const files = entries;

	const added = [];
	const failed: { name: string; error: string }[] = [];
	const usedNames = new Set(await listPhotoNames(albumId));

	// storeUpload (image encoding, EXIF/hash parsing) is CPU/IO-bound and independent per file,
	// so it's safe to fan out within a bounded chunk. Inserts remain sequential to preserve
	// upload order.
	const CHUNK_SIZE = 4;
	for (let i = 0; i < files.length; i += CHUNK_SIZE) {
		const chunk = files.slice(i, i + CHUNK_SIZE);
		type StoreResult =
			| { ok: true; file: File; stored: Awaited<ReturnType<typeof storeUpload>> }
			| { ok: false; file: File; error: string };

		const stores = await Promise.all(
			chunk.map(async (file): Promise<StoreResult> => {
				try {
					const buffer = Buffer.from(await file.arrayBuffer());
					const flattenedName = flattenImageName(file.name);
					const extensionHint = flattenedName.includes('.') ? flattenedName.split('.').pop()! : '';
					const stored = await storeUpload(buffer, extensionHint);
					return { ok: true, file, stored };
				} catch (err) {
					// The decoder's own words mean nothing to the person who chose the photo.
					console.error('[upload] could not read a file:', err);
					return { ok: false, file, error: 'The file is damaged or not a supported photo.' };
				}
			})
		);

		for (const result of stores) {
			if (!result.ok) {
				failed.push({ name: result.file.name, error: result.error });
				continue;
			}
			try {
				const displayName = uniqueImageName(result.file.name, usedNames);
				const photo = await insertPhoto(albumId, locals.user.email, displayName, result.stored);
				usedNames.add(displayName);
				added.push({ id: photo.id, displayName: photo.displayName });
			} catch (err) {
				console.error('[upload] could not save a photo:', err);
				failed.push({ name: result.file.name, error: 'The photo could not be saved.' });
			}
		}
	}

	return Response.json({ added, failed });
};
