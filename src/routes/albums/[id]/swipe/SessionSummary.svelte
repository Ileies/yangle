<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { Undo2 } from '@lucide/svelte';
	import Page from '#lib/components/Page.svelte';
	import PhotoThumb from '#lib/components/PhotoThumb.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import type { DecisionCounts } from '#lib/decisionMeta.js';
	import type { SwipeDeck } from '#lib/swipeDeck.svelte.js';
	import { albumTone, toneBehind } from '#lib/tones.js';
	import { DecisionStatus } from '#lib/types.js';
	import { plural, sheetRatio } from '#lib/utils.js';
	import type { PageData } from './$types';

	// The end of the deck: the wallet with what was kept, what comes next, and everything that was
	// just decided.
	let {
		data,
		deck,
		counts,
		onUndo,
		notice
	}: {
		data: PageData;
		deck: SwipeDeck;
		counts: DecisionCounts;
		onUndo: () => void;
		notice: Snippet;
	} = $props();

	const SHEET_LIMIT = 200;

	let id = $derived(String(data.album.id));
	let tone = $derived(albumTone(data.album.id));
	let decided = $derived([...deck.session.values()]);
	let kept = $derived(counts.keep + counts.favorite);
	// Favorites first, they go to the front of the wallet.
	let best = $derived(
		[DecisionStatus.Favorite, DecisionStatus.Keep]
			.flatMap((wanted) => decided.filter(({ status }) => status === wanted))
			.slice(0, 3)
			.map(({ photo }) => photo)
	);
</script>

<!-- None of the links are preloaded, they would show the album as it was before. -->
<div data-sveltekit-preload-data="false">
	<Page
		title={data.album.name}
		width="wide"
		tone={toneBehind(tone)}
		back={{ href: resolve('/albums/[id]', { id }), label: data.album.name }}
	>
		{#snippet head()}
			{@render notice()}
			{#if data.photoCount === 0}
				<div class="flex max-w-2xl flex-col items-start gap-6">
					<h1 class="page-title">No photos yet.</h1>
					<p class="text-lg">
						{data.canContribute
							? 'Add some photos to this album first.'
							: 'Somebody has to add photos to this album first.'}
					</p>
					{#if data.canContribute}
						<a href={resolve('/albums/[id]/upload', { id })} class="btn btn-lg btn-primary"
							>Add photos</a
						>
					{:else}
						<a href={resolve('/albums/[id]', { id })} class="btn btn-lg btn-primary"
							>Back to the album</a
						>
					{/if}
				</div>
			{:else}
				<div
					class="grid items-center gap-x-16 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]"
				>
					<div class="flex flex-col items-start gap-6">
						<div class="flex flex-col gap-3">
							<h1 class="page-title">All sorted.</h1>
							<p class="text-lg leading-relaxed">
								{kept} kept{counts.favorite > 0
									? `, ${counts.favorite} of them ${counts.favorite === 1 ? 'a favorite' : 'favorites'}`
									: ''}, {counts.delete} discarded.
								{counts.delete > 0 ? 'Discarded photos stay in the album, and you' : 'You'} can still
								change every decision there.
							</p>
						</div>
						<div class="flex flex-wrap gap-2.5">
							{#if data.album.together}
								<a href={resolve('/albums/[id]/resolve', { id })} class="btn btn-lg btn-primary"
									>Compare with the others</a
								>
							{:else if kept > 0}
								<a href={resolve('/albums/[id]/download', { id })} class="btn btn-lg btn-primary"
									>Download {plural(kept, 'photo')}</a
								>
							{/if}
							<a
								href={resolve('/albums/[id]', { id })}
								class="btn btn-lg {data.album.together || kept > 0
									? 'btn-secondary'
									: 'btn-primary'}">Back to the album</a
							>
							{#if deck.canUndo}
								<button type="button" class="btn btn-ghost btn-lg" onclick={onUndo}>
									<Undo2 class="size-5" /> Undo last
								</button>
							{/if}
						</div>
					</div>
					<div class="w-60 rotate-2 max-md:order-first md:w-full">
						<Wallet {tone} photos={best}>
							<span
								class="display line-clamp-2 text-[clamp(1rem,7.5cqw,1.75rem)] break-words hyphens-auto"
								>{data.album.name}</span
							>
							<span class="font-semibold">{kept} of {data.photoCount} kept</span>
						</Wallet>
					</div>
				</div>
			{/if}
		{/snippet}

		{#if decided.length > 0}
			<section class="flex flex-col gap-4" aria-labelledby="decided">
				<h2 id="decided" class="display text-2xl">What you just decided</h2>
				<ul class="sheet [--row:6rem] sm:[--gap:0.5rem] sm:[--row:8rem]">
					{#each decided.slice(0, SHEET_LIMIT) as { photo, status } (photo.id)}
						<li style:--ratio={sheetRatio(photo)}><PhotoThumb {photo} {status} /></li>
					{/each}
				</ul>
				{#if decided.length > SHEET_LIMIT}
					<p class="muted">
						And {plural(decided.length - SHEET_LIMIT, 'more photo')} in the album.
					</p>
				{/if}
			</section>
		{/if}
	</Page>
</div>
