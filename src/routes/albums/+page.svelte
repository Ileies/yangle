<script lang="ts">
	import { onMount } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Plus, Users } from '@lucide/svelte';
	import Magpie from '#lib/components/Magpie.svelte';
	import Page from '#lib/components/Page.svelte';
	import PeopleDialog from '#lib/components/PeopleDialog.svelte';
	import PrintFan from '#lib/components/PrintFan.svelte';
	import SortProgress from '#lib/components/SortProgress.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import { refreshOnceSaved } from '#lib/freshness.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { albumTone, TONES } from '#lib/tones.js';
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

	let own = $derived(data.albums.filter((album) => album.ownerName === null));
	let shared = $derived(data.albums.filter((album) => album.ownerName !== null));

	function progressText(album: AlbumSummary): string {
		const total = photoCount(album);
		if (total === 0) return 'No photos yet';
		if (album.counts.undecided === total) return `${total} to sort`;
		if (album.counts.undecided > 0) return `${album.counts.undecided} of ${total} left to sort`;
		return `${album.counts.keep + album.counts.favorite} of ${total} kept`;
	}

	// The album whose people are on show.
	let peopleOf: AlbumSummary | null = $state.raw(null);

	const RATIOS = [3 / 2, 4 / 5, 3 / 2];
</script>

{#snippet shelf(albums: AlbumSummary[])}
	<ul class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-10 lg:grid-cols-4">
		{#each albums as album (album.id)}
			{@const people = album.sharedWith.length}
			<li class="@container relative">
				<a href={resolve('/albums/[id]', { id: String(album.id) })} class="block rounded-sm">
					<Wallet tone={albumTone(album.id)} photos={album.coverPhotos}>
						<span
							class="display line-clamp-2 shrink-0 sm:line-clamp-3 text-[clamp(0.9375rem,8cqw,1.5rem)] leading-[1.05] break-words hyphens-auto"
							>{album.name}</span
						>
						<span
							class={[
								'flex flex-wrap justify-between gap-x-3 text-sm leading-tight sm:text-base',
								people > 0 && 'pr-9'
							]}
						>
							<span class="font-semibold">{progressText(album)}</span>
							{#if album.ownerName}<span>From {album.ownerName}</span>{/if}
						</span>
					</Wallet>
				</a>
				<!-- Next to the link and not in it, because a link must not contain a button. The distances
				     put it on the line of the progress text, with the padding of the wallet around it. -->
				{#if people > 0}
					<button
						type="button"
						class="absolute right-[calc(6cqw-0.4375rem)] bottom-[calc(5.5cqw-0.8rem)] grid size-11 cursor-pointer place-items-center rounded-full text-ink outline-ink hover:bg-ink/12"
						aria-haspopup="dialog"
						aria-label="{album.name}: shared with {plural(people, 'person', 'people')}"
						onclick={() => (peopleOf = album)}
					>
						<span class="relative pr-2.5">
							<Users class="size-5" />
							<span
								class="absolute -top-1 left-3.5 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[0.6875rem] leading-none font-semibold text-white tabular-nums ring-2 ring-(--tone)"
								style:--tone={albumTone(album.id)}>{people}</span
							>
						</span>
					</button>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<Page title="Albums" width="wide" tone={next ? albumTone(next.id) : TONES.sky}>
	{#snippet head()}
		{#if data.albums.length === 0}
			<div class="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
				<div class="flex max-w-2xl flex-col items-start gap-6">
					<h1 class="page-title">Put your first photos in an album.</h1>
					<p class="text-lg leading-relaxed">
						Take the photos of a trip or a party. Then swipe through them, alone or with the people
						who were there, and download the good ones.
					</p>
					<a href={resolve('/albums/new')} class="btn btn-lg btn-primary">
						<Plus class="size-5" /> Create an album
					</a>
				</div>
				<Magpie class="max-lg:order-first max-lg:ml-auto max-lg:w-36 lg:w-full" />
			</div>
		{:else if next}
			<div
				class="grid items-center gap-x-10 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]"
			>
				<div class="flex flex-col items-start gap-6">
					<h1 class="page-title">
						{next.counts.undecided}
						{next.counts.undecided === 1 ? 'photo' : 'photos'}
						{nextStarted ? 'left' : 'to sort'} in
						<a
							href={resolve('/albums/[id]', { id: String(next.id) })}
							class="underline decoration-2 underline-offset-6 hover:decoration-4">{next.name}</a
						>
					</h1>
					{#if nextStarted}<div class="w-full max-w-sm">
							<SortProgress counts={next.counts} class="h-2.5" />
						</div>{/if}
					<a
						href={resolve('/albums/[id]/swipe', { id: String(next.id) })}
						class="btn btn-lg btn-primary">{nextStarted ? 'Continue sorting' : 'Start sorting'}</a
					>
				</div>
				{#if next.coverPhotos.length > 0}
					<PrintFan
						class="h-56 max-md:mt-10 max-md:-mb-20 md:-my-6 md:h-64 lg:-my-8 lg:h-84"
						prints={next.coverPhotos.map((photo, i) => ({
							src: photoUrl(photo, 'preview'),
							ratio: RATIOS[i]
						}))}
					/>
				{/if}
			</div>
		{:else}
			<div class="flex items-end justify-between gap-6">
				<h1 class="page-title">Everything is sorted.</h1>
				<Magpie class="-mb-4 w-28 shrink-0 sm:w-44" />
			</div>
		{/if}
	{/snippet}

	{#if data.albums.length === 0}
		<p class="max-w-2xl">
			If somebody shared an album with you, it appears here once you sign in with the address they
			invited. This one is <span class="font-semibold break-all">{data.user?.email}</span>.
		</p>
	{:else}
		<section class="flex flex-col gap-6" aria-labelledby="own">
			<div class="flex items-center justify-between gap-3">
				<h2 id="own" class="display text-2xl sm:text-3xl">Your albums</h2>
				<a href={resolve('/albums/new')} class="btn btn-secondary">
					<Plus class="size-5" /> New album
				</a>
			</div>
			{#if own.length > 0}
				{@render shelf(own)}
			{:else}
				<p class="muted">You have not created an album yet.</p>
			{/if}
		</section>
		{#if shared.length > 0}
			<section class="flex flex-col gap-6" aria-labelledby="shared">
				<h2 id="shared" class="display text-2xl sm:text-3xl">Shared with you</h2>
				{@render shelf(shared)}
			</section>
		{/if}
	{/if}
</Page>

{#if peopleOf}<PeopleDialog album={peopleOf} onClose={() => (peopleOf = null)} />{/if}
