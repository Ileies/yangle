import type { User } from '#lib/types.js';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			user: User | null;
		}
		// interface PageData {}
		interface PageState {
			// The photo open in the viewer. A history entry of its own, so that the back button or
			// gesture of a phone closes the photo and not the album.
			photoId?: number;
		}
		// interface Platform {}
	}
}

export {};
