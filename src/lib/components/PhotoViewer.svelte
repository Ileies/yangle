<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { ChevronLeft, ChevronRight, Download, Info, Trash2, X } from '@lucide/svelte';
	import { DOUBLE_TAP_SCALE, ZOOM_MAX_SCALE } from '#lib/constants.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import type { AlbumPhoto, DecisionStatus } from '#lib/types.js';
	import { clamp, formatBytes } from '#lib/utils.js';
	import { guardWeChatDownload } from '#lib/wechat.js';
	import {
		clampPan,
		containSize,
		NO_ZOOM,
		zoomAround,
		type Point,
		type Transform
	} from '#lib/zoom.js';
	import Avatar from './Avatar.svelte';
	import DecisionButtons from './DecisionButtons.svelte';
	import WeChatDownloadNotice from './WeChatDownloadNotice.svelte';

	// One photo of the album, full screen. Leafing through doesn't decide anything here, that is
	// what the buttons are for.
	let {
		photos,
		photoId,
		statusOf,
		onLeafTo,
		onClose,
		onDecide,
		onDelete
	}: {
		photos: AlbumPhoto[];
		photoId: number;
		statusOf: (photoId: number) => DecisionStatus;
		onLeafTo: (photoId: number) => void;
		onClose: () => void;
		onDecide: (photoId: number, status: DecisionStatus) => void;
		onDelete?: (photo: AlbumPhoto) => void;
	} = $props();

	const LEAF_PX = 60;
	const CLOSE_PX = 110;
	const LEAF_MS = 220;

	let dialog: HTMLDialogElement;
	let wechatDialog: HTMLDialogElement | undefined = $state();
	let area: HTMLDivElement | undefined = $state();
	let showInfo = $state(false);

	// Ahead of `photoId` for a moment after leafing, until the page's history entry has followed.
	let currentId = $derived(photoId);

	let index = $derived(
		Math.max(
			0,
			photos.findIndex((photo) => photo.id === currentId)
		)
	);
	let photo = $derived(photos[index]);
	let previous = $derived(photos[index - 1]);
	let next = $derived(photos[index + 1]);

	let zoom: Transform = $state.raw(NO_ZOOM);
	// How far the row of photos is pulled sideways, and the photo down towards closing.
	let pull: Point = $state.raw({ x: 0, y: 0 });
	let touching = $state(false);
	// -1 or 1 while the row glides on to the neighbour.
	let gliding = $state(0);
	let animated = $state(false);

	onMount(() => {
		dialog.showModal();
		return () => dialog.close();
	});

	function leaf(direction: -1 | 1): void {
		const target = direction === 1 ? next : previous;
		if (!target || gliding) return;
		zoom = NO_ZOOM;
		animated = true;
		gliding = direction;
		setTimeout(() => {
			// All at once: the neighbour becomes the photo in the middle without anything moving.
			animated = false;
			gliding = 0;
			currentId = target.id;
			pull = { x: 0, y: 0 };
			onLeafTo(target.id);
		}, LEAF_MS);
	}

	function onkeydown(event: KeyboardEvent): void {
		if (event.key === 'ArrowLeft') leaf(-1);
		else if (event.key === 'ArrowRight') leaf(1);
		else return;
		event.preventDefault();
	}

	// --- zooming

	const viewport = () => ({ width: area!.clientWidth, height: area!.clientHeight });

	function fromCentre(clientX: number, clientY: number): Point {
		const rect = area!.getBoundingClientRect();
		return {
			x: clientX - rect.left - rect.width / 2,
			y: clientY - rect.top - rect.height / 2
		};
	}

	function insideEdges(transform: Transform): Transform {
		return clampPan(transform, containSize(photo, viewport()), viewport());
	}

	function zoomTo(scale: number, point: Point): void {
		const limited = clamp(scale, 1, ZOOM_MAX_SCALE);
		zoom = limited === 1 ? NO_ZOOM : insideEdges(zoomAround(zoom, point, limited));
	}

	function onwheel(event: WheelEvent): void {
		event.preventDefault();
		zoomTo(zoom.scale * (1 - event.deltaY * 0.0025), fromCentre(event.clientX, event.clientY));
	}

	// --- touch and mouse: one finger leafs, closes or pans, two fingers zoom

	const pointers = new SvelteMap<number, Point>();
	let start: { at: Point; zoom: Transform; distance: number } | null = null;
	let axis: 'x' | 'y' | null = null;
	let lastTap = { at: 0, x: 0, y: 0 };

	function middle(): { at: Point; distance: number } {
		const [a, b = a] = [...pointers.values()];
		return {
			at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
			distance: Math.hypot(a.x - b.x, a.y - b.y)
		};
	}

	function begin(): void {
		start = pointers.size > 0 ? { ...middle(), zoom } : null;
		axis = null;
	}

	function onpointerdown(event: PointerEvent): void {
		if (gliding || pointers.size === 2 || (event.pointerType === 'mouse' && event.button !== 0)) {
			return;
		}
		area!.setPointerCapture(event.pointerId);
		pointers.set(event.pointerId, fromCentre(event.clientX, event.clientY));
		touching = true;
		animated = false;
		if (pointers.size === 2) pull = { x: 0, y: 0 };
		begin();
	}

	function onpointermove(event: PointerEvent): void {
		if (!pointers.has(event.pointerId) || !start) return;
		pointers.set(event.pointerId, fromCentre(event.clientX, event.clientY));
		const { at, distance } = middle();
		const moved = { x: at.x - start.at.x, y: at.y - start.at.y };

		if (pointers.size === 2) {
			const scale = clamp(
				(start.zoom.scale * distance) / start.distance,
				0.8,
				ZOOM_MAX_SCALE * 1.15
			);
			const target = zoomAround(start.zoom, start.at, scale);
			zoom = { scale, x: target.x + moved.x, y: target.y + moved.y };
		} else if (zoom.scale > 1) {
			zoom = insideEdges({
				scale: zoom.scale,
				x: start.zoom.x + moved.x,
				y: start.zoom.y + moved.y
			});
		} else {
			if (!axis && Math.hypot(moved.x, moved.y) > 8) {
				axis = Math.abs(moved.x) >= Math.abs(moved.y) ? 'x' : 'y';
			}
			if (axis === 'x') {
				// Resists where there is nothing more to come.
				const open = moved.x < 0 ? next : previous;
				pull = { x: open ? moved.x : moved.x * 0.25, y: 0 };
			} else if (axis === 'y') {
				pull = { x: 0, y: Math.max(0, moved.y) };
			}
		}
	}

	function onpointerup(event: PointerEvent): void {
		if (!pointers.delete(event.pointerId)) return;
		if (pointers.size > 0) {
			// One finger of a pinch is still down: it goes on panning from where it is.
			begin();
			return;
		}
		touching = false;
		start = null;

		if (zoom.scale > 1) {
			zoom =
				zoom.scale < 1.05
					? NO_ZOOM
					: insideEdges({ ...zoom, scale: Math.min(zoom.scale, ZOOM_MAX_SCALE) });
		} else {
			zoom = NO_ZOOM;
		}

		if (axis === 'x' && Math.abs(pull.x) > LEAF_PX && (pull.x < 0 ? next : previous)) {
			leaf(pull.x < 0 ? 1 : -1);
			return;
		}
		if (axis === 'y' && pull.y > CLOSE_PX && event.type !== 'pointercancel') {
			onClose();
			return;
		}
		animated = true;
		pull = { x: 0, y: 0 };

		if (!axis && event.type === 'pointerup') {
			const now = performance.now();
			const point = fromCentre(event.clientX, event.clientY);
			const isDouble =
				now - lastTap.at < 300 && Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 30;
			lastTap = isDouble ? { at: 0, x: 0, y: 0 } : { at: now, ...point };
			if (isDouble) zoomTo(zoom.scale > 1 ? 1 : DOUBLE_TAP_SCALE, point);
		}
	}

	const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' });
