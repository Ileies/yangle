<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { X } from '@lucide/svelte';

	// Top row of a Stage that belongs to an album: the way back to it, and where you are.
	let {
		album,
		children,
		end
	}: { album: { id: number; name: string }; children: Snippet; end?: Snippet } = $props();
</script>

<div class="grid grid-cols-[3rem_1fr_3rem] items-center">
	<!-- Not preloaded: the album has to be loaded after the last decisions are saved. -->
	<a
		href={resolve('/albums/[id]', { id: String(album.id) })}
		data-sveltekit-preload-data="false"
		class="btn btn-square btn-ghost"
		aria-label="Back to {album.name}"><X class="size-6" /></a
	>
	<p class="flex min-w-0 flex-wrap items-baseline justify-center gap-x-2 text-center text-sm">
		{@render children()}
	</p>
	{@render end?.()}
</div>
