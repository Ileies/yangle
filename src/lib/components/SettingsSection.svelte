<script lang="ts">
	import type { Snippet } from 'svelte';

	// One topic of a settings page: what it is about on the left, the controls on the right.
	let {
		id,
		title,
		hint,
		children
	}: { id: string; title: string; hint?: string; children: Snippet } = $props();
</script>

<section
	aria-labelledby={id}
	class="grid gap-x-12 gap-y-5 border-t-2 border-base-content pt-5 first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]"
>
	<div class="flex flex-col gap-2">
		<h2 {id} class="display text-2xl">{title}</h2>
		{#if hint}<p class="muted">{hint}</p>{/if}
	</div>
	<div class="flex min-w-0 flex-col items-stretch gap-4">{@render children()}</div>
</section>
