<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { goto, refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Download, ImagePlus, Settings, Trash2, UserPlus, X } from '@lucide/svelte';
	import { AlbumDecisions } from '#lib/albumPhotos.svelte.js';
	import { api } from '#lib/api.js';
	import DecisionButtons from '#lib/components/DecisionButtons.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import Page from '#lib/components/Page.svelte';
	import PhotoThumb from '#lib/components/PhotoThumb.svelte';
	import PhotoViewer from '#lib/components/PhotoViewer.svelte';
	import SortProgress from '#lib/components/SortProgress.svelte';
	import { confirmAction } from '#lib/confirm.svelte.js';
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { refreshOnceSaved } from '#lib/freshness.js';
	import { nextStep } from '#lib/nextStep.js';
	import { toasts } from '#lib/toasts.svelte.js';
	import { DecisionStatus, type AlbumPhoto } from '#lib/types.js';
	import { plural } from '#lib/utils.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let id = $derived(String(data.album.id));

	const decisions = untrack(() => new AlbumDecisions(data.album.id));
	untrack(() => decisions.load(data.decisions));
	$effect(() => decisions.load(data.decisions));

	onMount(() => void refreshOnceSaved(refreshAll));

	let counts = $derived(decisions.countsFor(data.photos));
	let kept = $derived(counts.keep + counts.favorite);
	let step = $derived(
		nextStep({
			photoCount: data.photos.length,
			unsorted: counts.undecided,
			kept,
			canContribute: data.canContribute,
			together: data.together
		})
	);

	// --- filter, part of the address so that it survives a reload and can be linked to

	const FILTERS = [
		DecisionStatus.Undecided,
		DecisionStatus.Keep,
		DecisionStatus.Favorite,
		DecisionStatus.Delete
	];
	const MARK_COLOR: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: 'opacity-60',
		[DecisionStatus.Keep]: 'text-keep',
		[DecisionStatus.Favorite]: 'text-favorite',
		[DecisionStatus.Delete]: 'text-discard'
	};
	let filter = $derived(FILTERS.find((status) => status === page.url.searchParams.get('show')));
	// A favorite is a photo you keep, so it belongs to both groups.
	const inGroup = (status: DecisionStatus, group: DecisionStatus) =>
		status === group || (group === DecisionStatus.Keep && status === DecisionStatus.Favorite);
	const groupSize = (group: DecisionStatus) =>
		group === DecisionStatus.Keep ? kept : counts[group];
	let visible = $derived(
		filter ? data.photos.filter((photo) => inGroup(decisions.of(photo.id), filter)) : data.photos
	);

	function show(status: DecisionStatus | undefined): void {
		const target = status
			? resolve(`/albums/[id]?show=${status}`, { id })
			: resolve('/albums/[id]', { id });
		void goto(target, { replace: true, reset: false });
	}

	// --- viewer

	// The photos to leaf through are fixed when the viewer opens. A photo that no longer matches
	// the filter after a new decision stays where it is instead of vanishing under the finger.
	let viewerPhotos: AlbumPhoto[] = $state.raw([]);
	let openPhotoId = $derived(page.state.photoId);

	function openPhoto(photoId: number): void {
		viewerPhotos = visible;
		void goto(page.url.href, { state: { photoId }, shallow: true });
	}
	function leafTo(photoId: number): void {
		void goto(page.url.href, { state: { photoId }, shallow: true, replace: true });
	}

	// Closing the viewer leads back to the photo that was open last, not to the first one.
	let lastOpen: number | undefined;
	$effect(() => {
		const photoId = openPhotoId;
		if (photoId === undefined && lastOpen !== undefined) {
			const thumb = document.getElementById(`photo-${lastOpen}`);
			thumb?.scrollIntoView({ block: 'nearest' });
			thumb?.focus({ preventScroll: true });
		}
		lastOpen = photoId;
	});

	// --- selection

	let selecting = $state(false);
	const selected = new SvelteSet<number>();
	const LONG_PRESS_MS = 450;
	const MOVE_CANCEL_PX = 10;
	let longPress: { timer: ReturnType<typeof setTimeout>; x: number; y: number } | null = null;
	let ignoreClick = false;

	function toggle(photoId: number): void {
		if (!selected.delete(photoId)) selected.add(photoId);
	}

	function stopSelecting(): void {
		selecting = false;
		selected.clear();
	}

	function cancelLongPress(): void {
		if (longPress) clearTimeout(longPress.timer);
		longPress = null;
	}

	function onpointerdown(event: PointerEvent, photoId: number): void {
		ignoreClick = false;
		if (selecting || event.pointerType === 'mouse') return;
		longPress = {
			x: event.clientX,
			y: event.clientY,
			timer: setTimeout(() => {
				selecting = true;
				selected.add(photoId);
				ignoreClick = true;
				navigator.vibrate?.(15);
				longPress = null;
			}, LONG_PRESS_MS)
		};
	}

	function onpointermove(event: PointerEvent): void {
		if (!longPress) return;
		if (Math.hypot(event.clientX - longPress.x, event.clientY - longPress.y) > MOVE_CANCEL_PX) {
			cancelLongPress();
		}
	}

	function onclick(photoId: number): void {
		if (ignoreClick) ignoreClick = false;
		else if (selecting) toggle(photoId);
		else openPhoto(photoId);
	}

	async function decideSelected(status: DecisionStatus): Promise<void> {
		const photoIds = [...selected];
		stopSelecting();
		await decisions.set(photoIds, status);
	}

	let allSelected = $derived(visible.length > 0 && visible.every(({ id }) => selected.has(id)));
	function toggleAll(): void {
		if (allSelected) selected.clear();
		else for (const photo of visible) selected.add(photo.id);
	}

	// --- deleting, which is final and for everyone

	async function deletePhotos(photoIds: number[]): Promise<boolean> {
		const one = photoIds.length === 1;
		const confirmed = await confirmAction({
			title: one ? 'Delete this photo?' : `Delete ${photoIds.length} photos?`,
			body: `${one ? 'It is' : 'They are'} removed from the album ${data.memberCount > 1 ? 'for everyone ' : ''}and from the server. This cannot be undone.`,
			confirmLabel: one ? 'Delete photo' : `Delete ${photoIds.length} photos`,
			danger: true
		});
		if (!confirmed) return false;
		try {
			await api(`/albums/${data.album.id}/photos`, 'DELETE', photoIds);
		} catch {
			toasts.error(`${one ? 'The photo was' : 'The photos were'} not deleted. Try again.`);
			return false;
		}
		await refreshAll();
		toasts.show(`${plural(photoIds.length, 'photo')} deleted.`);
		return true;
	}

	async function deleteSelected(): Promise<void> {
		if (await deletePhotos([...selected])) stopSelecting();
	}

	async function deleteFromViewer(photo: AlbumPhoto): Promise<void> {
		if (!(await deletePhotos([photo.id]))) return;
		const index = viewerPhotos.findIndex(({ id }) => id === photo.id);
		viewerPhotos = viewerPhotos.toSpliced(index, 1);
		const neighbour = viewerPhotos[Math.min(index, viewerPhotos.length - 1)];
		if (neighbour) leafTo(neighbour.id);
		else history.back();
	}

	async function resetAll(): Promise<void> {
		const sorted = data.photos.filter(({ id }) => decisions.of(id) !== DecisionStatus.Undecided);
		await decisions.set(
			sorted.map(({ id }) => id),
			DecisionStatus.Undecided
		);
	}

	const listNames = new Intl.ListFormat('en', { type: 'conjunction' });
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && selecting && stopSelecting()} />

