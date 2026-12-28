import { describe, expect, test } from 'bun:test';
import { photoUrl, pictureUrl } from './photoUrls';

describe('photoUrl', () => {
	test('versions a rendition URL with its content hash', () => {
		expect(photoUrl({ id: 42, contentHash: 'abc123' }, 'thumbnail')).toBe(
			'/photos/42/thumbnail?v=abc123'
		);
	});
});

describe('pictureUrl', () => {
	test('uses the id of the picture', () => {
		expect(pictureUrl('Ab_c-1')).toBe('/pictures/Ab_c-1');
	});
});
