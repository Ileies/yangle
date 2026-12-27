// The paper colours. Every album has one, like the wallets a photo lab hands out, and it is the same
// for everyone in the album. All of them are light enough for dark text, in both colour schemes.
export const TONES = {
	sky: '#7cc7f8',
	sun: '#ffcb45',
	rose: '#ffa6c1',
	leaf: '#95d8a3',
	coral: '#ff8261'
} as const;

export type Tone = (typeof TONES)[keyof typeof TONES];

const ALBUM_TONES: Tone[] = [TONES.sun, TONES.rose, TONES.sky, TONES.coral, TONES.leaf];

// Neighbouring albums are created one after the other, so counting up keeps them apart.
export function albumTone(albumId: number): Tone {
	return ALBUM_TONES[albumId % ALBUM_TONES.length];
}

// What the wallet of an album lies on, so that it stands out.
export function toneBehind(tone: Tone): Tone {
	return tone === TONES.sky ? TONES.sun : TONES.sky;
}

// How far a print lies askew, in degrees. Looks random, but stays the same for the same photo.
export function tilt(seed: number, max = 4): number {
	const noise = Math.sin(seed * 12.9898) * 43758.5453;
	return (noise - Math.floor(noise)) * 2 * max - max;
}
