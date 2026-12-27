import type { DecisionStatus } from './types';

export type DecisionWrite = { photoId: number; status: DecisionStatus };
export type SaveState = 'saved' | 'retrying' | 'failed';

const BATCH_INTERVAL_MS = 400;
const BATCH_SIZE = 5;
const RETRY_DELAYS_MS = [1000, 3000, 8000];

export type DecisionWriterOptions = {
	send: (batch: DecisionWrite[]) => Promise<void>;
	onStateChange?: (state: SaveState, unsaved: number) => void;
	batchIntervalMs?: number;
	retryDelaysMs?: number[];
};

// Saves decisions in small batches without ever making the user wait. Only one request runs at a
// time and only the newest status per photo is kept, so a slow or repeated request can never
// overwrite a later decision such as an undo.
export class DecisionWriter {
	#options: Required<DecisionWriterOptions>;
	#waiting = new Map<number, DecisionStatus>();
	#sending = false;
	#failed = false;
	#attempt = 0;
	#timer: ReturnType<typeof setTimeout> | null = null;
	#settled: (() => void)[] = [];

	constructor(options: DecisionWriterOptions) {
		this.#options = {
			onStateChange: () => {},
			batchIntervalMs: BATCH_INTERVAL_MS,
			retryDelaysMs: RETRY_DELAYS_MS,
			...options
		};
	}

	get busy(): boolean {
		return this.#sending || (this.#waiting.size > 0 && !this.#failed);
	}

	write(photoId: number, status: DecisionStatus): void {
		// Deleting first moves a photo to the end, so batches keep the order of the decisions.
		this.#waiting.delete(photoId);
		this.#waiting.set(photoId, status);
		this.#failed = false;
		// While a failed batch waits for its next attempt, new decisions join that attempt.
		if (this.#attempt > 0) {
			if (!this.#timer && !this.#sending) this.flush();
			return;
		}
		if (this.#waiting.size >= BATCH_SIZE) this.flush();
		else this.#timer ??= setTimeout(() => this.flush(), this.#options.batchIntervalMs);
	}

	flush(): void {
		if (this.#timer) clearTimeout(this.#timer);
		this.#timer = null;
		if (this.#sending || this.#waiting.size === 0) return;

		const batch = [...this.#waiting].map(([photoId, status]) => ({ photoId, status }));
		this.#waiting.clear();
		this.#sending = true;
		void this.#send(batch);
	}

	// Another round of attempts after the last one gave up.
	retry(): void {
		this.#attempt = 0;
		this.#failed = false;
		this.flush();
	}

	// Resolves once everything is saved or saving has been given up.
	whenSettled(): Promise<void> {
		if (!this.busy) return Promise.resolve();
		return new Promise((resolve) => this.#settled.push(resolve));
	}

	async #send(batch: DecisionWrite[]): Promise<void> {
		let ok = true;
		try {
			await this.#options.send(batch);
		} catch {
			ok = false;
		}
		this.#sending = false;

		if (ok) {
			this.#attempt = 0;
			this.#options.onStateChange('saved', this.#waiting.size);
			if (this.#waiting.size > 0) this.flush();
		} else {
			// Put the batch back in front, below anything decided in the meantime.
			const newer = this.#waiting;
			this.#waiting = new Map(batch.map(({ photoId, status }) => [photoId, status]));
			for (const [photoId, status] of newer) {
				this.#waiting.delete(photoId);
				this.#waiting.set(photoId, status);
			}

			const delay = this.#options.retryDelaysMs[this.#attempt];
			this.#attempt++;
			if (delay === undefined) {
				this.#failed = true;
				this.#options.onStateChange('failed', this.#waiting.size);
			} else {
				this.#options.onStateChange('retrying', this.#waiting.size);
				this.#timer = setTimeout(() => this.flush(), delay);
			}
		}

		if (!this.busy) for (const resolve of this.#settled.splice(0)) resolve();
	}
}
