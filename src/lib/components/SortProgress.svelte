<script lang="ts">
	import type { DecisionCounts } from '#lib/decisionMeta.js';
	import { DecisionStatus } from '#lib/types.js';

	const PARTS = [
		{ status: DecisionStatus.Favorite, color: 'bg-favorite' },
		{ status: DecisionStatus.Keep, color: 'bg-keep' },
		{ status: DecisionStatus.Delete, color: 'bg-discard' }
	];

	// One bar for the whole album: what is sorted, and into what.
	let { counts, class: className = 'h-2' }: { counts: DecisionCounts; class?: string } = $props();

	let total = $derived(counts.keep + counts.favorite + counts.delete + counts.undecided);
	let sorted = $derived(total - counts.undecided);
	const percent = (count: number) => (total === 0 ? 0 : (count / total) * 100);
</script>

<div
	role="progressbar"
	aria-label="Sorted photos"
	aria-valuemin={0}
	aria-valuemax={total}
	aria-valuenow={sorted}
	aria-valuetext="{sorted} of {total} sorted"
	class="flex w-full gap-0.5 overflow-hidden rounded-full bg-base-300 {className}"
>
	{#each PARTS as { status, color } (status)}
		{#if counts[status] > 0}
			<span class="transition-[width] {color}" style:width="{percent(counts[status])}%"></span>
		{/if}
	{/each}
</div>
