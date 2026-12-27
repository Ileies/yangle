import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { ApiError, api } from './api';
import { flattenImageName } from './imageNames';
import { sha256Hex } from './utils';

export type UploadProblem = { name: string; reason: string };
export type NameConflict = { photoId: number; existingName: string; newName: string };
type Phase = 'idle' | 'checking' | 'uploading' | 'finishing' | 'done';

const IMAGE_EXTENSION = /\.(jpe?g|png|gif|webp|bmp|tiff?|avif|heic|heif)$/i;
const HEIC_EXTENSION = /\.(heic|heif|avif)$/i;
const CHECK_BATCH = 500;

function looksLikeImage(file: File): boolean {
	// Some formats (notably HEIC/HEIF, common in phone camera folders) aren't recognized by the
	// browser's MIME sniffer and come through with an empty `type`, so a `file.type` check alone
	// drops them - fall back to the extension whenever type is inconclusive.
	if (file.type.startsWith('image/')) return true;
	return file.type === '' && IMAGE_EXTENSION.test(file.name);
}

// One visit to an album's upload page, from choosing files to the summary.
export class UploadSession {
	phase = $state<Phase>('idle');
	// Files handled so far in the current phase, out of all of them.
	handled = $state(0);
	total = $state(0);
	sentBytes = $state(0);
	totalBytes = $state(0);

	added = $state(0);
	alreadyThere = $state(0);
	notPhotos = $state(0);
	similarGroups = $state(0);
	stopped = $state(false);
	problems = $state<UploadProblem[]>([]);
	conflicts = $state<NameConflict[]>([]);
	error = $state('');

	busy = $derived(this.phase !== 'idle' && this.phase !== 'done');
	// Files that failed for a reason that may be gone by now.
	retryable = $state.raw<File[]>([]);

	#albumId: number;
	#heicSupported: boolean;
	#request: XMLHttpRequest | null = null;

	constructor(albumId: number, heicSupported: boolean) {
		this.#albumId = albumId;
		this.#heicSupported = heicSupported;
	}

	async start(chosen: File[]): Promise<void> {
		if (this.busy || chosen.length === 0) return;

		const images = chosen.filter(looksLikeImage);
		this.handled = 0;
		this.total = images.length;
		this.sentBytes = 0;
		this.totalBytes = 0;
		this.added = 0;
		this.alreadyThere = 0;
		this.notPhotos = chosen.length - images.length;
		this.similarGroups = 0;
		this.stopped = false;
		this.problems = [];
		this.conflicts = [];
		this.retryable = [];
		this.error = '';

		// Phones switch off the network soon after the screen, which would end a long upload.
		const wakeLock = await navigator.wakeLock?.request('screen').catch(() => null);
		try {
			this.phase = 'checking';
			const files = await this.#newFiles(images);

			this.phase = 'uploading';
			const photoIds = await this.#uploadAll(files);

			// Not worth failing the upload for: without it, similar photos are sorted one by one.
			this.phase = 'finishing';
			if (photoIds.length > 1) {
				const result = await api<{ similarGroups: number }>(
					`/albums/${this.#albumId}/upload/finish`,
					'POST',
					{ photoIds }
				).catch(() => ({ similarGroups: 0 }));
				this.similarGroups = result.similarGroups;
			}
			this.phase = 'done';
		} catch (cause) {
			this.error =
				cause instanceof ApiError && cause.status === 401
					? 'You are no longer signed in. Sign in again and choose the photos once more.'
					: 'The upload could not start. Check your connection and try again.';
			this.phase = 'idle';
		} finally {
			void wakeLock?.release();
		}
	}

	// Ends after the current file, which is cancelled. Everything before it stays in the album.
	stop(): void {
		this.stopped = true;
		this.#request?.abort();
	}

	async resolveConflict(conflict: NameConflict, keepName: string): Promise<void> {
		const otherName = keepName === conflict.existingName ? conflict.newName : conflict.existingName;
		await api(`/albums/${this.#albumId}/upload/resolve`, 'POST', {
			photoId: conflict.photoId,
			keepName,
			otherName
		});
		this.conflicts = this.conflicts.filter((other) => other !== conflict);
	}

