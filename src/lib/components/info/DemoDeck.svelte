<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { RotateCcw, Undo2 } from '@lucide/svelte';
	import DecisionButtons from '#lib/components/DecisionButtons.svelte';
	import Magpie from '#lib/components/Magpie.svelte';
	import PrintPile from '#lib/components/PrintPile.svelte';
	import SwipeCard from '#lib/components/SwipeCard.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import { countDecisions } from '#lib/decisionMeta.js';
	import { DEMO_PHOTOS, DEMO_SORTED } from '#lib/demo/photos.js';
	import { tilt, TONES } from '#lib/tones.js';
	import { DecisionStatus } from '#lib/types.js';

	// The real swipe deck with a sample album, held by the magpie. It lives entirely in this
	// component: nothing is sent or stored, so it can be tried without an account.
	const decisions = new SvelteMap<number, DecisionStatus>(DEMO_SORTED);
	let position = $state(untrack(() => decisions.size));
	let reveal = $state(0);
	let stamp: DecisionStatus | null = $state(null);
	let returned: { id: number; from: DecisionStatus } | null = null;

	let current = $derived(DEMO_PHOTOS.at(position));
	let done = $derived(position >= DEMO_PHOTOS.length);
	let counts = $derived(countDecisions(decisions.values()));
	const isKept = (status: DecisionStatus) =>
		status === DecisionStatus.Keep || status === DecisionStatus.Favorite;
	let sorted = $derived(
		DEMO_PHOTOS.slice(0, position).map((photo) => ({
			id: photo.id,
			src: photo.small,
			ratio: photo.width / photo.height,
			status: decisions.get(photo.id) ?? DecisionStatus.Undecided
		}))
	);
	let kept = $derived(sorted.filter(({ status }) => isKept(status)));
	let discarded = $derived(sorted.filter(({ status }) => status === DecisionStatus.Delete));

	function decide(status: DecisionStatus): void {
		const photo = DEMO_PHOTOS[position];
		if (!photo) return;
		returned = null;
		decisions.set(photo.id, status);
		reveal = 0;
		position++;
	}

	async function press(status: DecisionStatus): Promise<void> {
		if (stamp) return;
		stamp = status;
		await tick();
		decide(status);
		stamp = null;
	}

	function undo(): void {
		if (position === 0) return;
		const photo = DEMO_PHOTOS[position - 1];
		returned = { id: photo.id, from: decisions.get(photo.id)! };
		decisions.delete(photo.id);
		position--;
	}

	function restart(): void {
		returned = null;
		decisions.clear();
		position = 0;
	}
</script>

<section
	aria-label="Try it with a sample album"
	class="deck"
	style:--ratio={current ? current.width / current.height : 1.4}
>
	{#if done}
		<div class="tabletop flex flex-col items-center justify-center gap-6">
			<div class="w-80 max-w-full max-sm:w-64">
				<Wallet tone={TONES.sun} images={kept.toReversed().map(({ src }) => src)}>
					<span class="display text-2xl">Road trip</span>
					<span class="font-semibold"
						>{kept.length} of {DEMO_PHOTOS.length} kept, {counts.delete} discarded</span
					>
				</Wallet>
			</div>
			<p class="max-w-sm text-center text-pretty">
				{kept.length > 0
					? 'In your own album, you would now download these as one ZIP file.'
					: 'Nothing survived. In your own album they would all still be there, and you could change your mind.'}
			</p>
		</div>
		<div class="flex min-h-26 flex-wrap items-center justify-center gap-2">
			<a href={resolve('/login?redirectTo=/albums/new')} class="btn btn-primary"
				>Create your own album</a
			>
			<button type="button" class="btn btn-ghost" onclick={restart}>
				<RotateCcw class="size-4" /> Start over
			</button>
		</div>
	{:else}
		<div class="tabletop">
			{#each DEMO_PHOTOS.slice(position, position + 3) as photo, i (photo.id)}
				<SwipeCard
					{photo}
					src={photo.src}
					placeholder={photo.small}
					depth={i}
					{reveal}
					turn={tilt(photo.id + 1, 3)}
					stamp={i === 0 ? stamp : null}
					embedded
					exitStatus={() => decisions.get(photo.id) ?? null}
					returnedFrom={() => (returned?.id === photo.id ? returned.from : null)}
					onDecide={decide}
					onReveal={(progress) => (reveal = progress)}
				/>
			{/each}
		</div>
		<div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-8">
			<div class="justify-self-center">
				<PrintPile prints={discarded} label="discarded" class="size-13 sm:size-28" />
			</div>
			<div class="flex flex-col items-center gap-2">
				<div class="flex justify-center gap-2.5 sm:gap-4">
					<DecisionButtons onDecide={press} />
				</div>
				<button type="button" class="btn btn-ghost btn-sm" disabled={position === 0} onclick={undo}>
					<Undo2 class="size-4" /> Undo
				</button>
			</div>
			<div class="justify-self-center">
				<PrintPile prints={kept} label="kept" class="size-13 sm:size-28" />
			</div>
		</div>
	{/if}
	{#if !done}<span class="bird"><Magpie /></span>{/if}
</section>

<style>
	.deck {
		position: relative;
		container-type: inline-size;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.75rem;
		--covered-paper: #dfe9ee;
		--bird: min(8.5rem, 40cqw);
		--table-height: min(72cqw, 21rem);
		--table-width: min(100cqw, 31rem);
	}
	/* All photos hang from the same upper edge, where the magpie holds them. */
	.tabletop {
		position: relative;
		width: var(--table-width);
		height: var(--table-height);
		margin-inline: auto;
	}
	.tabletop :global(.frame) {
		align-items: start;
	}
	/* The tip of its beak is at 100% of its width and 56% of its height. */
	.bird {
		--photo-width: min(var(--table-width), var(--table-height) * var(--ratio));
		position: absolute;
		z-index: 9;
		top: calc(var(--bird) * -0.66);
		left: calc(50% - var(--photo-width) / 2);
		width: var(--bird);
		translate: calc(-100% + var(--photo-width) * 0.4);
		pointer-events: none;
		transition: translate 420ms cubic-bezier(0.3, 0.7, 0.2, 1);
	}
	@container (width >= 28rem) {
		.tabletop,
		.bird {
			--table-height: 23rem;
		}
	}
	@container (width >= 28rem) {
		.bird {
			--bird: 11rem;
		}
	}
	@media (width >= 80rem) {
		.bird {
			z-index: 12;
			--bird: 15.5rem;
			translate: calc(-100% + var(--photo-width) * 0.12);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bird {
			transition: none;
		}
	}
</style>
