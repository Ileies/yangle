<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { Undo2 } from '@lucide/svelte';
	import DecisionButtons from '#lib/components/DecisionButtons.svelte';
	import DuplicateBracket from '#lib/components/DuplicateBracket.svelte';
	import PrintPile from '#lib/components/PrintPile.svelte';
	import SortProgress from '#lib/components/SortProgress.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import StageBar from '#lib/components/StageBar.svelte';
	import SwipeCard from '#lib/components/SwipeCard.svelte';
	import { addCounts, DECISION_WORDS } from '#lib/decisionMeta.js';
	import { leaveWithUnsavedWork } from '#lib/freshness.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { PrefetchQueue } from '#lib/prefetchQueue.js';
	import { SwipeDeck } from '#lib/swipeDeck.svelte.js';
	import { DecisionStatus } from '#lib/types.js';
	import { clamp } from '#lib/utils.js';
	import SessionSummary from './SessionSummary.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// This component is remounted (keyed on album id) whenever `data.album.id` changes, and the
	// queue is a snapshot by design, so reading `data` once is what we want.
	const { album, similar, queue } = untrack(() => data);
	const deck = new SwipeDeck(album.id, queue);
	const prefetch = new PrefetchQueue();

	let comparing = $state(similar.length > 0);
	let stamp: DecisionStatus | null = $state(null);
	let reveal = $state(0);
	let zoomed = $state(false);
	let announcement = $state('');

	// Gestures aren't obvious, so the first photo explains them until something has been decided.
	let showHint = $derived(deck.session.size === 0);

	function decide(status: DecisionStatus): void {
		const photo = deck.current;
		if (!photo) return;
		reveal = 0;
		deck.decide(status);
		announcement = `${photo.displayName}: ${DECISION_WORDS[status].done}`;
	}

	// Buttons and keys show the mark on the photo first, so that it leaves looking the same as
	// after a swipe.
	async function press(status: DecisionStatus): Promise<void> {
		if (stamp || !deck.current) return;
		stamp = status;
		await tick();
		decide(status);
		stamp = null;
	}

	function undo(): void {
		const entry = deck.undo();
		if (entry) announcement = `${entry.photo.displayName} is back`;
	}

	function onkeydown(event: KeyboardEvent): void {
		if (comparing || event.altKey) return;
		if (event.metaKey || event.ctrlKey) {
			if (event.key.toLowerCase() !== 'z' || event.shiftKey) return;
			event.preventDefault();
			undo();
			return;
		}
		const status = {
			ArrowLeft: DecisionStatus.Delete,
			ArrowRight: DecisionStatus.Keep,
			ArrowUp: DecisionStatus.Favorite
		}[event.key];
		if (status) {
			event.preventDefault();
			void press(status);
		} else if (event.key === 'Backspace') {
			event.preventDefault();
			undo();
		}
	}

	beforeNavigate(() => {
		if (!deck.hasUnsavedWork) return;
		deck.flush();
		leaveWithUnsavedWork(deck.whenSaved());
	});

	onMount(() => {
		// The last moment a phone reliably gives us before the app is closed or suspended.
		const onHide = () => document.visibilityState === 'hidden' && deck.flush();
		document.addEventListener('visibilitychange', onHide);
		return () => {
			document.removeEventListener('visibilitychange', onHide);
			prefetch.destroy();
			deck.flush();
		};
	});

	$effect(() => {
		const current = deck.current;
		if (!current) return;
		const target = (photo: typeof current) => ({
			id: photo.id,
			url: photoUrl(photo, 'preview')
		});
		const upcoming = deck.upcoming;
		untrack(() => void prefetch.focus(target(current), upcoming.map(target)));
	});

	// Counts the whole album, so the bar goes on where the last session ended. The load is a
	// snapshot like the queue: what is decided here is only in the session.
	const { sortedBefore } = untrack(() => data);
	let albumCounts = $derived({
		...addCounts(sortedBefore, deck.counts),
		undecided: queue.length + similar.length - deck.session.size
	});

	let prints = $derived(
		[...deck.session.values()].map(({ photo, status }) => ({
			id: photo.id,
			src: photoUrl(photo, 'thumbnail'),
			ratio: clamp(photo.width / Math.max(photo.height, 1), 0.6, 1.8),
			status
		}))
	);
	let discarded = $derived(prints.filter(({ status }) => status === DecisionStatus.Delete));
	let kept = $derived(prints.filter(({ status }) => status !== DecisionStatus.Delete));
	let keptCount = $derived(albumCounts.keep + albumCounts.favorite);
