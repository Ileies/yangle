export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

// The proportions of a photo in a .sheet. Panoramas and very tall photos are cropped a little there,
// because they would take a whole row or become too narrow to press.
export function sheetRatio({ width, height }: { width: number; height: number }): number {
	return clamp(width / Math.max(height, 1), 0.6, 2.2);
}

// "1 photo", "12 photos"
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
	return `${count.toLocaleString('en')} ${count === 1 ? singular : pluralForm}`;
}

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	const units = ['KB', 'MB', 'GB'];
	let value = bytes;
	let unit = -1;
	do {
		value /= 1024;
		unit++;
	} while (value >= 1024 && unit < units.length - 1);
	return `${value.toFixed(1)} ${units[unit]}`;
}

// SHA-256 as lowercase hex. Runs identically in the browser and on the server (Web Crypto),
// which is what lets the upload flow hash a file client-side and compare it against the
// server's content hash without needing a second implementation.
export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', data as BufferSource);
	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, '0'))
		.join('');
}

// Cryptographically random URL-safe token, used for magic-link and session tokens.
export function randomToken(bytes = 32): string {
	const arr = new Uint8Array(bytes);
	crypto.getRandomValues(arr);
	return btoa(String.fromCharCode(...arr))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
}

// Hamming distance between two same-length hex-encoded perceptual hashes.
// Used to cluster visually similar photos (e.g. burst shots) before they enter the swipe deck.
export function hammingDistance(hexA: string, hexB: string): number {
	if (hexA.length !== hexB.length) return Number.POSITIVE_INFINITY;
	let distance = 0;
	for (let i = 0; i < hexA.length; i++) {
		let xor = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
		while (xor) {
			distance += xor & 1;
			xor >>= 1;
		}
	}
	return distance;
}
