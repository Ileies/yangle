import { SvelteMap } from 'svelte/reactivity';
import { saveDecisions } from './api';
import { countDecisions, DECISION_WORDS } from './decisionMeta';
import { toasts } from './toasts.svelte';
import { DecisionStatus, type AlbumPhoto } from './types';
import { plural } from './utils';

// The user's decisions on the photos of one album page, shared by the grid and the viewer.
export class AlbumDecisions {
	#albumId: number;
	#statuses = new SvelteMap<number, DecisionStatus>();

	constructor(albumId: number) {
		this.#albumId = albumId;
	}

	load(decisions: [number, DecisionStatus][]): void {
		this.#statuses.clear();
		for (const [photoId, status] of decisions) this.#statuses.set(photoId, status);
	}

	of(photoId: number): DecisionStatus {
		return this.#statuses.get(photoId) ?? DecisionStatus.Undecided;
	}

	countsFor(photos: AlbumPhoto[]) {
		return countDecisions(photos.map((photo) => this.of(photo.id)));
	}

	// Shows the change at once and takes it back if it could not be saved. Changing several
	// photos can be undone from the message that confirms it.
	async set(photoIds: number[], status: DecisionStatus): Promise<void> {
		const before = photoIds.map((photoId) => ({ photoId, status: this.of(photoId) }));
		const after = photoIds.map((photoId) => ({ photoId, status }));
		if (!(await this.#apply(after, before)) || photoIds.length < 2) return;

		toasts.show(`${plural(photoIds.length, 'photo')} ${DECISION_WORDS[status].done}.`, {
			action: { label: 'Undo', run: () => void this.#apply(before, after) }
		});
	}

	async #apply(
		changes: { photoId: number; status: DecisionStatus }[],
		before: { photoId: number; status: DecisionStatus }[]
	): Promise<boolean> {
		for (const { photoId, status } of changes) this.#statuses.set(photoId, status);
		try {
			await saveDecisions(this.#albumId, changes);
			return true;
		} catch {
			for (const { photoId, status } of before) this.#statuses.set(photoId, status);
			toasts.error('Not saved. Check your connection and try again.');
			return false;
		}
	}
}
