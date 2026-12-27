<script lang="ts">
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { CircleAlert, X } from '@lucide/svelte';
	import { toasts } from '#lib/toasts.svelte.js';
</script>

<!-- A popover, because messages also have to appear above an open <dialog>, which lives in the
     browser's top layer. Showing it again moves it to the top of that layer. -->
<div
	popover="manual"
	aria-live="polite"
	class="pointer-events-none fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none justify-center overflow-visible border-0 bg-transparent p-4 open:flex"
	style="padding-bottom: calc(env(safe-area-inset-bottom) + var(--toast-offset, 1rem))"
	{@attach (element) => {
		if (toasts.list.length > 0) {
			element.hidePopover();
			element.showPopover();
		}
	}}
>
	{#each toasts.list as toast (toast.id)}
		<div
			in:fly={{ y: prefersReducedMotion.current ? 0 : 16, duration: 180 }}
			class="pointer-events-auto flex max-w-md items-center gap-3 rounded-field bg-neutral py-1.5 pr-1.5 pl-4 text-sm text-neutral-content shadow-lg"
		>
			{#if toast.tone === 'error'}
				<CircleAlert class="size-5 shrink-0" />
			{/if}
			<span class="py-2">{toast.message}</span>
			{#if toast.action}
				<button
					type="button"
					class="btn btn-ghost btn-sm shrink-0 text-inherit underline underline-offset-4 hover:bg-neutral-content/15"
					onclick={() => {
						toast.action?.run();
						toasts.dismiss(toast.id);
					}}>{toast.action.label}</button
				>
			{/if}
			<button
				type="button"
				class="btn btn-square btn-ghost btn-sm shrink-0 text-inherit hover:bg-neutral-content/15"
				aria-label="Close message"
				onclick={() => toasts.dismiss(toast.id)}><X class="size-4" /></button
			>
		</div>
	{/each}
</div>
