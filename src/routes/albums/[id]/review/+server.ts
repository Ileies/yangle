import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { RequestHandler } from './$types';

// Reviewing decisions is part of the album page now. This keeps old links working.
export const GET: RequestHandler = ({ params }) =>
	redirect(308, resolve('/albums/[id]', { id: params.id }));
