<script lang="ts">
	import { DecisionStatus } from '#lib/types.js';

	// The marks for a decision, drawn like grease pencil on a contact sheet. The same three
	// shapes are on the buttons, on the photo while swiping and in the grid.
	let {
		status,
		filled = false,
		class: className = 'size-5'
	}: { status: DecisionStatus; filled?: boolean; class?: string } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2.6"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={className}
>
	{#if status === DecisionStatus.Keep}
		<path d="M4.4 13.2C6.4 14.7 8.1 16.6 9.6 19C12 13.4 15.3 8.9 19.9 5.2" />
	{:else if status === DecisionStatus.Favorite}
		<path
			d="M12.1 20.1C7.5 16.9 3.8 13.6 3.7 9.4C3.6 6.6 5.7 4.5 8.2 4.6C10 4.7 11.4 5.8 12.1 7.5C12.9 5.7 14.4 4.6 16.3 4.6C18.8 4.7 20.6 6.8 20.4 9.6C20 13.7 16.4 17 12.1 20.1Z"
			fill={filled ? 'currentColor' : 'none'}
		/>
	{:else if status === DecisionStatus.Delete}
		<path d="M5.3 5.4C9 9.3 13.9 14.3 18.9 18.8" />
		<path d="M18.6 5.1C14.3 9.5 9.8 14 5.2 19" />
	{:else}
		<path d="M12 4.2A7.8 7.8 0 1 1 11.9 4.2" stroke-dasharray="3.2 4.9" />
	{/if}
</svg>
