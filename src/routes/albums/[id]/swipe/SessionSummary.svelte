<script lang="ts">
	import { resolve } from '$app/paths';
	import { Undo2 } from '@lucide/svelte';
	import PhotoThumb from '#lib/components/PhotoThumb.svelte';
	import type { DecisionCounts } from '#lib/decisionMeta.js';
	import type { SwipeDeck } from '#lib/swipeDeck.svelte.js';
	import { plural } from '#lib/utils.js';
	import type { PageData } from './$types';

	// The end of the deck: the result for the album, what comes next, and a contact sheet of what
	// was just decided.
	let {
		data,
		deck,
		counts,
		onUndo
	}: { data: PageData; deck: SwipeDeck; counts: DecisionCounts; onUndo: () => void } = $props();

	const SHEET_LIMIT = 200;

	let id = $derived(String(data.album.id));
	let decided = $derived([...deck.session.values()]);
	let kept = $derived(counts.keep + counts.favorite);
</script>

<!-- None of the links are preloaded, they would show the album as it was before. -->
<div class="absolute inset-0 overflow-y-auto overscroll-contain">
	<div class="mx-auto flex min-h-full max-w-2xl flex-col justify-center gap-7 px-2 py-6">
		{#if data.photoCount === 0}
			<div class="flex flex-col gap-2">
				<h1 class="page-title">No photos yet</h1>
				<p class="muted">
					{data.canContribute
						? 'Add some photos to this album first.'
						: 'Somebody has to add photos to this album first.'}
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				{#if data.canContribute}
					<a href={resolve('/albums/[id]/upload', { id })} class="btn btn-primary">Add photos</a>
				{/if}
				<a href={resolve('/albums/[id]', { id })} class="btn btn-secondary">Back to the album</a>
			</div>
		{:else}
			<div class="flex flex-col gap-2">
				<h1 class="page-title">All sorted.</h1>
				<p class="muted text-lg">
					{kept} kept{counts.favorite > 0
						? `, ${counts.favorite} of them ${counts.favorite === 1 ? 'a favorite' : 'favorites'}`
						: ''}, {counts.delete} discarded.
				</p>
			</div>

			<div class="flex flex-wrap gap-2">
				{#if data.album.together}
					<a
						href={resolve('/albums/[id]/resolve', { id })}
						data-sveltekit-preload-data="false"
						class="btn btn-primary">Compare with the others</a
					>
				{:else if kept > 0}
					<a
						href={resolve('/albums/[id]/download', { id })}
						data-sveltekit-preload-data="false"
						class="btn btn-primary">Download {plural(kept, 'photo')}</a
					>
				{/if}
				<a
					href={resolve('/albums/[id]', { id })}
					data-sveltekit-preload-data="false"
					class="btn {data.album.together || kept > 0 ? 'btn-secondary' : 'btn-primary'}"
					>Back to the album</a
				>
				{#if deck.canUndo}
					<button type="button" class="btn btn-ghost" onclick={onUndo}>
						<Undo2 class="size-4" /> Undo last
					</button>
				{/if}
			</div>

			{#if decided.length > 0}
				<ul
					class="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5"
					aria-label="What you just decided"
				>
					{#each decided.slice(0, SHEET_LIMIT) as { photo, status } (photo.id)}
						<li><PhotoThumb {photo} {status} /></li>
					{/each}
				</ul>
				{#if decided.length > SHEET_LIMIT}
					<p class="muted text-sm">
						And {plural(decided.length - SHEET_LIMIT, 'more photo')} in the album.
					</p>
				{/if}
			{/if}
			<p class="muted text-sm">
				{counts.delete > 0 ? 'Discarded photos stay in the album. ' : ''}You can still change every
				decision there.
			</p>
		{/if}
	</div>
</div>
