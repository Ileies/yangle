<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft } from '@lucide/svelte';
	import LegalLinks from '#lib/components/LegalLinks.svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex, follow" />
</svelte:head>

<div class="mx-auto flex min-h-full max-w-2xl flex-col gap-6 p-6">
	<a
		href={data.user ? resolve('/profile') : resolve('/login')}
		class="link link-hover flex items-center gap-1 self-start text-sm text-base-content/60"
	>
		<ArrowLeft class="size-4" />
		{data.user ? 'Back to profile' : 'Back to sign in'}
	</a>

	<article class="legal">
		{@render children()}
	</article>

	<LegalLinks />
</div>

<style>
	.legal {
		line-height: 1.6;
		overflow-wrap: break-word;
	}
	.legal :global(h1) {
		font-size: 1.5rem;
		font-weight: 600;
	}
	.legal :global(h2) {
		margin-top: 2rem;
		font-size: 1.125rem;
		font-weight: 600;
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
