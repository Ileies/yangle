import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Used to be a page for choosing an album to swipe. /albums offers that itself now, and this keeps
// old bookmarks working.
export const GET: RequestHandler = () => redirect(308, '/albums');