	// Leaves out files whose exact content is in the album already, so they never cross the wire.
	async #newFiles(images: File[]): Promise<File[]> {
		const hashed: { file: File; hash: string }[] = [];
		for (const file of images) {
			if (this.stopped) break;
			if (!this.#heicSupported && HEIC_EXTENSION.test(file.name)) {
				this.#fail(file, 'HEIC and AVIF photos do not work here. Export it as JPEG and try again.');
			} else {
				// One after the other: all originals at once don't fit into the memory of a phone.
				try {
					hashed.push({ file, hash: await sha256Hex(await file.arrayBuffer()) });
				} catch {
					this.#fail(file, 'Your device could not read this file.');
				}
			}
			this.handled++;
		}

		const existing = new SvelteMap<string, { id: number; displayName: string }>();
		for (let i = 0; i < hashed.length; i += CHECK_BATCH) {
			const hashes = hashed.slice(i, i + CHECK_BATCH).map(({ hash }) => hash);
			const result = await api<{
				existing: { hash: string; id: number; displayName: string }[];
			}>(`/albums/${this.#albumId}/upload/check`, 'POST', { hashes });
			for (const { hash, ...photo } of result.existing) existing.set(hash, photo);
		}

		const files: File[] = [];
		const chosen = new SvelteSet<string>();
		for (const { file, hash } of hashed) {
			const name = flattenImageName(file.name);
			const match = existing.get(hash);
			if (chosen.has(hash)) {
				this.alreadyThere++;
			} else if (!match) {
				files.push(file);
			} else if (flattenImageName(match.displayName) === name) {
				this.alreadyThere++;
			} else {
				this.conflicts.push({ photoId: match.id, existingName: match.displayName, newName: name });
			}
			chosen.add(hash);
		}
		return files;
	}

	async #uploadAll(files: File[]): Promise<number[]> {
		this.handled = 0;
		this.total = files.length;
		this.totalBytes = files.reduce((sum, file) => sum + file.size, 0);

		const photoIds: number[] = [];
		let finishedBytes = 0;
		for (const file of files) {
			if (this.stopped) break;
			try {
				photoIds.push(
					await this.#send(file, (loaded) => {
						this.sentBytes = finishedBytes + Math.min(loaded, file.size);
					})
				);
				this.added++;
			} catch (cause) {
				if (this.stopped) break;
				const permanent = cause instanceof RejectedFile;
				this.#fail(file, permanent ? cause.message : 'The connection broke off.');
				if (!permanent) this.retryable = [...this.retryable, file];
			}
			finishedBytes += file.size;
			this.sentBytes = finishedBytes;
			this.handled++;
		}
		return photoIds;
	}

	// XMLHttpRequest, because fetch still can't report how much of a body has been sent.
	#send(file: File, onProgress: (loaded: number) => void): Promise<number> {
		return new Promise((resolve, reject) => {
			const xhr = new XMLHttpRequest();
			this.#request = xhr;
			xhr.open('POST', `/albums/${this.#albumId}/upload/submit`);
			xhr.setRequestHeader('Accept', 'application/json');
			xhr.responseType = 'json';
			xhr.upload.onprogress = (event) => onProgress(event.loaded);
			xhr.onload = () => {
				const body = xhr.response as {
					added?: { id: number }[];
					failed?: { error: string }[];
				} | null;
				if (xhr.status === 413) reject(new RejectedFile('This file is too large.'));
				else if (xhr.status !== 200) reject(new Error(`status ${xhr.status}`));
				else if (body?.added?.[0]) resolve(body.added[0].id);
				else reject(new RejectedFile(body?.failed?.[0]?.error || 'This file could not be read.'));
			};
			xhr.onerror = xhr.onabort = () => reject(new Error('connection'));

			const form = new FormData();
			form.append('files', file);
			xhr.send(form);
		});
	}

	#fail(file: File, reason: string): void {
		this.problems.push({ name: flattenImageName(file.name), reason });
	}
}

// The server looked at the file and refused it. Sending it again would not help.
class RejectedFile extends Error {}
