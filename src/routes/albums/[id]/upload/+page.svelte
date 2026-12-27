<script lang="ts">
	import { untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ImagePlus } from '@lucide/svelte';
	import Page from '#lib/components/Page.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import { toasts } from '#lib/toasts.svelte.js';
	import { albumTone, toneBehind } from '#lib/tones.js';
	import { formatBytes, plural } from '#lib/utils.js';
	import { UploadSession, type NameConflict } from '#lib/uploadSession.svelte.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let id = $derived(String(data.album.id));
	let tone = $derived(albumTone(data.album.id));
	const upload = untrack(() => new UploadSession(data.album.id, data.heicSupported));

	// Something below the coloured area that needs attention.
	let questions = $derived(
		upload.problems.length > 0 || (upload.conflicts.length > 0 && !upload.busy)
	);

	let percent = $derived.by(() => {
		if (upload.phase === 'checking') {
			return upload.total ? (upload.handled / upload.total) * 100 : 0;
		}
		return upload.totalBytes ? (upload.sentBytes / upload.totalBytes) * 100 : 100;
	});

	function onchange(event: Event & { currentTarget: HTMLInputElement }): void {
		const files = [...(event.currentTarget.files ?? [])];
		// Allows choosing the same files again, for example after a failed attempt.
		event.currentTarget.value = '';
		void upload.start(files);
	}

	// --- dropping files anywhere on the page

	let dragDepth = $state(0);
	const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

	function ondrop(event: DragEvent): void {
		dragDepth = 0;
		if (!carriesFiles(event)) return;
		event.preventDefault();
		void upload.start([...event.dataTransfer!.files]);
	}

	// --- leaving ends the upload, so ask first

	beforeNavigate((navigation) => {
		if (!upload.busy) return;
		if (navigation.type === 'leave') navigation.cancel();
		else if (confirm('The upload is still running. Leave and stop it?')) upload.stop();
		else navigation.cancel();
	});

	async function resolveConflict(conflict: NameConflict, keepName: string): Promise<void> {
		try {
			await upload.resolveConflict(conflict, keepName);
		} catch {
			toasts.error('The name was not saved. Try again.');
		}
	}

	async function keepAllNames(): Promise<void> {
		for (const conflict of upload.conflicts) await resolveConflict(conflict, conflict.existingName);
	}
</script>

<svelte:window
	ondragenter={(event) => carriesFiles(event) && dragDepth++}
	ondragleave={(event) => carriesFiles(event) && dragDepth--}
	ondragover={(event) => carriesFiles(event) && event.preventDefault()}
	{ondrop}
/>

