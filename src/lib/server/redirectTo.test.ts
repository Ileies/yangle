import { describe, expect, test } from 'bun:test';
import { safeRedirectTo } from './redirectTo';

describe('safeRedirectTo', () => {
	test('keeps paths on this site', () => {
		expect(safeRedirectTo('/')).toBe('/');
		expect(safeRedirectTo('/invite/abc_-123')).toBe('/invite/abc_-123');
		expect(safeRedirectTo('/albums/3/swipe?a=1&b=2#top')).toBe('/albums/3/swipe?a=1&b=2#top');
	});

	test('rejects missing values and anything that is not a path', () => {
		for (const value of [null, '', 'albums', 'https://evil.com', 'javascript:alert(1)']) {
			expect(safeRedirectTo(value)).toBeNull();
		}
	});

	test('rejects every spelling that a browser takes to another site', () => {
		for (const value of [
			'//evil.com',
			'/\\evil.com',
			'/\t/evil.com',
			'/\n/evil.com',
			'/..//evil.com',
			'/.//evil.com'
		]) {
			expect(safeRedirectTo(value)).toBeNull();
		}
	});
});
