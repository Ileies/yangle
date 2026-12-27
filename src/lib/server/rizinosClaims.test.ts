import { describe, expect, test } from 'bun:test';
import { newAccountFromClaims } from './rizinosClaims';

const claims = {
	sub: '1',
	email: 'Ada@Example.com',
	name: 'Ada Lovelace',
	preferred_username: 'ada'
};

describe('newAccountFromClaims', () => {
	test('uses the address in lower case and the name', () => {
		expect(newAccountFromClaims(claims)).toEqual({
			email: 'ada@example.com',
			displayName: 'Ada Lovelace'
		});
	});

	test('falls back to the username, then to the address', () => {
		expect(newAccountFromClaims({ ...claims, name: ' ' })?.displayName).toBe('ada');
		expect(
			newAccountFromClaims({ ...claims, name: undefined, preferred_username: undefined })
				?.displayName
		).toBe('ada');
	});

	test('refuses a missing or malformed address', () => {
		expect(newAccountFromClaims({ ...claims, email: undefined })).toBeNull();
		expect(newAccountFromClaims({ ...claims, email: 'ada' })).toBeNull();
	});
});
