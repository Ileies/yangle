<script lang="ts">
	import { Images } from '@lucide/svelte';
	import { photoUrl } from '#lib/photoUrls.js';
	import type { PhotoUrlRef } from '#lib/types.js';

	let { photos }: { photos: PhotoUrlRef[] } = $props();
</script>

<span
	class="grid aspect-[4/3] w-full gap-0.5 overflow-hidden rounded-box bg-base-200 {photos.length > 2
		? 'grid-cols-[2fr_1fr] grid-rows-2'
		: photos.length === 2
			? 'grid-cols-2'
			: ''}"
>
	{#each photos as photo, i (photo.id)}
		<img
			src={photoUrl(photo, i === 0 ? 'preview' : 'thumbnail')}
			alt=""
			loading="lazy"
			class="size-full min-h-0 object-cover {i === 0 && photos.length > 2 ? 'row-span-2' : ''}"
		/>
	{:else}
		<span class="grid place-items-center text-base-content/30"><Images class="size-8" /></span>
	{/each}
</span>
