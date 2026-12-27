<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import { themeColor } from '#lib/themeColor.js';
	import { TONES } from '#lib/tones.js';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();

	onMount(() => themeColor(TONES.sky));
</script>

<svelte:head>
	<meta name="robots" content="noindex, follow" />
</svelte:head>

<div class="sheets" style:--tone={TONES.sky}>
	<header data-theme="light" class="flood" style="padding-top: env(safe-area-inset-top)">
		<div class="mx-auto flex h-18 max-w-3xl items-center justify-between px-5">
			<a href={resolve('/')} aria-label="Yangle, home" class="rounded-lg"><Logo /></a>
			{#if data.user}
				<a href={resolve('/albums')} class="btn btn-secondary">Your albums</a>
			{:else}
				<a href={resolve('/login')} class="btn btn-secondary">Sign in</a>
			{/if}
		</div>
	</header>

	<main class="mx-auto max-w-3xl px-5 pb-14">
		<article class="legal">
			{@render children()}
		</article>
	</main>

	<footer
		class="mx-auto max-w-3xl px-5"
		style="padding-bottom: calc(env(safe-area-inset-bottom) + 1.5rem)"
	>
		<div class="border-t-2 border-base-content pt-4"><SiteLinks /></div>
	</footer>
</div>

<style>
	.sheets {
		container-type: inline-size;
	}
	.legal {
		line-height: 1.6;
		font-size: 1.0625rem;
		overflow-wrap: break-word;
	}
	/* The title comes from the page, but belongs to the coloured area of the header above it. */
	.legal :global(h1) {
		margin: 0 calc(50% - 50cqw) 2rem;
		padding: 1.5rem calc(50cqw - 50%) 2.25rem;
		background: var(--tone);
		color: var(--color-ink);
		font-family: var(--font-display);
		font-size: clamp(2.25rem, 1.4rem + 3.6vw, 3.5rem);
		line-height: 1.02;
		letter-spacing: -0.03em;
	}
	.legal :global(h2) {
		margin-top: 2.75rem;
		font-family: var(--font-display);
		font-size: 1.375rem;
		line-height: 1.15;
		letter-spacing: -0.02em;
	}
	.legal :global(:is(p, ul, address)) {
		margin-top: 0.75rem;
		font-style: normal;
	}
	.legal :global(ul) {
		list-style: disc;
		padding-left: 1.25rem;
	}
	.legal :global(li + li) {
		margin-top: 0.375rem;
	}
	.legal :global(a) {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