{#snippet barActions()}
	{#if data.isOwner}
		<a href={resolve('/albums/[id]/settings', { id })} class="btn btn-ghost">
			<Settings class="size-5" />
			<span class="max-sm:sr-only">Settings</span>
		</a>
	{/if}
{/snippet}

<Page
	title={data.album.name}
	back={{ href: resolve('/albums'), label: 'Albums' }}
	width="wide"
	actions={barActions}
>
	<div class="grid gap-6 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-start lg:gap-10">
		<div class="flex flex-col gap-5">
			<div class="flex flex-col gap-1.5">
				<h1 class="page-title">{data.album.name}</h1>
				<p class="muted">
					{data.photos.length === 0
						? 'No photos yet'
						: plural(data.photos.length, 'photo')}{#if !data.isOwner}, shared by {data.ownerName}{:else if data.memberCount > 1},
						shared with {plural(data.memberCount - 1, 'person', 'people')}{/if}
				</p>
			</div>
			<!-- On a phone the icons go above the words, so that three of them fit next to each other. -->
			<div
				class="flex gap-2 max-sm:*:h-auto max-sm:*:min-w-0 max-sm:*:flex-1 max-sm:*:flex-col max-sm:*:gap-1 max-sm:*:px-2 max-sm:*:py-2.5"
			>
				{#if data.canContribute && step.kind !== 'add-photos'}
					<a href={resolve('/albums/[id]/upload', { id })} class="btn btn-secondary">
						<ImagePlus class="size-5" /> Add photos
					</a>
				{/if}
				{#if data.isOwner}
					<a href={resolve('/albums/[id]/settings', { id })} class="btn btn-secondary">
						<UserPlus class="size-5" /> Share
					</a>
				{/if}
				{#if kept > 0 && step.kind !== 'download'}
					<a href={resolve('/albums/[id]/download', { id })} class="btn btn-secondary">
						<Download class="size-5" /> Download
					</a>
				{/if}
			</div>
		</div>

		<!-- The one thing to do next. It changes with the album, from adding photos to the download. -->
		<section class="flex flex-col gap-4 rounded-box bg-base-200 p-5" aria-label="Next step">
			{#if step.kind === 'add-photos'}
				<p class="section-title">Start by adding photos.</p>
				<a href={resolve('/albums/[id]/upload', { id })} class="btn btn-primary">
					<ImagePlus class="size-5" /> Add photos
				</a>
			{:else if step.kind === 'wait-for-photos'}
				<p class="section-title">Nothing to sort yet.</p>
				<p class="muted">Once {data.ownerName} or someone else adds photos, they appear here.</p>
			{:else if step.kind === 'sort'}
				<p class="section-title">
					{step.started
						? `${step.left} of ${data.photos.length} photos left to sort`
						: `${plural(step.left, 'photo')} to sort`}
				</p>
				{#if step.started}<SortProgress {counts} />{/if}
				<a href={resolve('/albums/[id]/swipe', { id })} class="btn btn-primary">
					{step.started ? 'Continue sorting' : 'Start sorting'}
				</a>
			{:else if step.kind === 'resolve'}
				<p class="section-title">
					You disagree on {plural(step.conflicts, 'photo')}.
				</p>
				<p class="muted">Decide on them together. The result then counts for everyone.</p>
				<a href={resolve('/albums/[id]/resolve', { id })} class="btn btn-primary">Decide together</a
				>
			{:else if step.kind === 'wait-for-others'}
				<p class="section-title">You are done.</p>
				<p class="muted">
					{listNames.format(step.names)}
					{step.names.length === 1 ? 'is' : 'are'} still sorting. Photos you disagree on appear here as
					soon as everyone has decided.
				</p>
			{:else if step.kind === 'download'}
				<p class="section-title">All sorted, {plural(step.photos, 'photo')} kept.</p>
				<SortProgress {counts} />
				<a href={resolve('/albums/[id]/download', { id })} class="btn btn-primary">
					<Download class="size-5" /> Download {plural(step.photos, 'photo')}
				</a>
			{:else}
				<p class="section-title">All sorted, nothing kept.</p>
				<p class="muted">Tap a photo below to change your mind.</p>
			{/if}
		</section>
	</div>

	{#if data.photos.length > 0}
		<section class="flex flex-col gap-3" aria-label="Photos">
			<div
				class="sticky z-20 -mx-4 flex items-center gap-2 bg-base-100/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6"
				style="top: calc(env(safe-area-inset-top) + 3.5rem)"
			>
				{#if selecting}
					<p class="grow font-semibold" aria-live="polite">
						{selected.size === 0 ? 'Tap photos to select' : `${selected.size} selected`}
					</p>
					<button type="button" class="btn btn-ghost" onclick={toggleAll}>
						{allSelected ? 'Select none' : 'Select all'}
					</button>
					<button
						type="button"
						class="btn btn-square btn-ghost"
						aria-label="Stop selecting"
						onclick={stopSelecting}><X class="size-5" /></button
					>
				{:else}
					<div
						class="flex grow gap-1 overflow-x-auto [scrollbar-width:none]"
						role="group"
						aria-label="Show"
					>
						<button
							type="button"
							class="btn shrink-0 px-3 sm:px-3.5 {filter ? 'btn-ghost' : 'btn-secondary'}"
							aria-pressed={!filter}
							onclick={() => show(undefined)}>All</button
						>
						{#each FILTERS as status (status)}
							{#if groupSize(status) > 0 || filter === status}
								<!-- A phone has no room for all the words. The marks are the ones on the photos. -->
								<button
									type="button"
									class="btn shrink-0 gap-1.5 px-2.5 sm:px-3.5 {filter === status
										? 'btn-secondary'
										: 'btn-ghost'}"
									aria-pressed={filter === status}
									onclick={() => show(status)}
									{@attach (chip) => {
										// Its word may push the chosen group out of a narrow row.
										const row = chip.parentElement;
										if (filter !== status || !row) return;
										row.scrollLeft =
											chip.offsetLeft + chip.offsetWidth - row.offsetLeft - row.clientWidth;
									}}
								>
									<Mark {status} filled class="size-4 {MARK_COLOR[status]}" />
									<span class={filter === status ? '' : 'max-sm:sr-only'}
										>{DECISION_WORDS[status].group}</span
									>
									<span class="muted font-normal">{groupSize(status)}</span>
								</button>
							{/if}
						{/each}
					</div>
					<button
						type="button"
						class="btn -mr-3 shrink-0 px-3 btn-ghost"
						onclick={() => (selecting = true)}>Select</button
					>
				{/if}
			</div>

			{#if visible.length > 0}
				<ul
					class="grid grid-cols-3 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] sm:gap-2"
				>
					{#each visible as photo (photo.id)}
						<li>
							<button
								type="button"
								id="photo-{photo.id}"
								class="block w-full scroll-mt-36 scroll-mb-6 touch-manipulation rounded-md select-none [-webkit-touch-callout:none]"
								aria-pressed={selecting ? selected.has(photo.id) : undefined}
								onpointerdown={(event) => onpointerdown(event, photo.id)}
								{onpointermove}
								onpointerup={cancelLongPress}
								onpointerleave={cancelLongPress}
								onpointercancel={cancelLongPress}
								oncontextmenu={(event) => ignoreClick && event.preventDefault()}
								onclick={() => onclick(photo.id)}
							>
								<PhotoThumb
									{photo}
									status={decisions.of(photo.id)}
									selected={selected.has(photo.id)}
								/>
							</button>
						</li>
					{/each}
				</ul>
			{:else if filter}
				<p class="muted py-8 text-center">
					No photo is {filter === DecisionStatus.Favorite
						? 'a favorite'
						: DECISION_WORDS[filter].group.toLowerCase()} any more.
					<button type="button" class="link" onclick={() => show(undefined)}>Show all photos</button
					>
				</p>
			{/if}
		</section>

		{#if counts.undecided < data.photos.length && !selecting}
			<div class="flex flex-col items-start gap-1 border-t border-base-300 pt-6">
				<p class="muted text-sm">Want to start over? This only affects your own decisions.</p>
				<button type="button" class="btn -ml-4 btn-ghost" onclick={resetAll}
					>Reset all my decisions</button
				>
			</div>
		{/if}
	{/if}
</Page>

{#if selecting}
	<div
		class="fixed inset-x-0 bottom-0 z-30 border-t border-base-300 bg-base-100"
		style="padding-bottom: env(safe-area-inset-bottom)"
	>
		<div class="mx-auto flex max-w-lg items-start justify-center gap-5 px-4 pt-3 pb-3">
			<DecisionButtons compact disabled={selected.size === 0} onDecide={decideSelected} />
			{#if data.canContribute}
				<span class="mx-1 h-12 w-px bg-base-300"></span>
				<button
					type="button"
					class="flex touch-manipulation flex-col items-center gap-1.5 text-xs font-semibold disabled:opacity-50"
					disabled={selected.size === 0}
					onclick={deleteSelected}
				>
					<span class="grid size-12 place-items-center rounded-full border border-base-300">
						<Trash2 class="size-5" />
					</span>
					Delete
				</button>
			{/if}
		</div>
	</div>
	<div class="h-28"></div>
{/if}

{#if openPhotoId !== undefined && viewerPhotos.length > 0}
	<PhotoViewer
		photos={viewerPhotos}
		photoId={openPhotoId}
		statusOf={(photoId) => decisions.of(photoId)}
		onLeafTo={leafTo}
		onClose={() => history.back()}
		onDecide={(photoId, status) =>
			decisions.set(
				[photoId],
				decisions.of(photoId) === status ? DecisionStatus.Undecided : status
			)}
		onDelete={data.canContribute ? deleteFromViewer : undefined}
	/>
{/if}
