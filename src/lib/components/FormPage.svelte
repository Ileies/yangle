<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Logo from './Logo.svelte';
	import SiteLinks from './SiteLinks.svelte';

	// For the pages someone may see before knowing Yangle: signing in and joining an album. One
	// thing to do, and always a way to find out more.
	let {
		title,
		newTab = false,
		children
	}: { title: string; newTab?: boolean; children: Snippet } = $props();
</script>

<svelte:head>
	<title>{title} · Yangle</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div
	class="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5"
	style="padding-top: env(safe-area-inset-top); padding-bottom: calc(env(safe-area-inset-bottom) + 1rem)"
>
	<header class="flex h-18 items-center">
		<a href={resolve('/')} aria-label="Yangle, home" class="rounded-field"><Logo /></a>
	</header>
	<main class="flex flex-1 flex-col gap-7 py-10 sm:py-20">{@render children()}</main>
	<footer><SiteLinks {newTab} /></footer>
</div>
