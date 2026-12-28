<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { ZOOM_MAX_SCALE } from '#lib/constants.js';
	import { cutOut } from '#lib/profilePicture.js';
	import { clamp } from '#lib/utils.js';
	import {
		clampPan,
		coverSize,
		NO_ZOOM,
		visibleArea,
		zoomAround,
		type Point,
		type Transform
	} from '#lib/zoom.js';

	// Lets the user choose which square of a photo becomes their profile picture.
	let {
		image,
		onUse,
		onCancel
	}: {
		image: HTMLImageElement;
		// The dialog stays open and busy until this is done.
		onUse: (picture: Blob) => Promise<void>;
		onCancel: () => void;
	} = $props();

	const ARROW_STEP_PX = 12;
	const ARROWS: Record<string, Point> = {
		ArrowLeft: { x: ARROW_STEP_PX, y: 0 },
		ArrowRight: { x: -ARROW_STEP_PX, y: 0 },
		ArrowUp: { x: 0, y: ARROW_STEP_PX },
		ArrowDown: { x: 0, y: -ARROW_STEP_PX }
	};

	let dialog: HTMLDialogElement;
	let frame: HTMLDivElement;
	let side = $state(0);
	let saving = $state(false);

	let photo = $derived({ width: image.naturalWidth, height: image.naturalHeight });
	let viewport = $derived({ width: side, height: side });
	let content = $derived(coverSize(photo, viewport));

	let wanted: Transform = $state.raw(NO_ZOOM);
	// The photo always fills the frame, also after the frame has changed its size.
	let shown = $derived(clampPan(wanted, content, viewport));

	onMount(() => {
		dialog.showModal();
		return () => dialog.close();
	});

	function zoomTo(scale: number, point: Point = { x: 0, y: 0 }): void {
		wanted = clampPan(zoomAround(shown, point, clamp(scale, 1, ZOOM_MAX_SCALE)), content, viewport);
	}

	function moveBy({ x, y }: Point): void {
		wanted = clampPan({ ...shown, x: shown.x + x, y: shown.y + y }, content, viewport);
	}

	function fromCentre(event: MouseEvent): Point {
		const rect = frame.getBoundingClientRect();
		return {
			x: event.clientX - rect.left - rect.width / 2,
			y: event.clientY - rect.top - rect.height / 2
		};
	}

	// One finger moves the photo, two also zoom.
	const pointers = new SvelteMap<number, Point>();

	function grip(): { at: Point; distance: number } {
		const [a, b = a] = [...pointers.values()];
		return {
			at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
			distance: Math.hypot(a.x - b.x, a.y - b.y)
		};
	}

	function onpointerdown(event: PointerEvent): void {
		if (pointers.size === 2 || (event.pointerType === 'mouse' && event.button !== 0)) return;
		frame.setPointerCapture(event.pointerId);
		pointers.set(event.pointerId, fromCentre(event));
	}

	function onpointermove(event: PointerEvent): void {
		if (!pointers.has(event.pointerId)) return;
		const before = grip();
		pointers.set(event.pointerId, fromCentre(event));
		const after = grip();
		if (before.distance > 0) {
			zoomTo((shown.scale * after.distance) / before.distance, before.at);
		}
		moveBy({ x: after.at.x - before.at.x, y: after.at.y - before.at.y });
	}

	const release = (event: PointerEvent) => pointers.delete(event.pointerId);

	function onwheel(event: WheelEvent): void {
		event.preventDefault();
		zoomTo(shown.scale * (1 - event.deltaY * 0.0025), fromCentre(event));
	}

	function onkeydown(event: KeyboardEvent): void {
		// On the slider the arrow keys zoom.
		if (event.target instanceof HTMLInputElement || !(event.key in ARROWS)) return;
		event.preventDefault();
		moveBy(ARROWS[event.key]);
	}

	async function use(): Promise<void> {
		saving = true;
		try {
			await onUse(await cutOut(image, visibleArea(shown, photo, content, viewport)));
		} finally {
			saving = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="cropper-title"
	oncancel={(event) => {
		event.preventDefault();
		if (!saving) onCancel();
	}}
	{onkeydown}
>
	<!-- On a phone held sideways the photo is on the left and everything else next to it. -->
	<div
		class="modal-box flex flex-col gap-5 *:shrink-0 sm:max-w-md sideways:grid sideways:max-w-2xl sideways:grid-cols-[auto_minmax(0,1fr)] sideways:gap-x-8"
	>
		<div class="flex flex-col gap-1">
			<h2 id="cropper-title" class="section-title">Move your face into the circle</h2>
			<p class="muted">Drag the photo, and zoom with two fingers or the slider.</p>
		</div>

		<div
			class="print mx-auto w-full max-w-[min(20rem,45dvh)] sideways:col-start-1 sideways:row-span-3 sideways:row-start-1 sideways:w-[60dvh] sideways:max-w-none"
		>
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				bind:this={frame}
				bind:clientWidth={side}
				class="relative aspect-square cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing"
				{onwheel}
				{onpointerdown}
				{onpointermove}
				onpointerup={release}
				onpointercancel={release}
			>
				<img
					src={image.src}
					alt=""
					draggable="false"
					class="absolute top-1/2 left-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
					style:width="{content.width}px"
					style:height="{content.height}px"
					style:transform="translate3d({shown.x}px, {shown.y}px, 0) scale({shown.scale})"
				/>
				<div class="circle pointer-events-none absolute inset-0 rounded-full"></div>
			</div>
		</div>

		<input
			type="range"
			min="1"
			max={ZOOM_MAX_SCALE}
			step="0.01"
			value={shown.scale}
			aria-label="Zoom"
			class="range mx-auto w-full max-w-80 range-sm"
			oninput={(event) => zoomTo(event.currentTarget.valueAsNumber)}
		/>

		<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
			<button type="button" class="btn btn-secondary" disabled={saving} onclick={onCancel}
				>Cancel</button
			>
			<!-- svelte-ignore a11y_autofocus -->
			<button type="button" class="btn btn-primary" autofocus disabled={saving} onclick={use}>
				{#if saving}<span class="loading loading-sm loading-spinner"></span>{/if}
				Use this picture
			</button>
		</div>
	</div>
</dialog>

<style>
	/* What stays outside the circle is only visible on the profile, where the picture is a print. */
	.circle {
		box-shadow:
			0 0 0 2px #fff,
			0 0 0 100vmax rgb(23 37 44 / 0.5);
	}
</style>
