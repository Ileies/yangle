<script lang="ts">
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { DecisionStatus } from '#lib/types.js';
	import Mark from './Mark.svelte';

	// One frame of the contact sheet. Discarded photos fade, so a glance shows what remains.
	let {
		photo,
		status = DecisionStatus.Undecided,
		selected = false
	}: {
		photo: { id: number; contentHash: string; displayName: string };
		status?: DecisionStatus;
		selected?: boolean;
	} = $props();

	const COLOR: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: '',
		[DecisionStatus.Keep]: 'bg-keep text-success-content',
		[DecisionStatus.Favorite]: 'bg-favorite text-warning-content',
		[DecisionStatus.Delete]: 'bg-discard text-error-content'
	};
</script>

<span
	class="relative block aspect-square overflow-hidden rounded-md bg-base-300 {selected
		? 'outline-3 outline-offset-1 outline-accent'
		: ''}"
>
	<img
		src={photoUrl(photo, 'thumbnail')}
		alt={photo.displayName}
		loading="lazy"
		draggable="false"
		class="size-full object-cover transition-opacity {status === DecisionStatus.Delete
			? 'opacity-35 grayscale'
			: ''}"
	/>
	{#if status !== DecisionStatus.Undecided}
		<!-- Lies on a photo and not on the page, so it has the colours of the deck in both themes. -->
		<span
			data-theme="dark"
			class="absolute right-1 bottom-1 grid size-6 place-items-center rounded-full {COLOR[status]}"
		>
			<Mark {status} filled class="size-3.5" />
			<span class="sr-only">{DECISION_WORDS[status].group}</span>
		</span>
	{/if}
</span>