{#snippet chooser(label: string, className: string)}
	<label class="btn {className} focus-within:outline-2 focus-within:outline-offset-2">
		<ImagePlus class="size-5" />
		{label}
		<input type="file" accept="image/*" multiple class="sr-only" {onchange} />
	</label>
{/snippet}

{#snippet wallet()}
	<div
		aria-hidden="true"
		class="w-full max-w-60 rotate-2 transition-[scale] duration-200 max-md:mx-auto md:max-w-none {questions
			? 'max-md:hidden'
			: ''}"
		class:scale-108={dragDepth > 0}
	>
		<Wallet {tone}>
			<span class="display line-clamp-3 text-[clamp(1rem,8cqw,1.625rem)] break-words hyphens-auto"
				>{data.album.name}</span
			>
		</Wallet>
	</div>
{/snippet}

<Page
	title="Add photos"
	tone={toneBehind(tone)}
	fill={!questions}
	back={{ href: resolve('/albums/[id]', { id }), label: data.album.name }}
>
	{#snippet head()}
		<div
			class="grid items-center gap-x-16 gap-y-12 {upload.busy
				? ''
				: 'md:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]'}"
		>
			{#if upload.busy}
				<section class="flex w-full flex-col gap-6" aria-live="polite">
					<h1 class="page-title">
						{#if upload.phase === 'checking'}
							Checking {plural(upload.total, 'photo')}
						{:else if upload.phase === 'uploading'}
							{upload.handled} of {plural(upload.total, 'photo')} uploaded
						{:else}
							Looking for similar photos
						{/if}
					</h1>
					<progress
						class="progress h-5 w-full rounded-xs bg-white"
						aria-label="Progress"
						value={upload.phase === 'finishing' ? undefined : percent}
						max="100"
					></progress>
					<div class="flex flex-wrap items-center justify-between gap-3">
						<p class="text-lg">
							{#if upload.phase === 'checking'}
								Photos that are already in the album are not uploaded again.
							{:else if upload.phase === 'uploading'}
								{formatBytes(upload.sentBytes)} of {formatBytes(upload.totalBytes)}. Keep this page
								open until it is done.
							{:else}
								Almost done.
							{/if}
						</p>
						{#if upload.phase !== 'finishing'}
							<button type="button" class="btn btn-secondary" onclick={() => upload.stop()}
								>Stop</button
							>
						{/if}
					</div>
				</section>
			{:else if upload.phase === 'done'}
				<section class="flex flex-col items-start gap-6" aria-live="polite">
					<h1 class="page-title">
						{#if upload.added > 0}
							{plural(upload.added, 'new photo')} in the album{upload.stopped
								? ', then you stopped'
								: ''}.
						{:else if upload.stopped}
							You stopped before anything was uploaded.
						{:else}
							Nothing new was added.
						{/if}
					</h1>
					{#if upload.alreadyThere > 0 || upload.notPhotos > 0 || upload.similarGroups > 0}
						<div class="flex max-w-xl flex-col gap-1 text-lg">
							{#if upload.alreadyThere > 0}
								<p>{plural(upload.alreadyThere, 'photo was', 'photos were')} there already.</p>
							{/if}
							{#if upload.notPhotos > 0}
								<p>{plural(upload.notPhotos, 'file is', 'files are')} not a photo.</p>
							{/if}
							{#if upload.similarGroups > 0}
								<p>
									Some photos look almost the same. You compare those first, before the swiping
									starts.
								</p>
							{/if}
						</div>
					{/if}
					<div class="flex flex-wrap gap-2.5">
						{#if upload.added > 0}
							<a href={resolve('/albums/[id]/swipe', { id })} class="btn btn-lg btn-primary"
								>Start sorting</a
							>
						{/if}
						{@render chooser(
							'Add more',
							upload.added > 0 ? 'btn-lg btn-secondary' : 'btn-lg btn-primary'
						)}
						<a href={resolve('/albums/[id]', { id })} class="btn btn-ghost btn-lg"
							>Go to the album</a
						>
					</div>
				</section>
				{@render wallet()}
			{:else}
				<div class="flex flex-col items-start gap-6">
					<h1 class="page-title">
						{dragDepth > 0 ? 'Let go to add them.' : 'Which photos go in?'}
					</h1>
					{#if upload.error}<p role="alert" class="text-lg font-semibold">{upload.error}</p>{/if}
					<div class="flex flex-wrap items-center gap-2.5">
						{@render chooser('Choose photos', 'btn-primary btn-lg')}
						<label
							class="btn hidden btn-lg btn-secondary focus-within:outline-2 focus-within:outline-offset-2 pointer-fine:inline-flex"
						>
							Choose a folder
							<input type="file" multiple webkitdirectory class="sr-only" {onchange} />
						</label>
					</div>
					<div class="flex max-w-xl flex-col gap-3 leading-relaxed">
						<p>
							<span class="hidden pointer-fine:inline">Or drop them anywhere on this page.</span>
							JPEG, PNG{data.heicSupported ? ', WebP and HEIC' : ' and WebP'} work, and the originals
							stay unchanged.
						</p>
						<p>
							Everyone in the album can see the photos, including the time and place saved in them.
						</p>
					</div>
				</div>
				{@render wallet()}
			{/if}
		</div>
	{/snippet}

	{#if upload.problems.length > 0}
		<section class="flex flex-col gap-3">
			<h2 class="section-title">
				{plural(upload.problems.length, 'photo')} could not be added
			</h2>
			<ul class="flex flex-col divide-y divide-base-300 border-y border-base-300">
				{#each upload.problems as problem, i (i)}
					<li class="flex flex-col py-2.5">
						<span class="font-medium break-all">{problem.name}</span>
						<span class="muted text-sm">{problem.reason}</span>
					</li>
				{/each}
			</ul>
			{#if upload.retryable.length > 0 && !upload.busy}
				<button
					type="button"
					class="btn self-start btn-secondary"
					onclick={() => void upload.start(upload.retryable)}
					>Try {plural(upload.retryable.length, 'photo')} again</button
				>
			{/if}
		</section>
	{/if}

	{#if upload.conflicts.length > 0 && !upload.busy}
		<section class="flex flex-col gap-3">
			<h2 class="section-title">Same photo, different name</h2>
			<p class="muted">
				{plural(upload.conflicts.length, 'photo is', 'photos are')} already in the album under another
				name. Which name should {upload.conflicts.length === 1 ? 'it' : 'they'} have?
			</p>
			{#if upload.conflicts.length > 1}
				<button type="button" class="btn self-start btn-secondary" onclick={keepAllNames}
					>Keep all names as they are</button
				>
			{/if}
			<ul class="flex flex-col divide-y divide-base-300 border-y border-base-300">
				{#each upload.conflicts as conflict (conflict.photoId)}
					<li class="grid grid-cols-2 gap-2 py-3">
						{#each [{ name: conflict.existingName, hint: 'Name in the album' }, { name: conflict.newName, hint: 'New name' }] as option (option.hint)}
							<button
								type="button"
								class="btn h-auto min-w-0 flex-col items-start gap-0 py-2 text-left btn-secondary"
								onclick={() => resolveConflict(conflict, option.name)}
							>
								<span class="muted text-xs font-normal">{option.hint}</span>
								<span class="w-full break-all">{option.name}</span>
							</button>
						{/each}
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</Page>
