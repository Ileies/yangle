<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { themeColor } from '#lib/themeColor.js';
	import { TONES, type Tone } from '#lib/tones.js';
	import Logo from './Logo.svelte';
	import SiteLinks from './SiteLinks.svelte';

	// For the pages someone may see before knowing Yangle: signing in, joining an album, and
	// everything that went wrong. One thing to do, and always a way to find out more.
	let {
		title,
		tone = TONES.sky,
		newTab = false,
		picture,
		children
	}: {
		title: string;
		tone?: Tone;
		newTab?: boolean;
		// Next to the form, or above it on a phone.
		picture: Snippet;
		children: Snippet;
	} = $props();

	$effect(() => themeColor(tone));
</script>

<svelte:head>
	<title>{title} · Yangle</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div
	data-theme="light"
	class="flood flex min-h-dvh flex-col overflow-clip"
	style:--tone={tone}
	style="padding-top: env(safe-area-inset-top); padding-bottom: calc(env(safe-area-inset-bottom) + 0.75rem)"
>
	<header class="mx-auto flex h-18 w-full max-w-6xl items-center px-5 sm:px-8">
		<a href={resolve('/')} aria-label="Yangle, home" class="rounded-lg"><Logo /></a>
	</header>
	<div
		class="mx-auto grid w-full max-w-6xl grow content-start gap-x-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:content-center"
	>
		<div class="lg:order-2">{@render picture()}</div>
		<main class="flex w-full max-w-md flex-col gap-6 pt-6 pb-12 lg:py-10">
			{@render children()}
		</main>
	</div>
	<footer class="mx-auto w-full max-w-6xl px-5 sm:px-8"><SiteLinks {newTab} /></footer>
</div>
