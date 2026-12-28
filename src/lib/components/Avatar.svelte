<script lang="ts">
	import { pictureUrl } from '#lib/photoUrls.js';

	// Somebody's picture, or the first letter of their name. Always next to the name or in a labelled
	// link, so screen readers can skip it.
	let {
		name,
		pictureId,
		class: className = 'size-10'
	}: { name: string; pictureId: string | null; class?: string } = $props();

	// Spread instead of [0], so that a name starting with an emoji stays whole.
	let initial = $derived([...name.trim()][0]?.toUpperCase() ?? '?');
</script>

<!-- The letter stays below the picture: it shows until that has arrived, and if it is gone. -->
<span
	aria-hidden="true"
	class="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-base-content font-semibold text-base-100 {className}"
	>{initial}{#if pictureId}<img
			src={pictureUrl(pictureId)}
			alt=""
			draggable="false"
			class="absolute inset-0 size-full object-cover"
		/>{/if}</span
>
