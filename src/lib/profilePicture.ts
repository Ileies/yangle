import { PICTURE_PX } from './constants';
import type { Point, Size } from './zoom';

// Opens a file the user picked. Rejects if this browser cannot show it as an image.
export function openImage(file: File): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		const fail = () => {
			URL.revokeObjectURL(image.src);
			reject(new Error('Not an image this browser can open'));
		};
		// An SVG without a size of its own has no pixels to cut from.
		image.onload = () =>
			image.naturalWidth > 0 && image.naturalHeight > 0 ? resolve(image) : fail();
		image.onerror = fail;
		image.src = URL.createObjectURL(file);
	});
}

// Cuts the area out of the image. What is sent is a new image, without the details the camera saved
// in the file, such as the place. Twice the final size, because the server scales down better.
export function cutOut(image: HTMLImageElement, area: Point & Size): Promise<Blob> {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = PICTURE_PX * 2;
	const context = canvas.getContext('2d')!;
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.imageSmoothingQuality = 'high';
	context.drawImage(
		image,
		area.x,
		area.y,
		area.width,
		area.height,
		0,
		0,
		canvas.width,
		canvas.height
	);
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('The image could not be cut out'))),
			'image/jpeg',
			0.92
		)
	);
}
