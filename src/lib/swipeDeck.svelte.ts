import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { saveDecisions } from './api';
import { DecisionWriter, type SaveState } from './decisionWriter';
import { countDecisions } from './decisionMeta';
import { DecisionStatus, type DeckPhoto } from './types';

// Session-scoped deck state - exists only while /albums/[id]/swipe is mounted.
const HISTORY_LIMIT = 20;

type HistoryEntry = { photo: DeckPhoto; status: DecisionStatus };

export class SwipeDeck {
	queue = $state.raw<DeckPhoto[]>([]);
	history = $state.raw<HistoryEntry[]>([]);
	// Everything decided since the deck was opened, in that order.
	session = new SvelteMap<number, HistoryEntry>();
	saveState = $state<SaveState>('saved');
	unsaved = $state(0);
	counts = $derived(countDecisions([...this.session.values()].map((entry) => entry.status)));

	#known: SvelteSet<number>;
	#writer: DecisionWriter;
	#undone: { id: number; status: DecisionStatus } | null = null;

	constructor(albumId: number, initialQueue: DeckPhoto[]) {
		this.queue = initialQueue;
		this.#known = new SvelteSet(initialQueue.map((photo) => photo.id));
		this.#writer = new DecisionWriter({
			send: (batch) => saveDecisions(albumId, batch),
			onStateChange: (state, unsaved) => {
				this.saveState = state;
				this.unsaved = unsaved;
			}
		});
	}

	get current(): DeckPhoto | undefined {
		return this.queue[0];
	}

	get upcoming(): DeckPhoto[] {
		return this.queue.slice(1);
	}

	get canUndo(): boolean {
		return this.history.length > 0;
	}

	get hasUnsavedWork(): boolean {
		return this.#writer.busy;
	}

	// Photos that come out of comparing similar shots, next in line.
	addResolvedPhotos(photos: DeckPhoto[]): void {
		const added = photos.filter((photo) => !this.#known.has(photo.id));
		if (added.length === 0) return;
		for (const photo of added) this.#known.add(photo.id);
		this.queue = [...this.queue, ...added];
	}

	// A photo discarded while comparing similar shots. It never was in the queue.
	discardSimilar(photo: DeckPhoto): void {
		this.#known.add(photo.id);
		this.session.set(photo.id, { photo, status: DecisionStatus.Delete });
		this.#writer.write(photo.id, DecisionStatus.Delete);
	}

	// The single entry point for every gesture, button and key.
	decide(status: DecisionStatus): void {
		const photo = this.queue[0];
		if (!photo) return;

		this.#undone = null;
		const entry = { photo, status };
		this.session.delete(photo.id);
		this.session.set(photo.id, entry);
		this.queue = this.queue.slice(1);
		this.history = [...this.history, entry].slice(-HISTORY_LIMIT);

		this.#writer.write(photo.id, status);
		// Nothing left to wait for: whatever comes next should already see the result.
		if (this.queue.length === 0) this.#writer.flush();
	}

	undo(): HistoryEntry | null {
		const entry = this.history.at(-1);
		if (!entry) return null;

		this.history = this.history.slice(0, -1);
		this.session.delete(entry.photo.id);
		this.#undone = { id: entry.photo.id, status: entry.status };
		this.queue = [entry.photo, ...this.queue];
		this.#writer.write(entry.photo.id, DecisionStatus.Undecided);
		return entry;
	}

	statusOf(photoId: number): DecisionStatus | null {
		return this.session.get(photoId)?.status ?? null;
	}

	// The decision a photo has just been brought back from, for its way back into the deck.
	returnedFrom(photoId: number): DecisionStatus | null {
		return this.#undone?.id === photoId ? this.#undone.status : null;
	}

	retrySaving(): void {
		this.#writer.retry();
	}

	flush(): void {
		this.#writer.flush();
	}

	whenSaved(): Promise<void> {
		return this.#writer.whenSettled();
	}
}
