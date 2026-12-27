<script lang="ts">
	import { resolve } from '$app/paths';
	import { Download } from '@lucide/svelte';
	import Page from '#lib/components/Page.svelte';
	import PhotoThumb from '#lib/components/PhotoThumb.svelte';
	import WeChatDownloadNotice from '#lib/components/WeChatDownloadNotice.svelte';
	import { albumTone } from '#lib/tones.js';
	import { DecisionStatus } from '#lib/types.js';
	import { formatBytes, plural, sheetRatio } from '#lib/utils.js';
	import { guardWeChatDownload } from '#lib/wechat.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let wechatDialog: HTMLDialogElement | undefined = $state();

	let id = $derived(String(data.album.id));
	let kept = $derived(data.entries.filter((e) => e.decision !== DecisionStatus.Undecided));
	let unsorted = $derived(data.entries.length - kept.length);
	let bytes = $derived(kept.reduce((sum, entry) => sum + entry.fileSize, 0));
	let fresh = $derived(kept.filter((entry) => entry.badge === 'new').length);
	let downloadedBefore = $derived(fresh < kept.length);

	// Only offer a choice when it changes something: HEIC/HEIF photos carry a JPEG rendition.
	let heicCount = $derived(kept.filter((entry) => entry.hasCompatible).length);
	let format: 'original' | 'compatible' = $state('original');
	const FORMATS = [
		{
			value: 'original',
			label: 'Keep HEIC',
			hint: 'The untouched files. Best for Apple devices.'
		},
		{
			value: 'compatible',
			label: 'Convert to JPEG',
			hint: 'Opens everywhere, also on Windows and Android.'
		}
	];

	// The server packs the whole ZIP before the browser hears anything, so say that it started.
	let requested = $state(false);
</script>

<Page
	title="Download"
	width="wide"
	tone={albumTone(data.album.id)}
	back={{ href: resolve('/albums/[id]', { id }), label: data.album.name }}
>
	{#snippet head()}
		{#if kept.length === 0}
			<div class="flex max-w-2xl flex-col items-start gap-6">
				<h1 class="page-title">Nothing to download yet.</h1>
				<p class="text-lg leading-relaxed">
					The download contains the photos you kept or marked as favorites.
				</p>
				<a
					href={unsorted > 0
						? resolve('/albums/[id]/swipe', { id })
						: resolve('/albums/[id]', { id })}
					class="btn btn-lg btn-primary"
					>{unsorted > 0 ? `Sort ${plural(unsorted, 'photo')}` : 'Back to the album'}</a
				>
			</div>
		{:else}
			<div class="flex flex-col items-start gap-7">
				<div class="flex flex-col gap-3">
					<h1 class="page-title">
						{plural(kept.length, 'photo')}, {formatBytes(bytes)}
					</h1>
					<p class="max-w-2xl text-lg leading-relaxed">
						All the originals in one ZIP file.
						{#if downloadedBefore}
							{fresh === 0
								? 'You have downloaded all of them before.'
								: `${fresh} ${fresh === 1 ? 'is' : 'are'} new since your last download.`}
						{/if}
						{#if unsorted > 0}
							{plural(unsorted, 'photo is', 'photos are')} not sorted yet and therefore not included.
							<a href={resolve('/albums/[id]/swipe', { id })} class="link font-semibold"
								>Sort them first</a
							>
						{/if}
					</p>
				</div>

				{#if heicCount > 0}
					<fieldset class="flex flex-col gap-3">
						<legend class="mb-3 font-semibold">
							{plural(heicCount, 'photo is', 'photos are')} in Apple's HEIC format
						</legend>
						{#each FORMATS as option (option.value)}
							<label class="flex cursor-pointer items-start gap-3">
								<input
									type="radio"
									name="format"
									value={option.value}
									class="radio mt-0.5 radio-sm"
									bind:group={format}
								/>
								<span>
									<span class="font-semibold">{option.label}.</span>
									{option.hint}
								</span>
							</label>
						{/each}
					</fieldset>
				{/if}

				<div class="flex flex-col gap-3">
					<a
						href={resolve(`/albums/[id]/download/zip?format=${format}`, { id })}
						data-sveltekit-reload
						data-sveltekit-preload-data="false"
						class="btn self-start btn-lg btn-primary"
						onclick={(event) => {
							if (!guardWeChatDownload(event, wechatDialog)) requested = true;
						}}
					>
						<Download class="size-5" /> Download ZIP
					</a>
					{#if requested}
						<p role="status">
							Your ZIP is being packed. The download starts by itself, for a large album that can
							take a minute.
						</p>
					{/if}
				</div>
			</div>
		{/if}
	{/snippet}

	{#if kept.length > 0}
		<ul
			class="sheet [--row:6rem] sm:[--gap:0.5rem] sm:[--row:9rem]"
			aria-label="Photos in this download"
		>
			{#each kept as entry (entry.photo.id)}
				<li class="relative" style:--ratio={sheetRatio(entry.photo)}>
					<PhotoThumb
						photo={entry.photo}
						status={entry.decision === DecisionStatus.Favorite
							? DecisionStatus.Favorite
							: undefined}
					/>
					{#if downloadedBefore && entry.badge === 'new'}
						<span
							class="absolute top-1.5 left-1.5 rounded-full bg-white px-2 py-0.5 text-sm font-semibold text-ink"
							>New</span
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	<WeChatDownloadNotice bind:dialogEl={wechatDialog} />
</Page>
