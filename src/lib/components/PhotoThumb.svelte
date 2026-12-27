<script lang="ts">
	import { Check } from '@lucide/svelte';
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { DecisionStatus } from '#lib/types.js';
	import WaxMark from './WaxMark.svelte';

	// One photo in a list, as large as its place in the .sheet. Discarded photos are
	// crossed out and fade, so a glance shows what remains.
	let {
		photo,
		status = DecisionStatus.Undecided,
		selected = false
	}: {
		photo: { id: number; contentHash: string; displayName: string };
		status?: DecisionStatus;
		selected?: boolean;
	} = $props();
</script>

<span class="relative block size-full overflow-hidden rounded-xs bg-base-300">
	<img
		src={photoUrl(photo, 'thumbnail')}
		alt={photo.displayName}
		loading="lazy"
		draggable="false"
		class="size-full object-cover transition-[opacity,scale] {status === DecisionStatus.Delete
			? 'opacity-30 grayscale'
			: ''} {selected ? 'scale-88' : ''}"
	/>
	{#if status === DecisionStatus.Delete}
		<span class="absolute inset-0 grid place-items-center">
			<WaxMark {status} class="h-3/5 max-h-20" />
		</span>
	{:else if status !== DecisionStatus.Undecided}
		<WaxMark {status} class="absolute right-2 bottom-2 size-7" />
	{/if}
	{#if status !== DecisionStatus.Undecided}
		<span class="sr-only">{DECISION_WORDS[status].group}</span>
	{/if}
	{#if selected}
		<span class="absolute inset-0 rounded-xs border-4 border-base-content"></span>
		<span
			class="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-base-content text-base-100"
		>
			<Check class="size-4.5" strokeWidth={3} />
		</span>
	{/if}
</span>
