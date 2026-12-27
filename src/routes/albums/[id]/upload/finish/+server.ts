import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { canContribute, getAlbumRole } from '#lib/server/albums.js';
import { parseJsonBody } from '#lib/server/jsonBody.js';
import { groupSimilarShots } from '#lib/server/photos.js';
import type { RequestHandler } from './$types';

const finishSchema = z.object({ photoIds: z.array(z.number().int().positive()) });

// Called once after the last file of an upload. Only now are all photos there to be compared with
// each other, which is what finds the near-identical shots.
export const POST: RequestHandler = async ({ params, request, locals }) => {
	if (!locals.user) error(401, 'Not logged in');

	const albumId = Number(params.id);
	const role = await getAlbumRole(albumId, locals.user.email);
	if (!canContribute(role)) error(403, 'No upload access to this album');

	const { photoIds } = await parseJsonBody(request, finishSchema, 'Invalid photo IDs');
	const similarGroups = await groupSimilarShots(albumId, locals.user.email, photoIds);

	return Response.json({ similarGroups });
};
