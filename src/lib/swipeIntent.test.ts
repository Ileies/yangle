import { describe, expect, test } from 'bun:test';
import { decisionOnRelease, lockAxis } from './swipeIntent';
import { DecisionStatus } from './types';

describe('lockAxis', () => {
	test('waits for a clear movement', () => expect(lockAxis(4, 3, true)).toBeNull());
	test('sideways', () => expect(lockAxis(-30, 8, true)).toBe('horizontal'));
	test('up', () => expect(lockAxis(3, -30, true)).toBe('up'));
	test('down means nothing', () => expect(lockAxis(3, 30, true)).toBeNull());
	test('up can be switched off', () => expect(lockAxis(3, -30, false)).toBeNull());
});

describe('decisionOnRelease', () => {
	const still: [number, number] = [0, 0];

	test('far enough decides without any speed', () => {
		const release = { velocity: still, direction: still };
		expect(decisionOnRelease({ ...release, axis: 'horizontal', movement: [150, 0] })).toBe(
			DecisionStatus.Keep
		);
		expect(decisionOnRelease({ ...release, axis: 'horizontal', movement: [-150, 0] })).toBe(
			DecisionStatus.Delete
		);
		expect(decisionOnRelease({ ...release, axis: 'up', movement: [0, -150] })).toBe(
			DecisionStatus.Favorite
		);
	});

	test('a short, fast flick decides', () => {
		expect(
			decisionOnRelease({
				axis: 'horizontal',
				movement: [-50, 0],
				velocity: [1, 0],
				direction: [-1, 0]
			})
		).toBe(DecisionStatus.Delete);
	});

	test('a slow, short drag springs back', () => {
		expect(
			decisionOnRelease({
				axis: 'horizontal',
				movement: [60, 0],
				velocity: [0.1, 0],
				direction: [1, 0]
			})
		).toBeNull();
	});

	test('throwing the card back cancels, however far it was', () => {
		expect(
			decisionOnRelease({
				axis: 'horizontal',
				movement: [180, 0],
				velocity: [1.2, 0],
				direction: [-1, 0]
			})
		).toBeNull();
	});

	test('no direction, no decision', () => {
		expect(
			decisionOnRelease({ axis: null, movement: [0, 300], velocity: [0, 2], direction: [0, 1] })
		).toBeNull();
	});
});
