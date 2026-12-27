import { describe, expect, test } from 'bun:test';
import { clampPan, containSize, NO_ZOOM, zoomAround } from './zoom';

describe('zoomAround', () => {
	test('keeps the content under the finger in place', () => {
		const point = { x: 80, y: -40 };
		const zoomed = zoomAround(NO_ZOOM, point, 2.5);
		// The content point that was under the finger, projected through the new transform.
		expect(zoomed.x + point.x * zoomed.scale).toBeCloseTo(point.x);
		expect(zoomed.y + point.y * zoomed.scale).toBeCloseTo(point.y);
	});

	test('zooming in and back out around the same point returns to the start', () => {
		const point = { x: 30, y: 12 };
		const back = zoomAround(zoomAround(NO_ZOOM, point, 3), point, 1);
		expect(back.x).toBeCloseTo(0);
		expect(back.y).toBeCloseTo(0);
	});
});

describe('clampPan', () => {
	const viewport = { width: 400, height: 800 };

	test('stops at the edges of the content', () => {
		const content = { width: 400, height: 600 };
		expect(clampPan({ x: 999, y: -999, scale: 2 }, content, viewport)).toEqual({
			x: 200,
			y: -200,
			scale: 2
		});
	});

	test('centres an axis that still fits', () => {
		const content = { width: 400, height: 200 };
		expect(clampPan({ x: 0, y: 150, scale: 2 }, content, viewport).y).toBeCloseTo(0);
	});
});

describe('containSize', () => {
	test('fits by the tighter side', () => {
		expect(containSize({ width: 4000, height: 3000 }, { width: 400, height: 800 })).toEqual({
			width: 400,
			height: 300
		});
		expect(containSize({ width: 3000, height: 4000 }, { width: 900, height: 400 })).toEqual({
			width: 300,
			height: 400
		});
	});
});
