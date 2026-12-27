<script lang="ts">
	import { onMount } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Plus } from '@lucide/svelte';
	import AlbumCover from '#lib/components/AlbumCover.svelte';
	import Page from '#lib/components/Page.svelte';
	import SortProgress from '#lib/components/SortProgress.svelte';
	import { refreshOnceSaved } from '#lib/freshness.js';
	import type { AlbumSummary } from '#lib/types.js';
	import { plural } from '#lib/utils.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	onMount(() => void refreshOnceSaved(refreshAll));

	const photoCount = ({ counts }: AlbumSummary) =>
		counts.undecided + counts.keep + counts.favorite + counts.delete;

	// The newest album with something left to do, one tap away.
	let next = $derived(data.albums.find((album) => album.counts.undecided > 0));
	let nextStarted = $derived(next ? next.counts.undecided < photoCount(next) : false);

	// A single album that is shown large at the top already doesn't need a list below.
	let listed = $derived(next && data.albums.length === 1 ? [] : data.albums);
	let own = $derived(listed.filter((album) => album.ownerName === null));
	let shared = $derived(listed.filter((album) => album.ownerName !== null));

	function progressText(album: AlbumSummary): string {
		const total = photoCount(album);
		if (total === 0) return 'No photos yet';
		if (album.counts.undecided === total) return `${plural(total, 'photo')} to sort`;
		if (album.counts.undecided > 0) return `${album.counts.undecided} of ${total} left to sort`;
		return `Sorted, ${album.counts.keep + album.counts.favorite} of ${total} kept`;
	}
</script>

{#snippet grid(albums: AlbumSummary[])}
	<ul class="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
		{#each albums as album (album.id)}
			<li>
				<a
					href={resolve('/albums/[id]', { id: String(album.id) })}
					class="group flex flex-col gap-2.5 rounded-box"
				>
					<span class="transition-opacity group-hover:opacity-85"
						><AlbumCover photos={album.coverPhotos} /></span
					>
					<span class="flex flex-col">
						<span class="line-clamp-2 leading-snug font-semibold break-words">{album.name}</span>
						<span class="muted text-sm">{progressText(album)}</span>
						{#if album.ownerName}
							<span class="muted truncate text-sm">From {album.ownerName}</span>
						{:else if album.people > 1}
							<span class="muted text-sm"
								>Shared with {plural(album.people - 1, 'person', 'people')}</span
							>
						{/if}
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<Page title="Albums" width="wide">
	{#if data.albums.length === 0}
		<div class="mx-auto flex w-full max-w-md flex-col gap-6 py-10 sm:py-20">
			<div class="flex flex-col gap-3">
				<h1 class="page-title">Your first album</h1>
				<p class="muted text-lg leading-relaxed">
					Put the photos of a trip or a party into an album. Then swipe through them, alone or with
					the people who were there, and download the good ones.
				</p>
			</div>
			<a href={resolve('/albums/new')} class="btn self-start btn-lg btn-primary">
				<Plus class="size-5" /> Create an album
			</a>
			<p class="muted text-sm">
				If somebody shared an album with you, it appears here once you sign in with the address they
				invited: this one is {data.user?.email}.
			</p>
		</div>
	{:else}
		<div class="flex items-center justify-between gap-3">
			<h1 class="page-title">Albums</h1>
			<a href={resolve('/albums/new')} class="btn {next ? 'btn-secondary' : 'btn-primary'}">
				<Plus class="size-5" /> New album
			</a>
		</div>

		{#if next}
			<section
				aria-labelledby="next-title"
				class="grid items-center gap-5 rounded-box bg-base-200 p-4 sm:grid-cols-[minmax(0,22rem)_1fr] sm:gap-8 sm:p-5"
			>
				<a href={resolve('/albums/[id]', { id: String(next.id) })} tabindex="-1" aria-hidden="true">
					<AlbumCover photos={next.coverPhotos} />
				</a>
				<div class="flex flex-col gap-4">
					<div class="flex flex-col gap-1">
						<h2 id="next-title" class="text-xl font-bold tracking-tight break-words">
							<a
								href={resolve('/albums/[id]', { id: String(next.id) })}
								class="underline-offset-4 hover:underline">{next.name}</a
							>
						</h2>
						<p class="muted">
							{progressText(next)}{next.ownerName ? `, from ${next.ownerName}` : ''}
						</p>
					</div>
					{#if nextStarted}<SortProgress counts={next.counts} />{/if}
					<a
						href={resolve('/albums/[id]/swipe', { id: String(next.id) })}
						class="btn btn-primary sm:self-start"
						>{nextStarted ? 'Continue sorting' : 'Start sorting'}</a
					>
				</div>
			</section>
		{/if}

		{#if own.length > 0}
			<section class="flex flex-col gap-4" aria-label="Your albums">
				{#if shared.length > 0}<h2 class="section-title">Your albums</h2>{/if}
				{@render grid(own)}
			</section>
		{/if}
		{#if shared.length > 0}
			<section class="flex flex-col gap-4">
				<h2 class="section-title">Shared with you</h2>
				{@render grid(shared)}
			</section>
		{/if}
	{/if}
</Page>
