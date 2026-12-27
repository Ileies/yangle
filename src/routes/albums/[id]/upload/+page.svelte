<script lang="ts">
	import { untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ImagePlus } from '@lucide/svelte';
	import Page from '#lib/components/Page.svelte';
	import { toasts } from '#lib/toasts.svelte.js';
	import { formatBytes, plural } from '#lib/utils.js';
	import { UploadSession, type NameConflict } from '#lib/uploadSession.svelte.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let id = $derived(String(data.album.id));
	const upload = untrack(() => new UploadSession(data.album.id, data.heicSupported));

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

<Page title="Add photos" back={{ href: resolve('/albums/[id]', { id }), label: data.album.name }}>
	<h1 class="page-title">
		{upload.busy ? 'Adding photos' : upload.phase === 'done' ? 'Photos added' : 'Add photos'}
	</h1>

	{#if upload.busy}
		<section class="flex flex-col gap-4 rounded-box bg-base-200 p-5" aria-live="polite">
			<div class="flex flex-col gap-1">
				<p class="section-title">
					{#if upload.phase === 'checking'}
						Checking {plural(upload.total, 'photo')}
					{:else if upload.phase === 'uploading'}
						{upload.handled} of {plural(upload.total, 'photo')} uploaded
					{:else}
						Looking for similar photos
					{/if}
				</p>
				<p class="muted">
					{#if upload.phase === 'checking'}
						Photos that are already in the album are not uploaded again.
					{:else if upload.phase === 'uploading'}
						{formatBytes(upload.sentBytes)} of {formatBytes(upload.totalBytes)}
					{:else}
						Almost done.
					{/if}
				</p>
			</div>
			<progress
				class="progress w-full progress-accent"
				aria-label="Progress"
				value={upload.phase === 'finishing' ? undefined : percent}
				max="100"
			></progress>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="muted text-sm">Keep this page open until it is done.</p>
				{#if upload.phase !== 'finishing'}
					<button type="button" class="btn btn-ghost btn-sm" onclick={() => upload.stop()}
						>Stop</button
					>
				{/if}
			</div>
		</section>
	{:else if upload.phase === 'done'}
		<section class="flex flex-col gap-5 rounded-box bg-base-200 p-5" aria-live="polite">
			<div class="flex flex-col gap-1.5">
				<p class="section-title">
					{#if upload.added > 0}
						{plural(upload.added, 'new photo')} in the album{upload.stopped
							? ', then you stopped'
							: ''}.
					{:else if upload.stopped}
						You stopped before anything was uploaded.
					{:else}
						Nothing new was added.
					{/if}
				</p>
				{#if upload.alreadyThere > 0}
					<p class="muted">
						{plural(upload.alreadyThere, 'photo was', 'photos were')} there already.
					</p>
				{/if}
				{#if upload.notPhotos > 0}
					<p class="muted">{plural(upload.notPhotos, 'file is', 'files are')} not a photo.</p>
				{/if}
				{#if upload.similarGroups > 0}
					<p class="muted">
						Some photos look almost the same. You compare those first, before the swiping starts.
					</p>
				{/if}
			</div>
			<div class="flex flex-wrap gap-2">
				{#if upload.added > 0}
					<a href={resolve('/albums/[id]/swipe', { id })} class="btn btn-primary">Start sorting</a>
				{/if}
				{@render chooser('Add more', upload.added > 0 ? 'btn-secondary' : 'btn-primary')}
				<a href={resolve('/albums/[id]', { id })} class="btn btn-ghost">Go to the album</a>
			</div>
		</section>
	{:else}
		<section
			class="flex flex-col items-center gap-5 rounded-box border-2 border-dashed px-5 py-10 text-center sm:py-16 {dragDepth >
			0
				? 'border-accent bg-accent/10'
				: 'border-base-300'}"
		>
			{@render chooser('Choose photos', 'btn-primary btn-lg')}
			<div class="hidden flex-col items-center gap-1 pointer-fine:flex">
				<p class="muted">or drop them anywhere on this page</p>
				<label
					class="link muted rounded-sm focus-within:outline-2 focus-within:outline-offset-2 hover:text-base-content"
				>
					Choose a whole folder
					<input type="file" multiple webkitdirectory class="sr-only" {onchange} />
				</label>
			</div>
			<p class="muted text-sm">
				JPEG, PNG{data.heicSupported ? ', WebP and HEIC' : ' and WebP'}. The originals stay
				unchanged.
			</p>
		</section>
		<p class="muted text-sm">
			Everyone in the album can see the photos, including the time and place saved in them.
		</p>
	{/if}

	{#if upload.error}<p role="alert" class="text-error">{upload.error}</p>{/if}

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
