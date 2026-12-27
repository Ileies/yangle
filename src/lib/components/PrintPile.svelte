<script lang="ts">
	import { tilt } from '#lib/tones.js';
	import { DecisionStatus } from '#lib/types.js';
	import WaxMark from './WaxMark.svelte';

	// Where the prints go once they are sorted: a loose pile, the latest on top.
	let {
		prints,
		label,
		// More than there are prints when only some of them are at hand.
		count = prints.length,
		class: className = 'size-20'
	}: {
		prints: { id: number; src: string; ratio: number; status: DecisionStatus }[];
		label: string;
		count?: number;
		class?: string;
	} = $props();

	const VISIBLE = 5;
	let top = $derived(prints.slice(-VISIBLE));
</script>

<figure class="flex flex-col items-center gap-2">
	<div class="relative {className}">
		<span class="absolute inset-[8%] rounded-xs border-2 border-dashed border-current/40"></span>
		{#each top as { id, src, ratio, status } (id)}
			<span
				class="place absolute top-1/2 left-1/2"
				style:translate="calc(-50% + {tilt(id * 7, 7)}%) calc(-50% + {tilt(id * 13, 7)}%)"
				style:rotate="{tilt(id, 13)}deg"
				style:width="{86 * Math.min(ratio, 1)}%"
			>
				<img {src} alt="" draggable="false" class="print w-full" style:aspect-ratio={ratio} />
				<WaxMark {status} class="absolute inset-[16%] size-[68%]" />
			</span>
		{/each}
	</div>
	<figcaption class="text-xs font-semibold whitespace-nowrap sm:text-sm">
		{count}
		{label}
	</figcaption>
</figure>

<style>
	.print {
		--edge: 3px;
		object-fit: cover;
	}
	@media (prefers-reduced-motion: no-preference) {
		.place {
			animation: land 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}
	@keyframes land {
		from {
			opacity: 0;
			scale: 1.35;
		}
	}
</style>