</script>

<dialog
	bind:this={dialog}
	data-theme="dark"
	aria-label={photo.displayName}
	class="m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-base-100 text-base-content"
	style="padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"
	oncancel={(event) => {
		event.preventDefault();
		if (zoom.scale > 1) zoom = NO_ZOOM;
		else onClose();
	}}
	{onkeydown}
>
	<div class="flex h-full flex-col">
		<div class="flex h-14 shrink-0 items-center gap-1 px-2">
			<button type="button" class="btn btn-square btn-ghost" aria-label="Close" onclick={onClose}>
				<X class="size-6" />
			</button>
			<p class="min-w-0 grow text-center text-sm font-semibold" aria-live="polite">
				<span class="sr-only">Photo </span>{index + 1} of {photos.length}
			</p>
			<button
				type="button"
				class="btn btn-square {showInfo ? 'btn-secondary' : 'btn-ghost'}"
				aria-expanded={showInfo}
				aria-controls="photo-details"
				aria-label="Details"
				onclick={() => (showInfo = !showInfo)}><Info class="size-5" /></button
			>
		</div>

		<div class="flex min-h-0 grow max-lg:flex-col">
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				bind:this={area}
				class="relative min-h-0 grow touch-none overflow-hidden select-none"
				class:cursor-grab={zoom.scale > 1}
				{onwheel}
				{onpointerdown}
				{onpointermove}
				{onpointerup}
				onpointercancel={onpointerup}
			>
				<div
					class="absolute inset-0"
					class:glide={animated}
					style:transform="translate3d(calc({-gliding * 100}% + {gliding ? 0 : pull.x}px), {pull.y}px,
					0)"
					style:opacity={1 - pull.y / 600}
				>
					{#each [previous, photo, next] as item, slot (item?.id ?? `empty-${slot}`)}
						{#if item}
							<img
								src={photoUrl(item, 'preview')}
								alt={slot === 1 ? item.displayName : ''}
								draggable="false"
								class="absolute inset-0 size-full object-contain"
								class:settle={slot === 1 && !touching}
								style:left="{(slot - 1) * 100}%"
								style:background="center / contain no-repeat url('{photoUrl(item, 'thumbnail')}')"
								style:transform={slot === 1
									? `translate3d(${zoom.x}px, ${zoom.y}px, 0) scale(${zoom.scale})`
									: undefined}
							/>
						{/if}
					{/each}
				</div>

				{#if zoom.scale === 1}
					{#if previous}
						<button
							type="button"
							class="btn absolute top-1/2 left-3 btn-circle hidden -translate-y-1/2 btn-neutral pointer-fine:inline-flex"
							aria-label="Previous photo"
							onpointerdown={(event) => event.stopPropagation()}
							onclick={() => leaf(-1)}><ChevronLeft class="size-6" /></button
						>
					{/if}
					{#if next}
						<button
							type="button"
							class="btn absolute top-1/2 right-3 btn-circle hidden -translate-y-1/2 btn-neutral pointer-fine:inline-flex"
							aria-label="Next photo"
							onpointerdown={(event) => event.stopPropagation()}
							onclick={() => leaf(1)}><ChevronRight class="size-6" /></button
						>
					{/if}
				{/if}
			</div>

			{#if showInfo}
				<aside
					id="photo-details"
					class="max-h-[40dvh] shrink-0 overflow-y-auto bg-base-200 p-5 lg:max-h-none lg:w-80"
				>
					<dl class="flex flex-col gap-4 [&_dt]:text-sm [&_dt]:opacity-65">
						<div>
							<dt>File</dt>
							<dd class="break-all">{photo.displayName}</dd>
							<dd class="muted text-sm">
								{photo.width} × {photo.height}, {formatBytes(photo.fileSize)}
							</dd>
						</div>
						{#if photo.takenAt}
							<div>
								<dt>Taken</dt>
								<dd>{dateTime.format(photo.takenAt)}</dd>
							</div>
						{/if}
						<div class="flex items-center gap-3">
							<Avatar name={photo.uploaderName} pictureId={photo.uploaderPictureId} />
							<div class="min-w-0">
								<dt class="break-words">Added by {photo.uploaderName}</dt>
								<dd>{dateTime.format(photo.uploadedAt)}</dd>
							</div>
						</div>
						{#if photo.latitude !== null && photo.longitude !== null}
							<div>
								<dt>Place</dt>
								<dd>
									<a
										class="link"
										href="https://www.openstreetmap.org/?mlat={photo.latitude}&mlon={photo.longitude}#map=16/{photo.latitude}/{photo.longitude}"
										target="_blank"
										rel="noopener noreferrer">Show on OpenStreetMap</a
									>
								</dd>
							</div>
						{/if}
					</dl>
				</aside>
			{/if}
		</div>

		<div class="flex shrink-0 items-start justify-center gap-5 px-4 pt-3 pb-4">
			<a
				href={photoUrl(photo, 'original')}
				download={photo.displayName}
				data-sveltekit-preload-data="false"
				class="flex flex-col items-center gap-1.5 text-xs font-semibold"
				onclick={(event) => guardWeChatDownload(event, wechatDialog)}
			>
				<span class="grid size-12 place-items-center rounded-full bg-base-200">
					<Download class="size-5" />
				</span>
				Download
			</a>
			<DecisionButtons
				compact
				current={statusOf(photo.id)}
				onDecide={(status) => onDecide(photo.id, status)}
			/>
			{#if onDelete}
				<button
					type="button"
					class="flex flex-col items-center gap-1.5 text-xs font-semibold"
					onclick={() => onDelete(photo)}
				>
					<span class="grid size-12 place-items-center rounded-full bg-base-200">
						<Trash2 class="size-5" />
					</span>
					Delete
				</button>
			{:else}
				<span aria-hidden="true" class="w-12"></span>
			{/if}
		</div>
	</div>
</dialog>

<WeChatDownloadNotice bind:dialogEl={wechatDialog} />

<style>
	.glide,
	.settle {
		transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	@media (prefers-reduced-motion: reduce) {
		.glide,
		.settle {
			transition: none;
		}
	}
</style>
