<script lang="ts">
	import { onMount } from 'svelte';
	import { X } from '@lucide/svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { AlbumSummary } from '#lib/types.js';
	import { plural } from '#lib/utils.js';

	// Everyone the user has shared one of their albums with.
	let {
		album,
		onClose
	}: { album: Pick<AlbumSummary, 'name' | 'sharedWith'>; onClose: () => void } = $props();

	let dialog: HTMLDialogElement;

	onMount(() => dialog.showModal());
</script>

<!-- Escape, the button and a click next to the box all close the dialog natively, which also gives
     the focus back to the button that opened it. -->
<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="people-title"
	onclose={onClose}
>
	<div class="modal-box flex flex-col gap-3">
		<div class="flex shrink-0 items-start justify-between gap-3">
			<div class="flex min-w-0 flex-col gap-1">
				<h2 id="people-title" class="section-title">
					Shared with {plural(album.sharedWith.length, 'person', 'people')}
				</h2>
				<p class="muted break-words">{album.name}</p>
			</div>
			<form method="dialog" class="-mt-3 -mr-3 shrink-0">
				<button class="btn btn-square btn-ghost" aria-label="Close"><X class="size-5" /></button>
			</form>
		</div>
		<!-- Only the list scrolls, so that the button stays in reach. -->
		<ul class="-mx-6 -mb-6 min-h-0 divide-y divide-base-300 overflow-y-auto px-6 pb-3">
			{#each album.sharedWith as person (person.email)}
				<li class="flex items-center gap-3 py-3">
					<Avatar name={person.name} pictureId={person.pictureId} />
					<div class="min-w-0">
						<p class="truncate font-semibold">{person.name}</p>
						<p class="muted truncate text-sm">{person.email}</p>
					</div>
				</li>
			{/each}
		</ul>
	</div>
	<form method="dialog" class="modal-backdrop"><button tabindex="-1">Close</button></form>
</dialog>
