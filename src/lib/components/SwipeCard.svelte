<script lang="ts">
	import { Gesture } from '@use-gesture/vanilla';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { TransitionConfig } from 'svelte/transition';
	import { RefreshCw } from '@lucide/svelte';
	import {
		DOUBLE_TAP_SCALE,
		SWIPE_DISMISS_PX,
		ZOOM_MAX_SCALE,
		ZOOM_MIN_SCALE
	} from '#lib/constants.js';
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import {
		decisionOnRelease,
		decisionTowards,
		lockAxis,
		type SwipeAxis
	} from '#lib/swipeIntent.js';
	import { DecisionStatus } from '#lib/types.js';
	import { clamp } from '#lib/utils.js';
	import { clampPan, NO_ZOOM, zoomAround, type Point, type Transform } from '#lib/zoom.js';
	import WaxMark from './WaxMark.svelte';

	// One photo of the deck, as a print on a stack. It fills its positioned parent, in the photo's
	// own proportions. Only the card at depth 0 reacts to gestures. One finger swipes while
	// the photo is not zoomed and pans while it is, two fingers always zoom.
	let {
		photo,
		src,
		placeholder,
		ready = true,
		failed = false,
		depth,
		reveal = 0,
		stamp = null,
		// The page around the deck has to stay scrollable and zoomable, so only sideways swipes
		// belong to the card. Used on the info page.
		embedded = false,
		// How far the print lies askew, in degrees. Leave it straight where a photo is judged.
		turn = 0,
		exitStatus,
		returnedFrom,
		onDecide,
		onRetry,
		onReveal,
		onZoomChange
	}: {
		photo: { displayName: string; width: number; height: number };
		src: string;
		placeholder: string;
		ready?: boolean;
		failed?: boolean;
		depth: number;
		// 0 to 1: how far the card in front has been pulled away from this one.
		reveal?: number;
		// The decision about to be made by a button or key, so that the card leaves with its mark.
		stamp?: DecisionStatus | null;
		embedded?: boolean;
		turn?: number;
		exitStatus: () => DecisionStatus | null;
		// Set while an undo brings this photo back: the decision it returns from.
		returnedFrom?: () => DecisionStatus | null;
		onDecide: (status: DecisionStatus) => void;
		onRetry?: () => void;
		onReveal?: (progress: number) => void;
		onZoomChange?: (zoomed: boolean) => void;
	} = $props();

	const MARK_SIDE: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: '',
		[DecisionStatus.Keep]: 'justify-items-start',
		[DecisionStatus.Favorite]: 'justify-items-center',
		[DecisionStatus.Delete]: 'justify-items-end'
	};

	let frame: HTMLDivElement | undefined = $state();
	let card: HTMLDivElement | undefined = $state();

	let zoom: Transform = $state.raw(NO_ZOOM);
	let drag: Point = $state.raw({ x: 0, y: 0 });
	let axis: SwipeAxis | null = $state(null);
	let touching = $state(false);

	let active = $derived(depth === 0);
	let ratio = $derived(photo.width / Math.max(photo.height, 1));
	let pulled = $derived(axis === 'up' ? -drag.y : Math.abs(drag.x));
	let progress = $derived(axis ? clamp(pulled / SWIPE_DISMISS_PX, 0, 1) : 0);
	let shownMark = $derived(stamp ?? decisionTowards(axis, drag.x));
	let markStrength = $derived(stamp ? 1 : progress);

	$effect(() => {
		if (active) onReveal?.(progress);
	});
	$effect(() => {
		if (active) onZoomChange?.(zoom.scale > 1);
	});
	// A short tick in the hand at the point where letting go starts to count.
	$effect(() => {
		if (active && progress === 1) navigator.vibrate?.(8);
	});

	function fromCentre(clientX: number, clientY: number): Point {
		const rect = frame!.getBoundingClientRect();
		return {
			x: clientX - rect.left - rect.width / 2,
			y: clientY - rect.top - rect.height / 2
		};
	}

	function insideEdges(transform: Transform): Transform {
		return clampPan(
			transform,
			{ width: card!.offsetWidth, height: card!.offsetHeight },
			{ width: frame!.clientWidth, height: frame!.clientHeight }
		);
	}

	$effect(() => {
		if (!active || !frame) return;

		let base: Transform = NO_ZOOM;
		let pinchFrom: Point = { x: 0, y: 0 };
		// Lifting one of two fingers must not turn the rest of the pinch into a swipe.
		let pinched = false;
		let lastTapAt = 0;

		const gesture = new Gesture(
			frame,
			{
				onDragStart: () => {
					pinched = false;
					touching = true;
					axis = null;
					base = zoom;
				},
				onDrag: ({ movement: [mx, my], pinching, tap }) => {
					if (pinching || pinched || tap) return;
					if (zoom.scale > 1) {
						zoom = insideEdges({ scale: base.scale, x: base.x + mx, y: base.y + my });
						return;
					}
					axis ??= lockAxis(mx, my, !embedded);
					if (axis === 'horizontal') drag = { x: mx, y: 0 };
					else if (axis === 'up') drag = { x: 0, y: Math.min(my, 0) };
					// Not a direction that decides anything: give a little, to show it is alive.
					else drag = { x: mx * 0.25, y: embedded ? 0 : my * 0.25 };
				},
				onDragEnd: ({ movement, velocity, direction, tap, xy: [x, y] }) => {
					touching = false;
					if (pinched) return;

					if (tap) {
						const now = performance.now();
						const isDouble = now - lastTapAt < 300;
						lastTapAt = isDouble ? 0 : now;
						if (isDouble && !embedded) {
							zoom =
								zoom.scale > 1
									? NO_ZOOM
									: insideEdges(zoomAround(NO_ZOOM, fromCentre(x, y), DOUBLE_TAP_SCALE));
						}
						return;
					}
					if (zoom.scale > 1) return;

					const status = decisionOnRelease({ axis, movement, velocity, direction });
					if (status) {
						onDecide(status);
					} else {
						axis = null;
						drag = { x: 0, y: 0 };
					}
				},
				...(!embedded && {
					onPinchStart: ({ origin: [x, y] }) => {
						pinched = true;
						touching = true;
						axis = null;
						drag = { x: 0, y: 0 };
						base = zoom;
						pinchFrom = fromCentre(x, y);
					},
					onPinch: ({ offset: [scale], origin: [x, y] }) => {
						const finger = fromCentre(x, y);
						const next = zoomAround(base, pinchFrom, scale);
						zoom = {
							scale,
							x: next.x + finger.x - pinchFrom.x,
							y: next.y + finger.y - pinchFrom.y
						};
					},
					onPinchEnd: () => {
						touching = false;
						const scale = clamp(zoom.scale, ZOOM_MIN_SCALE, ZOOM_MAX_SCALE);
						zoom = scale < 1.05 ? NO_ZOOM : insideEdges(zoomAround(zoom, { x: 0, y: 0 }, scale));
					}
				})
			},
			{
				drag: { filterTaps: true, threshold: 3 },
				pinch: {
					scaleBounds: { min: ZOOM_MIN_SCALE, max: ZOOM_MAX_SCALE },
					rubberband: true,
					from: () => [zoom.scale, 0]
				}
			}
		);
		return () => gesture.destroy();
	});

	// Which way a photo leaves, and comes back from: x, y, degrees.
	const EXITS: Record<DecisionStatus, [number, number, number] | null> = {
		[DecisionStatus.Undecided]: null,
		[DecisionStatus.Keep]: [1, 0, 14],
		[DecisionStatus.Delete]: [-1, 0, -14],
		[DecisionStatus.Favorite]: [0, -1, 0]
	};

	// The deck has already moved on while this runs, so the next photo never waits for it.
	function fly(status: DecisionStatus | null, duration: number): TransitionConfig {
		const exit = status && EXITS[status];
		if (!exit) return { duration: 0 };
		if (prefersReducedMotion.current) return { duration: 120, css: (t) => `opacity: ${t}` };
		const [x, y, degrees] = exit;
		const distance = Math.max(window.innerWidth, window.innerHeight);
		return {
			duration,
			easing: cubicOut,
			css: (_, u) =>
				`transform: translate3d(${x * distance * u}px, ${y * distance * u}px, 0) rotate(${degrees * u}deg)`
		};
	}

	function leave(node: HTMLElement): TransitionConfig {
		node.style.zIndex = '20';
		return fly(exitStatus(), 340);
	}

	function comeBack(node: HTMLElement): TransitionConfig {
		void node;
		return fly(returnedFrom?.() ?? null, 320);
	}
