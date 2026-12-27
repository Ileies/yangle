<script lang="ts">
	let { name, class: className = 'size-10' }: { name: string; class?: string } = $props();

	// Spread instead of [0], so that a name starting with an emoji stays whole.
	let initial = $derived([...name.trim()][0]?.toUpperCase() ?? '?');
</script>

<span
	aria-hidden="true"
	class="inline-grid shrink-0 place-items-center rounded-full bg-base-content font-semibold text-base-100 {className}"
	>{initial}</span
>
