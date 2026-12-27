import { z } from 'zod';

const claimsSchema = z.object({
	email: z.string().trim().toLowerCase().pipe(z.email()),
	name: z.string().trim().optional(),
	preferred_username: z.string().trim().optional()
});

export type NewAccount = { email: string; displayName: string };

// The Yangle account for somebody who signs in with RizinOS for the first time, to be created if
// the address has none yet. Null without a usable email address. Whether the user owns it is not
// checked here: RizinOS only signs in users who have confirmed theirs.
export function newAccountFromClaims(claims: unknown): NewAccount | null {
	const { data } = claimsSchema.safeParse(claims);
	if (!data) return null;
	return {
		email: data.email,
		displayName: data.name || data.preferred_username || data.email.split('@')[0]
	};
}
