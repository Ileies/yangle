<script lang="ts">
	import { MoveHorizontal } from '@lucide/svelte';
	import { clamp } from '#lib/utils.js';

	type Side = { src: string; alt: string };

	// Two near-identical photos on top of each other, with a line to drag between them. Choosing
	// one is up to separate buttons, so that a tap meant for the line never decides anything.
	let {
		left,
		right,
		ratio,
		position = $bindable(50),
		embedded = false
	}: {
		left: Side;
		right: Side;
		ratio: number;
		// 0 shows only the right photo, 100 only the left one.
		position?: number;
		embedded?: boolean;
	} = $props();

	const clipId = $props.id();
	const STEP = 5;
	// How far the S-curve swings to each side, as a share of the width.
	const SWING = 0.055;

	let area: HTMLDivElement | undefined = $state();
	let dragging = $state(false);

	// The line may leave the picture at both ends, so that each photo can be seen whole.
	let x = $derived((position / 100) * (1 + 2 * SWING) - SWING);
	let curve = $derived.by(() => {
		const swing = SWING * 1.8;
		return `M ${x} 0 C ${x + swing} 0.25, ${x - swing} 0.25, ${x} 0.5 C ${x + swing} 0.75, ${x - swing} 0.75, ${x} 1`;
	});

	function follow(event: PointerEvent): void {
		const rect = area!.getBoundingClientRect();
		position = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
	}

	function onpointerdown(event: PointerEvent): void {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		dragging = true;
		area!.setPointerCapture(event.pointerId);
		follow(event);
	}

	function onkeydown(event: KeyboardEvent): void {
		const target = {
			ArrowLeft: position - STEP,
			ArrowRight: position + STEP,
			Home: 0,
			End: 100
		}[event.key];
		if (target === undefined) return;
		event.preventDefault();
		position = clamp(target, 0, 100);
	}
</script>

<div
	bind:this={area}
	role="slider"
	tabindex="0"
	aria-label="Compare the two photos"
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(position)}
	aria-valuetext="{Math.round(position)}% left photo"
	class="relative cursor-ew-resize overflow-hidden rounded-box bg-base-300 select-none"
	style:aspect-ratio={ratio}
	style:touch-action={embedded ? 'pan-y pinch-zoom' : 'none'}
	{onpointerdown}
	onpointermove={(event) => dragging && follow(event)}
	onpointerup={() => (dragging = false)}
	onpointercancel={() => (dragging = false)}
	{onkeydown}
>
	<svg class="absolute size-0" aria-hidden="true">
		<clipPath id={clipId} clipPathUnits="objectBoundingBox">
			<path d="{curve} L 2 1 L 2 0 Z" />
		</clipPath>
	</svg>
	<img src={left.src} alt={left.alt} class="size-full object-cover" draggable="false" />
	<img
		src={right.src}
		alt={right.alt}
		class="absolute inset-0 size-full object-cover"
		style:clip-path="url(#{clipId})"
		draggable="false"
	/>
	<svg
		viewBox="0 0 1 1"
		preserveAspectRatio="none"
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 size-full overflow-visible"
	>
		<path d={curve} fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke" />
	</svg>
	<!-- The curve crosses its own middle again at three quarters: right under the thumb, and not
	     on the faces, which tend to be further up. -->
	<span
		aria-hidden="true"
		class="pointer-events-none absolute top-3/4 grid size-11 -translate-1/2 place-items-center rounded-full bg-white text-black shadow-lg"
		style:left="{clamp(x * 100, 6, 94)}%"
	>
		<MoveHorizontal class="size-5" />
	</span>
</div>
