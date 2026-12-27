<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { api } from '#lib/api.js';
	import { pairDuplicatesBySimilarity } from '#lib/duplicatePairing.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { toasts } from '#lib/toasts.svelte.js';
	import type { DeckPhoto } from '#lib/types.js';
	import CompareSlider from './CompareSlider.svelte';
	import Stage from './Stage.svelte';
	import StageBar from './StageBar.svelte';

	// Single-elimination bracket over a burst-shot cluster. The bracket's state (round, pairing,
	// byes) is entirely computed client-side from the still-unresolved cluster members handed in
	// via `photos` - nothing about bracket progress is persisted server-side, so a reload
	// mid-bracket just recomputes the same bracket from whichever photos are still
	// `duplicateResolved: false`.
	let {
		album,
		photos,
		onEliminate,
		onResolved,
		onAllResolved
	}: {
		album: { id: number; name: string };
		photos: DeckPhoto[];
		onEliminate: (photo: DeckPhoto) => void;
		onResolved: (photos: DeckPhoto[]) => void;
		onAllResolved: () => void;
	} = $props();

	// Pairing within each round is based on measured visual distance, not incidental upload order.
	const clusters: DeckPhoto[][] = untrack(() => {
		const byGroup: Record<number, DeckPhoto[]> = {};
		for (const photo of photos) (byGroup[photo.duplicateGroupId ?? photo.id] ??= []).push(photo);
		return Object.values(byGroup);
	});

	let clusterIdx = $state(0);
	let roundContestants: DeckPhoto[] = $state.raw([]);
	let roundWinners: DeckPhoto[] = $state.raw([]);
	let pairIdx = $state(0);
	let saving = $state(false);
	let position = $state(50);

	let currentPair = $derived.by((): [DeckPhoto, DeckPhoto] | null => {
		const a = roundContestants[pairIdx * 2];
		const b = roundContestants[pairIdx * 2 + 1];
		return a && b ? [a, b] : null;
	});
	// Photos of this group that can still win, which is what tells people how much is left.
	let remaining = $derived(roundContestants.length - pairIdx * 2 + roundWinners.length);

	function startCluster(idx: number): void {
		clusterIdx = idx;
		const members = clusters[idx] ?? [];
		if (members.length <= 1) {
			if (members[0]) void finishWith(members[0]);
			else onAllResolved();
			return;
		}
		startRound(members);
	}

	function startRound(contestants: DeckPhoto[]): void {
		roundContestants = pairDuplicatesBySimilarity(contestants);
		roundWinners = [];
		pairIdx = 0;
		skipByes();
	}

	function skipByes(): void {
		while (roundContestants[pairIdx * 2] && !roundContestants[pairIdx * 2 + 1]) {
			roundWinners = [...roundWinners, roundContestants[pairIdx * 2]];
			pairIdx++;
		}
		if (pairIdx * 2 >= roundContestants.length) finishRound();
	}

	function finishRound(): void {
		if (roundWinners.length === 0) completeCluster();
		else if (roundWinners.length === 1) void finishWith(roundWinners[0]);
		else startRound(roundWinners);
	}

	function advancePair(): void {
		pairIdx++;
		position = 50;
		if (pairIdx * 2 >= roundContestants.length) finishRound();
		else skipByes();
	}

	function completeCluster(): void {
		if (clusterIdx + 1 < clusters.length) startCluster(clusterIdx + 1);
		else onAllResolved();
	}

	// Takes the photos out of the pending clusters for good, then continues. Losers too: their fate
	// is decided, so they must not come back as an unresolved cluster on the next page load.
	async function settle(settled: DeckPhoto[], then: () => void): Promise<void> {
		if (saving) return;
		saving = true;
		try {
			for (const photo of settled) {
				await api(`/albums/${album.id}/duplicates/resolve`, 'POST', { photoId: photo.id });
			}
		} catch {
			toasts.error('Your choice was not saved. Check your connection.', {
				label: 'Try again',
				run: () => void settle(settled, then)
			});
			return;
		} finally {
			saving = false;
		}
		then();
	}

	const choose = (winner: DeckPhoto, loser: DeckPhoto) =>
		settle([loser], () => {
			onEliminate(loser);
			roundWinners = [...roundWinners, winner];
			advancePair();
		});

	// Both leave the bracket and flow into the normal deck, neither faces another opponent.
	const keepBoth = (a: DeckPhoto, b: DeckPhoto) =>
		settle([a, b], () => {
			onResolved([a, b]);
			advancePair();
		});

	const finishWith = (survivor: DeckPhoto) =>
		settle([survivor], () => {
			onResolved([survivor]);
			completeCluster();
		});

	onMount(() => startCluster(0));

	const side = (photo: DeckPhoto) => ({ src: photoUrl(photo, 'preview'), alt: photo.displayName });
</script>

<Stage>
	{#snippet top()}
		<StageBar {album}>
			<span class="font-semibold">Similar photos</span>
			<span class="muted">
				{clusters.length > 1 ? `Group ${clusterIdx + 1} of ${clusters.length}, ` : ''}{remaining} photos
			</span>
		</StageBar>
	{/snippet}

	{#if currentPair}
		{@const [left, right] = currentPair}
		{@const ratio = left.width / Math.max(left.height, 1)}
		<div class="frame absolute inset-0 grid place-items-center">
			{#key left.id}
				<div class="fit print" style:--ratio={ratio}>
					<CompareSlider left={side(left)} right={side(right)} {ratio} bind:position />
				</div>
			{/key}
		</div>
	{:else}
		<div class="absolute inset-0 grid place-items-center">
			<span class="loading loading-lg loading-spinner" aria-label="Loading"></span>
		</div>
	{/if}

	{#snippet controls()}
		<div class="flex w-full max-w-md flex-col gap-3">
			<p class="muted text-center text-sm">
				Drag the line to compare. The photo you don't keep is discarded, which you can change later.
			</p>
			<div class="grid grid-cols-3 gap-2">
				<button
					type="button"
					class="btn px-2 btn-primary"
					disabled={saving || !currentPair}
					onclick={() => currentPair && choose(currentPair[0], currentPair[1])}>Keep left</button
				>
				<button
					type="button"
					class="btn px-2 btn-secondary"
					disabled={saving || !currentPair}
					onclick={() => currentPair && keepBoth(...currentPair)}>Keep both</button
				>
				<button
					type="button"
					class="btn px-2 btn-primary"
					disabled={saving || !currentPair}
					onclick={() => currentPair && choose(currentPair[1], currentPair[0])}>Keep right</button
				>
			</div>
		</div>
	{/snippet}
</Stage>

<style>
	.frame {
		container-type: size;
	}
	.fit {
		--edge: 0.4375rem;
		width: min(100cqw, (100cqh - 2 * var(--edge)) * var(--ratio) + 2 * var(--edge));
	}
</style>