</script>

<div
	bind:this={frame}
	class="frame absolute inset-0 grid place-items-center select-none"
	class:cursor-grab={active && !touching}
	class:cursor-grabbing={active && touching}
	class:pointer-events-none={!active}
	style:touch-action={embedded ? 'pan-y pinch-zoom' : 'none'}
	style:z-index={10 - depth}
	inert={!active}
	in:comeBack|global
	out:leave|global
>
	<div
		bind:this={card}
		class="photo relative"
		class:settling={!touching}
		style:--ratio={ratio}
		style:--uncovered={active ? 1 : depth === 1 ? reveal : 0}
		style:transform={active
			? `translate3d(${zoom.x + drag.x}px, ${zoom.y + drag.y}px, 0) rotate(${turn + drag.x / 24}deg) scale(${zoom.scale})`
			: `rotate(${turn * reveal + (depth === 1 ? 2.4 : -2.8) * (1 - reveal)}deg)`}
	>
		<div class="picture absolute inset-0 overflow-hidden">
			<img
				src={placeholder}
				alt=""
				class="absolute inset-0 size-full scale-110 object-cover blur-lg"
				draggable="false"
			/>
			{#if failed}
				<div
					class="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-base-300"
				>
					<p>This photo didn't load.</p>
					<button type="button" class="btn btn-primary" onclick={onRetry}>
						<RefreshCw class="size-4" /> Try again
					</button>
				</div>
			{:else}
				<img
					{src}
					alt={photo.displayName}
					class="absolute inset-0 size-full object-cover transition-opacity duration-200"
					style:opacity={ready ? 1 : 0}
					draggable="false"
				/>
			{/if}
		</div>

		{#if active && shownMark && markStrength > 0}
			<!-- On the side that is still on the screen while the photo is pulled away. -->
			<div class="pointer-events-none absolute inset-[5%] grid items-center {MARK_SIDE[shownMark]}">
				<!-- The stroke is finished at the point where letting go starts to count. -->
				<WaxMark
					status={shownMark}
					progress={markStrength}
					textured
					class="size-[66%] transition-[scale] duration-150 {markStrength === 1 ? 'scale-108' : ''}"
				/>
				<span class="sr-only">{DECISION_WORDS[shownMark].action}</span>
			</div>
		{/if}
	</div>
</div>

<style>
	/* The padding is the white edge of the print, which lies around the photo and not on it. */
	.frame {
		container-type: size;
		--edge: 0.4375rem;
		padding: var(--edge);
	}
	/* The largest size with the photo's proportions that fits, without measuring anything. */
	.photo {
		width: min(100cqw, 100cqh * var(--ratio));
		aspect-ratio: var(--ratio);
		will-change: transform;
		border-radius: 1px;
		--paper: color-mix(in oklab, #fff calc(var(--uncovered) * 100%), var(--covered-paper, #3b4b54));
		background: var(--paper);
		box-shadow:
			0 0 0 var(--edge) var(--paper),
			0 0.25rem 1.25rem var(--edge) rgb(10 18 22 / 0.3);
	}
	/* The next prints of the stack show only their paper, so that nothing distracts from the photo
	   on top. Pulling that away uncovers them. */
	.picture {
		opacity: var(--uncovered);
	}
	.settling {
		transition: transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	@media (prefers-reduced-motion: reduce) {
		.settling {
			transition: none;
		}
	}
</style>
