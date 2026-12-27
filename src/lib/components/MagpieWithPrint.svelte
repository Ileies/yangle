<script lang="ts">
	import Magpie from './Magpie.svelte';

	// The app icon as a picture: the magpie with a real photo in its beak.
	let { src, class: className = '' }: { src: string; class?: string } = $props();
</script>

<div aria-hidden="true" class="scene {className}">
	<img {src} alt="" draggable="false" class="print" />
	<Magpie class="bird" />
</div>

<style>
	.scene {
		position: relative;
		aspect-ratio: 1.02;
		container-type: inline-size;
	}
	.scene :global(.bird) {
		position: absolute;
		top: 0;
		left: 0;
		width: 62%;
		overflow: visible;
	}
	/* The tip of the beak lies on the upper edge of the photo, as in the icon. */
	.print {
		position: absolute;
		top: 43.5%;
		left: 50%;
		width: 46%;
		aspect-ratio: 5 / 6;
		object-fit: cover;
		rotate: 9deg;
		--edge: 2.2cqw;
	}
</style>
