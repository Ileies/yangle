import { ORIGIN } from '$app/env/private';

// Public origin of the app, for addresses that leave it: links in emails and the callback URL
// registered with RizinOS.
export const appOrigin =
	ORIGIN || (process.env.NODE_ENV === 'development' ? 'http://localhost:5173' : '');
if (!appOrigin) throw new Error('ORIGIN is not set');
