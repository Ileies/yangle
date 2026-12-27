import { z } from 'zod';

const claimsSchema = z.object({
	email: z.string().trim().toLowerCase().pipe(z.email()),
	// Only an address that the user has proven to own may open an account here, new or existing:
	// whoever holds the account also gets its photos and the albums shared with that address.
	email_verified: z.literal(true),
	name: z.string().trim().optional(),
	preferred_username: z.string().trim().optional()
});

export type NewAccount = { email: string; displayName: string };

// The Yangle account for somebody who signs in with RizinOS for the first time, to be created if
// the address has none yet. Null if RizinOS doesn't vouch for an email address.
export function newAccountFromClaims(claims: unknown): NewAccount | null {
	const { data } = claimsSchema.safeParse(claims);
	if (!data) return null;
	return {
		email: data.email,
		displayName: data.name || data.preferred_username || data.email.split('@')[0]
	};
}
