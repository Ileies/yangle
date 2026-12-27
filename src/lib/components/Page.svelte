<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { ArrowLeft } from '@lucide/svelte';
	import Avatar from './Avatar.svelte';
	import Logo from './Logo.svelte';

	// The frame of every page except the ones that show a single photo: a bar with the way back
	// on the left and the profile on the right, and the content below.
	let {
		title,
		back,
		width = 'narrow',
		actions,
		children
	}: {
		title: string;
		back?: { href: ResolvedPathname; label: string };
		width?: 'narrow' | 'wide';
		actions?: Snippet;
		children: Snippet;
	} = $props();

	let container = $derived(width === 'wide' ? 'max-w-6xl' : 'max-w-xl');
</script>

<svelte:head>
	<title>{title} · Yangle</title>
</svelte:head>

<header
	class="sticky top-0 z-30 border-b border-base-300 bg-base-100/90 backdrop-blur"
	style="padding-top: env(safe-area-inset-top)"
>
	<div class="mx-auto flex h-14 items-center gap-2 px-4 sm:px-6 {container}">
		{#if back}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- typed as resolved -->
			<a href={back.href} class="btn -ml-3 min-w-0 shrink gap-1.5 px-3 btn-ghost">
				<ArrowLeft class="size-5 shrink-0" />
				<span class="min-w-0 truncate">{back.label}</span>
			</a>
		{:else}
			<a href={resolve('/')} aria-label="Yangle, home" class="flex rounded-field"><Logo /></a>
		{/if}
		<div class="ml-auto flex shrink-0 items-center gap-1">
			{@render actions?.()}
			{#if page.data.user}
				<a href={resolve('/profile')} aria-label="Your profile" class="ml-1 rounded-full p-1">
					<Avatar name={page.data.user.displayName} />
				</a>
			{/if}
		</div>
	</div>
</header>

<main
	class="mx-auto flex w-full flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 {container}"
	style="padding-bottom: calc(env(safe-area-inset-bottom) + 3rem)"
>
	{@render children()}
</main>
