const BASE = 'http://localhost';

// Reduces a `redirectTo` value to a path on this site, or null. Parsed the way a browser does it,
// because looking at the first characters misses spellings such as `/\evil.com`, which browsers
// read as `//evil.com`. SvelteKit's `redirect` refuses those too, but with an error page.
export function safeRedirectTo(value: string | null): string | null {
	if (!value?.startsWith('/')) return null;
	const url = URL.parse(value, BASE);
	if (url?.origin !== BASE) return null;
	// `/..//evil.com` is a path on this site, but normalizes to one that no longer is.
	if (url.pathname.startsWith('//')) return null;
	return url.pathname + url.search + url.hash;
}
