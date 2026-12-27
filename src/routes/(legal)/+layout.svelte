<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex, follow" />
</svelte:head>

<header class="mx-auto flex h-18 max-w-2xl items-center justify-between px-5">
	<a href={resolve('/')} aria-label="Yangle, home" class="rounded-field"><Logo /></a>
	{#if data.user}
		<a href={resolve('/albums')} class="btn btn-secondary">Your albums</a>
	{:else}
		<a href={resolve('/login')} class="btn btn-secondary">Sign in</a>
	{/if}
</header>

<main class="mx-auto max-w-2xl px-5 pt-6 pb-14">
	<article class="legal">
		{@render children()}
	</article>
</main>

<footer
	class="mx-auto max-w-2xl px-5"
	style="padding-bottom: calc(env(safe-area-inset-bottom) + 1.5rem)"
>
	<div class="border-t border-base-300 pt-4"><SiteLinks /></div>
</footer>

<style>
	.legal {
		line-height: 1.6;
		overflow-wrap: break-word;
	}
	.legal :global(h1) {
		font-size: 2.25rem;
		line-height: 1.1;
		font-weight: 700;
		letter-spacing: -0.025em;
	}
	.legal :global(h2) {
		margin-top: 2.5rem;
		font-size: 1.25rem;
		font-weight: 650;
		letter-spacing: -0.01em;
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