</script>

<svelte:window {onkeydown} ononline={() => deck.saveState === 'failed' && deck.retrySaving()} />

<svelte:head>
	<title>{album.name} · Yangle</title>
</svelte:head>

<p class="sr-only" aria-live="polite">{announcement}</p>

{#snippet saveWarning()}
	{#if deck.saveState !== 'saved'}
		<p
			role="status"
			class="mx-auto mt-2 flex w-fit items-center gap-3 rounded-field bg-white px-4 py-2 text-sm font-semibold text-ink"
		>
			{#if deck.saveState === 'retrying'}
				<span class="loading loading-xs loading-spinner"></span>
				No connection. Your decisions are kept here and saved once it is back.
			{:else}
				{deck.unsaved}
				{deck.unsaved === 1 ? 'decision is' : 'decisions are'} not saved yet.
				<button type="button" class="link font-semibold" onclick={() => deck.retrySaving()}
					>Try again</button
				>
			{/if}
		</p>
	{/if}
{/snippet}

{#if comparing}
	<DuplicateBracket
		{album}
		photos={similar}
		onEliminate={(photo) => deck.discardSimilar(photo)}
		onResolved={(photos) => deck.addResolvedPhotos(photos)}
		onAllResolved={() => (comparing = false)}
	/>
{:else if deck.current}
	<Stage immersive={zoomed}>
		{#snippet top()}
			<StageBar {album}>
				<span class="font-semibold">{deck.queue.length} left</span>
				<span class="muted hidden max-w-60 truncate sm:inline">in {album.name}</span>
			</StageBar>
			<div class="px-3 pt-1"><SortProgress counts={albumCounts} class="h-1" /></div>
			{@render saveWarning()}
		{/snippet}

		<!-- With enough room, the sorted prints pile up on both sides, where swiping sends them. -->
		<div
			class="absolute top-1/2 left-6 hidden -translate-y-1/2 transition-opacity lg:block"
			class:opacity-0={zoomed}
		>
			<PrintPile prints={discarded} label="discarded" count={albumCounts.delete} class="size-34" />
		</div>
		<div
			class="absolute top-1/2 right-6 hidden -translate-y-1/2 transition-opacity lg:block"
			class:opacity-0={zoomed}
		>
			<PrintPile prints={kept} label="kept" count={keptCount} class="size-34" />
		</div>
		<div class="absolute inset-0 lg:inset-x-48">
			{#each deck.queue.slice(0, 3) as photo, i (photo.id)}
				<SwipeCard
					{photo}
					src={photoUrl(photo, 'preview')}
					placeholder={photoUrl(photo, 'thumbnail')}
					ready={prefetch.isReady(photo.id)}
					failed={prefetch.hasFailed(photo.id)}
					depth={i}
					{reveal}
					stamp={i === 0 ? stamp : null}
					exitStatus={() => deck.statusOf(photo.id)}
					returnedFrom={() => deck.returnedFrom(photo.id)}
					onDecide={decide}
					onRetry={() => prefetch.retry({ id: photo.id, url: photoUrl(photo, 'preview') })}
					onReveal={(progress) => (reveal = progress)}
					onZoomChange={(value) => (zoomed = value)}
				/>
			{/each}
		</div>
		{#if showHint && !zoomed}
			<p
				class="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto w-fit rounded-full bg-ink px-4 py-2 text-center text-sm font-semibold text-white sm:text-base"
			>
				Swipe left, right or up. Tap twice to zoom.
			</p>
		{/if}

		{#snippet controls()}
			<!-- Next to the decisions, not between them: undoing should never be a slip of the thumb. -->
			<button
				type="button"
				class="flex touch-manipulation flex-col items-center gap-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
				disabled={!deck.canUndo}
				onclick={undo}
			>
				<span class="grid size-12 place-items-center rounded-full bg-base-200">
					<Undo2 class="size-5" />
				</span>
				Undo
			</button>
			<DecisionButtons onDecide={press} keys />
			<div class="w-12 max-[22rem]:hidden sideways:hidden">
				<div class="lg:invisible">
					<PrintPile prints={kept} label="kept" count={keptCount} class="size-12" />
				</div>
			</div>
		{/snippet}
	</Stage>
{:else}
	<SessionSummary {data} {deck} counts={albumCounts} onUndo={undo} notice={saveWarning} />
{/if}
