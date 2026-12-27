// Zoom and pan maths shared by the swipe deck and the photo viewer. Coordinates are pixels
// relative to the centre of the viewport, matching a CSS `transform-origin: center`.
export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Transform = Point & { scale: number };

export const NO_ZOOM: Transform = { x: 0, y: 0, scale: 1 };

// Changes the scale while the content under `point` stays under `point`.
export function zoomAround(from: Transform, point: Point, scale: number): Transform {
	const ratio = scale / from.scale;
	return {
		scale,
		x: point.x - (point.x - from.x) * ratio,
		y: point.y - (point.y - from.y) * ratio
	};
}

// Keeps the content from being dragged past its own edges. An axis on which the content is
// smaller than the viewport stays centred.
export function clampPan(transform: Transform, content: Size, viewport: Size): Transform {
	const maxX = Math.max(0, (content.width * transform.scale - viewport.width) / 2);
	const maxY = Math.max(0, (content.height * transform.scale - viewport.height) / 2);
	return {
		scale: transform.scale,
		x: Math.min(maxX, Math.max(-maxX, transform.x)),
		y: Math.min(maxY, Math.max(-maxY, transform.y))
	};
}

// The largest size with the photo's proportions that fits into the box.
export function containSize(photo: Size, box: Size): Size {
	if (photo.width <= 0 || photo.height <= 0) return { ...box };
	const factor = Math.min(box.width / photo.width, box.height / photo.height);
	return { width: photo.width * factor, height: photo.height * factor };
}
