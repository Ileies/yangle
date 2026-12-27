// "Login with RizinOS": RizinOS is an OpenID Connect provider and Yangle one of its apps.
// `openid-client` does the protocol, this file decides which Yangle account a RizinOS user gets:
//
//  - Known (issuer, subject): the account it is connected to.
//  - Unknown, with a proven email address: the account with that address, created if there is
//    none. It is connected from then on. This trusts RizinOS to vouch for addresses, which is fine
//    because both apps have the same owner. Don't copy it for another provider.
//  - Anybody else has to sign in by email and connect RizinOS from the profile. That includes an
//    address whose account is connected to another RizinOS user: the address may have changed
//    hands, (issuer, subject) can't.
import * as oidc from 'openid-client';
import { and, eq, gt, lte } from 'drizzle-orm';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';
import { RIZINOS_CLIENT_ID, RIZINOS_CLIENT_SECRET, RIZINOS_ISSUER } from '$app/env/private';
import { RIZINOS_LOGIN_COOKIE, RIZINOS_LOGIN_TTL_MS } from '#lib/constants.js';
import { appOrigin } from '#lib/server/appOrigin.js';
import { newAccountFromClaims, type NewAccount } from '#lib/server/rizinosClaims.js';
import { randomToken } from '#lib/utils.js';
import { db } from './db';
import { rizinosAccounts, rizinosLogins, users } from './db/schema';

const CALLBACK_PATH = '/login/rizinos/callback';

/** Without credentials the app works as before and doesn't mention RizinOS. */
export const rizinosEnabled = Boolean(RIZINOS_CLIENT_ID && RIZINOS_CLIENT_SECRET);

const ERROR_MESSAGES = {
	unavailable: 'RizinOS cannot be reached right now. Try again later or sign in by email.',
	expired: 'That RizinOS login has expired. Try again.',
	denied: 'You did not allow the login with RizinOS.',
	failed: 'The login with RizinOS did not work. Try again or sign in by email.',
	unverified:
		'RizinOS has not verified your email address. Sign in by email, then connect RizinOS in your profile.',
	signedOut: 'You were signed out in the meantime. Sign in, then connect RizinOS again.',
	taken: 'That RizinOS account is already connected to another Yangle account.',
	connected:
		'Your Yangle account is already connected to another RizinOS account. Sign in by email, then disconnect that one in your profile.'
} as const;

export type RizinosError = keyof typeof ERROR_MESSAGES;

/** The text for an error code from the address bar, null for an unknown one. */
export function rizinosErrorMessage(code: string | null): string | null {
	return code && Object.hasOwn(ERROR_MESSAGES, code) ? ERROR_MESSAGES[code as RizinosError] : null;
}

let discovered: Promise<oidc.Configuration> | undefined;

/** The provider's endpoints, read from the issuer on the first login. */
function provider(): Promise<oidc.Configuration> {
	discovered ??= oidc
		.discovery(
			new URL(RIZINOS_ISSUER),
			RIZINOS_CLIENT_ID,
			{ id_token_signed_response_alg: 'RS256' },
			oidc.ClientSecretBasic(RIZINOS_CLIENT_SECRET),
			{ timeout: 10 }
		)
		.then((config) => {
			// Also verify the signature of ID tokens, with the keys the provider publishes.
			oidc.enableNonRepudiationChecks(config);
			return config;
		});
	// A failed discovery must not stick: the next login tries again.
	discovered.catch(() => (discovered = undefined));
	return discovered;
}

// Remembers what the answer has to match and returns where to send the browser. `connectEmail` is
// the signed-in user who wants to connect RizinOS to their account; without it, it's a sign-in.
export async function startRizinosLogin(
	cookies: Cookies,
	{
		redirectTo = null,
		connectEmail = null
	}: { redirectTo?: string | null; connectEmail?: string | null }
): Promise<URL | null> {
	let config: oidc.Configuration;
	try {
		config = await provider();
	} catch (error) {
		logFailure('discovery', error);
		return null;
	}

	const login = {
		id: randomToken(),
		state: oidc.randomState(),
		nonce: oidc.randomNonce(),
		codeVerifier: oidc.randomPKCECodeVerifier(),
		redirectTo,
		connectEmail,
		expiresAt: Date.now() + RIZINOS_LOGIN_TTL_MS
	};
	await db.delete(rizinosLogins).where(lte(rizinosLogins.expiresAt, Date.now()));
	await db.insert(rizinosLogins).values(login);
	cookies.set(RIZINOS_LOGIN_COOKIE, login.id, {
		path: CALLBACK_PATH,
		httpOnly: true,
		secure: !dev,
		// Not `strict`: the browser comes back from another site.
		sameSite: 'lax',
		maxAge: RIZINOS_LOGIN_TTL_MS / 1000
	});

	return oidc.buildAuthorizationUrl(config, {
		redirect_uri: appOrigin + CALLBACK_PATH,
		scope: 'openid profile email',
		state: login.state,
		nonce: login.nonce,
		code_challenge: await oidc.calculatePKCECodeChallenge(login.codeVerifier),
		code_challenge_method: 'S256',
		// Connecting is permanent, so show which RizinOS account it is about.
		...(connectEmail ? { prompt: 'select_account' } : {})
	});
}

