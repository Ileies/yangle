<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { ArrowLeft } from '@lucide/svelte';
	import { themeColor } from '#lib/themeColor.js';
	import type { Tone } from '#lib/tones.js';
	import Avatar from './Avatar.svelte';
	import Logo from './Logo.svelte';

	// The frame of every page except the ones that show a single photo. The top is an area in a
	// paper colour, from edge to edge, with the way back, the profile and what the page is about.
	// Everything else follows below on white.
	let {
		title,
		tone,
		back,
		width = 'narrow',
		fill = false,
		actions,
		head,
		children,
		footer
	}: {
		title: string;
		tone: Tone;
		back?: { href: ResolvedPathname; label: string };
		width?: 'narrow' | 'wide';
		// The coloured area takes the whole screen, for pages with nothing else on them.
		fill?: boolean;
		actions?: Snippet;
		head: Snippet;
		children?: Snippet;
		// Sits in the bottom left corner of the window, or below the content if that is longer.
		footer?: Snippet;
	} = $props();

	let container = $derived(
		`mx-auto w-full px-4 sm:px-8 ${width === 'wide' ? 'max-w-7xl' : 'max-w-4xl'}`
	);

	$effect(() => themeColor(tone));
</script>

<svelte:head>
	<title>{title} · Yangle</title>
</svelte:head>

<div
	data-theme="light"
	class="flood flex flex-col overflow-clip {fill ? 'min-h-dvh' : ''}"
	style:--tone={tone}
>
	<header
		class="flex h-16 items-center gap-2 {container}"
		style="margin-top: env(safe-area-inset-top)"
	>
		{#if back}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- typed as resolved -->
			<a href={back.href} class="btn -ml-3 min-w-0 shrink gap-1.5 px-3 btn-ghost">
				<ArrowLeft class="size-5 shrink-0" />
				<span class="min-w-0 truncate">{back.label}</span>
			</a>
		{:else}
			<a href={resolve('/')} aria-label="Yangle, home" class="flex rounded-lg"><Logo /></a>
		{/if}
		<div class="ml-auto flex shrink-0 items-center gap-1">
			{@render actions?.()}
			{#if page.data.user}
				<a href={resolve('/profile')} aria-label="Your profile" class="ml-1 rounded-full">
					<Avatar name={page.data.user.displayName} pictureId={page.data.user.pictureId} />
				</a>
			{/if}
		</div>
	</header>
	<svelte:element
		this={fill ? 'main' : 'div'}
		class="pt-4 pb-8 sm:pt-8 sm:pb-12 {fill ? 'md:my-auto' : ''} {container}"
	>
		{@render head()}
	</svelte:element>
</div>

{#if !fill}
	<main
		class="flex flex-col gap-10 pt-6 sm:pt-10 {container}"
		style="padding-bottom: calc(env(safe-area-inset-bottom) + 4rem)"
	>
		{@render children?.()}
	</main>
{/if}

{#if footer}
	<!-- Sticky below the end of the window: it takes its place after the content, and a short page
	     still shows it at the very bottom. -->
	<footer
		class="sticky top-full px-4 sm:px-8"
		style="padding-bottom: calc(env(safe-area-inset-bottom) + 0.75rem)"
	>
		{@render footer()}
	</footer>
{/if}
