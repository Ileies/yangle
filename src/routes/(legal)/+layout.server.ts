import { LEGAL_EMAIL, LEGAL_NAME } from '$app/env/private';
import type { LayoutServerLoad } from './$types';

// Deliberately without a sign-in check: both pages have to be readable by signed-out visitors.
export const load: LayoutServerLoad = () => {
	if (!LEGAL_NAME || !LEGAL_EMAIL) {
		throw new Error('Set LEGAL_NAME and LEGAL_EMAIL, see .env.example.');
	}
	return { contact: { name: LEGAL_NAME, email: LEGAL_EMAIL } };
};
