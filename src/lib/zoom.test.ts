import { describe, expect, test } from 'bun:test';
import { clampPan, containSize, coverSize, NO_ZOOM, visibleArea, zoomAround } from './zoom';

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

describe('coverSize', () => {
	test('fills the box in both directions', () => {
		const box = { width: 300, height: 300 };
		expect(coverSize({ width: 4000, height: 3000 }, box)).toEqual({ width: 400, height: 300 });
		expect(coverSize({ width: 3000, height: 4000 }, box)).toEqual({ width: 300, height: 400 });
	});
});

describe('visibleArea', () => {
	const photo = { width: 4000, height: 3000 };
	const viewport = { width: 300, height: 300 };
	const content = coverSize(photo, viewport);

	test('is the middle of the photo at first', () => {
		expect(visibleArea(NO_ZOOM, photo, content, viewport)).toEqual({
			x: 500,
			y: 0,
			width: 3000,
			height: 3000
		});
	});

	test('reaches exactly to the edges of the photo', () => {
		const corner = clampPan({ x: 9999, y: -9999, scale: 2 }, content, viewport);
		const area = visibleArea(corner, photo, content, viewport);
		expect(area.x).toBeCloseTo(0);
		expect(area.y + area.height).toBeCloseTo(3000);
		expect(area.width).toBeCloseTo(1500);
	});
});
