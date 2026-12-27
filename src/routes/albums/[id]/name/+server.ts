import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { renameAlbum, requireAlbumAccess } from '#lib/server/albums.js';
import { parseJsonBody } from '#lib/server/jsonBody.js';
import { AlbumRole } from '#lib/types.js';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	const albumId = Number(params.id);
	const { role } = await requireAlbumAccess(albumId, locals.user.email);
	if (role !== AlbumRole.Owner) error(403, 'Only the album owner can rename it');

	const { name } = await parseJsonBody(
		request,
		z.object({ name: z.string().trim().min(1) }),
		'Give the album a name.'
	);
	await renameAlbum(albumId, name);
	return Response.json({ ok: true });
};
