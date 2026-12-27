<script lang="ts">
	import type { Snippet } from 'svelte';
	import { photoUrl } from '#lib/photoUrls.js';
	import { tilt, type Tone } from '#lib/tones.js';
	import type { PhotoUrlRef } from '#lib/types.js';

	// An album as the paper wallet a photo lab hands out: the prints stick out at the top, the front
	// carries the name. The notch is where a thumb pulls the prints out.
	let {
		tone,
		photos = [],
		// For photos that don't come from the server.
		images,
		children
	}: {
		// White as long as the album doesn't exist yet.
		tone: Tone | '#ffffff';
		photos?: PhotoUrlRef[];
		images?: string[];
		children: Snippet;
	} = $props();

	let prints = $derived(
		images?.map((src, i) => ({ src, seed: i + 3 })) ??
			photos.map((photo, i) => ({
				src: photoUrl(photo, i === 0 ? 'preview' : 'thumbnail'),
				seed: photo.id
			}))
	);
	// Left, right and middle, the last one in front.
	const PLACES = [
		{ left: '5%', top: '9%', width: '56%', ratio: '3 / 2' },
		{ left: '46%', top: '4%', width: '40%', ratio: '4 / 5' },
		{ left: '24%', top: '0%', width: '54%', ratio: '3 / 2' }
	];
</script>

<span class="wallet" style:--tone={tone}>
	<span class="back"></span>
	<!-- The first photo is the most important one, so it goes in front. -->
	{#each prints.slice(0, 3).toReversed() as { src, seed }, i (i)}
		{@const place = PLACES[i + 3 - Math.min(prints.length, 3)]}
		<img
			{src}
			alt=""
			loading="lazy"
			draggable="false"
			class="print"
			style:left={place.left}
			style:top={place.top}
			style:width={place.width}
			style:aspect-ratio={place.ratio}
			style:--tilt="{tilt(seed, 5)}deg"
		/>
	{/each}
	<span class="front">{@render children()}</span>
</span>

<style>
	.wallet {
		container-type: inline-size;
		position: relative;
		display: block;
		aspect-ratio: 1 / 0.94;
		color: var(--color-ink);
	}
	/* Two next to each other on a phone are narrow, and the text on the front needs its height. */
	@media (width < 40rem) {
		.wallet {
			aspect-ratio: 1 / 1.12;
		}
	}
	.back {
		position: absolute;
		inset: 26% 0 0;
		border-radius: 0.25rem;
		background: color-mix(in oklab, var(--tone), var(--color-ink) 26%);
	}
	.print {
		position: absolute;
		object-fit: cover;
		--edge: clamp(3px, 1.8cqw, 8px);
		rotate: var(--tilt);
		transition: translate 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.front {
		position: absolute;
		inset: 40% 0 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 0.375rem;
		padding: 13cqw 6cqw 5.5cqw;
		border-radius: 0 0 0.25rem 0.25rem;
		background: var(--tone);
		mask: radial-gradient(circle at 50% -2cqw, transparent 11cqw, #000 calc(11cqw + 0.5px));
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		:global(a:hover) > .wallet .print {
			translate: 0 -5cqw;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.print {
			transition: none;
		}
	}
</style>
