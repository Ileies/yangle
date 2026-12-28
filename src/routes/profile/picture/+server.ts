import { error } from '@sveltejs/kit';
import { removePicture, savePicture } from '#lib/server/pictures.js';
import type { RequestHandler } from './$types';

// The body is the image itself, already cut to a square by the browser.
export const PUT: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');

	const upload = Buffer.from(await request.arrayBuffer());
	const saved = await savePicture(locals.user.email, upload);
	if (!saved) error(400, 'This is not a square image.');
	return Response.json({ ok: true });
};

export const DELETE: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, 'Not signed in');

	await removePicture(locals.user.email);
	return Response.json({ ok: true });
};