export type RizinosResult =
	| { type: 'signedIn'; email: string; redirectTo: string | null }
	| { type: 'connected' }
	| { type: 'error'; error: RizinosError; redirectTo: string | null };

// Checks the provider's answer, whose parameters are in `search`. Every login can be finished only
// once, and only in the browser that started it.
export async function finishRizinosLogin(
	cookies: Cookies,
	search: string,
	currentEmail: string | null
): Promise<RizinosResult> {
	const id = cookies.get(RIZINOS_LOGIN_COOKIE);
	cookies.delete(RIZINOS_LOGIN_COOKIE, { path: CALLBACK_PATH });
	const login = id
		? await db
				.delete(rizinosLogins)
				.where(and(eq(rizinosLogins.id, id), gt(rizinosLogins.expiresAt, Date.now())))
				.returning()
				.get()
		: undefined;
	if (!login) return { type: 'error', error: 'expired', redirectTo: null };

	const failed = (error: RizinosError): RizinosResult => ({
		type: 'error',
		error,
		redirectTo: login.redirectTo
	});
	if (login.connectEmail && login.connectEmail !== currentEmail) return failed('signedOut');

	try {
		const config = await provider();
		// Checks state and issuer of the answer, exchanges the code, and checks the ID token:
		// signature, issuer, audience, expiry and nonce.
		const tokens = await oidc.authorizationCodeGrant(
			config,
			new URL(search, appOrigin + CALLBACK_PATH),
			{
				expectedState: login.state,
				expectedNonce: login.nonce,
				pkceCodeVerifier: login.codeVerifier,
				idTokenExpected: true
			}
		);
		const { iss, sub } = tokens.claims()!;

		if (login.connectEmail) {
			const error = connect(iss, sub, login.connectEmail);
			return error ? failed(error) : { type: 'connected' };
		}

		const known = findAccount(iss, sub);
		if (known) return { type: 'signedIn', email: known.email, redirectTo: login.redirectTo };

		const account = newAccountFromClaims(
			await oidc.fetchUserInfo(config, tokens.access_token, sub)
		);
		if (!account) return failed('unverified');
		const error = openAccount(iss, sub, account);
		if (error) return failed(error);
		return { type: 'signedIn', email: account.email, redirectTo: login.redirectTo };
	} catch (error) {
		if (error instanceof oidc.AuthorizationResponseError && error.error === 'access_denied') {
			return failed('denied');
		}
		logFailure('login', error);
		return failed('failed');
	}
}

function findAccount(issuer: string, subject: string) {
	return db
		.select({ email: rizinosAccounts.email })
		.from(rizinosAccounts)
		.where(and(eq(rizinosAccounts.issuer, issuer), eq(rizinosAccounts.subject, subject)))
		.get();
}

// Connects the account with this address, which is created if there is none. An existing account
// keeps its display name.
function openAccount(issuer: string, subject: string, account: NewAccount): RizinosError | null {
	db.insert(users)
		.values({ ...account, createdAt: Date.now() })
		.onConflictDoNothing()
		.run();
	return connect(issuer, subject, account.email);
}

function connect(issuer: string, subject: string, email: string): RizinosError | null {
	const added = db
		.insert(rizinosAccounts)
		.values({ issuer, subject, email, connectedAt: Date.now() })
		.onConflictDoNothing()
		.returning()
		.get();
	if (added) return null;
	const existing = findAccount(issuer, subject);
	if (!existing) return 'connected';
	return existing.email === email ? null : 'taken';
}

/** When the user connected RizinOS, or null. */
export async function getRizinosConnection(email: string): Promise<{ connectedAt: number } | null> {
	const row = await db.query.rizinosAccounts.findFirst({
		columns: { connectedAt: true },
		where: eq(rizinosAccounts.email, email)
	});
	return row ?? null;
}

// Nobody can lock themselves out with this: signing in by email always works.
export async function disconnectRizinos(email: string): Promise<void> {
	await db.delete(rizinosAccounts).where(eq(rizinosAccounts.email, email));
}

// Only the message and the error code: the error itself can hold codes and tokens.
function logFailure(step: string, error: unknown): void {
	const code = error instanceof oidc.ResponseBodyError ? ` (${error.error})` : '';
	console.error(
		`[rizinos] ${step} failed: ${error instanceof Error ? error.message : error}${code}`
	);
}
