<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	// The dark, full-screen frame for looking at one photo at a time: a slim bar on top, the
	// photo, and the controls below it, or next to it on a phone held sideways.
	let {
		top,
		controls,
		children,
		// Fades out everything but the photo, for a closer look.
		immersive = false
	}: {
		top: Snippet;
		controls?: Snippet;
		children: Snippet;
		immersive?: boolean;
	} = $props();

	// Colours the browser and status bar like the stage while it is open.
	onMount(() => {
		const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
		const before = metas.map((meta) => meta.content);
		for (const meta of metas) meta.content = '#0b0d10';
		return () => metas.forEach((meta, i) => (meta.content = before[i]));
	});
</script>

<main data-theme="dark" class="stage fixed inset-0 z-40 overflow-hidden bg-base-100">
	<div class="top chrome" class:hide={immersive} inert={immersive}>{@render top()}</div>
	<div class="photo relative">{@render children()}</div>
	{#if controls}
		<div class="controls chrome" class:hide={immersive} inert={immersive}>
			{@render controls()}
		</div>
	{/if}
</main>

<style>
	.stage {
		display: grid;
		grid-template: 'top' auto 'photo' minmax(0, 1fr) 'controls' auto / minmax(0, 1fr);
		padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
			env(safe-area-inset-left);
		overscroll-behavior: none;
		-webkit-touch-callout: none;
	}
	.top {
		grid-area: top;
		z-index: 30;
		padding: 0.5rem 0.5rem 0.75rem;
	}
	.photo {
		grid-area: photo;
		z-index: 10;
		margin-inline: 0.75rem;
	}
	.controls {
		grid-area: controls;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1.25rem;
		padding: 1rem 0.75rem;
	}
	.chrome {
		transition: opacity 150ms linear;
	}
	.hide {
		opacity: 0;
	}

	@media (orientation: landscape) and (height < 32rem) {
		.stage {
			grid-template: 'top controls' auto 'photo controls' minmax(0, 1fr) / minmax(0, 1fr) auto;
		}
		.photo {
			margin-bottom: 0.75rem;
		}
		.controls {
			flex-direction: column-reverse;
			gap: 0.75rem;
			padding: 0.5rem 1rem 0.5rem 0.5rem;
		}
	}
</style>
