import { error } from '@sveltejs/kit';
import { openPicture } from '#lib/server/pictures.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) error(401, 'Not signed in');

	const picture = await openPicture(params.id, locals.user.email);
	if (picture.status === 403) error(403, 'No access to this picture');
	const file = picture.status === 200 ? Bun.file(picture.path) : null;
	if (!file || !(await file.exists())) error(404, 'Picture not found');

	return new Response(file, {
		headers: {
			'Content-Type': 'image/webp',
			// The id belongs to this one picture for good, see pictures.ts.
			'Cache-Control': 'private, max-age=31536000, immutable'
		}
	});
};
