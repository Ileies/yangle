<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Page from '#lib/components/Page.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import { TONES } from '#lib/tones.js';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let creating = $state(false);
	let name = $state('');
</script>

<Page title="New album" tone={TONES.sky} fill back={{ href: resolve('/albums'), label: 'Albums' }}>
	{#snippet head()}
		<div class="grid items-center gap-x-16 gap-y-12 md:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
			<form
				method="POST"
				class="flex flex-col items-start gap-6"
				use:enhance={() => {
					creating = true;
					return async ({ update }) => {
						await update();
						creating = false;
					};
				}}
			>
				<h1 class="page-title"><label for="name">What is the album called?</label></h1>
				<div class="flex w-full flex-col gap-2">
					<!-- svelte-ignore a11y_autofocus -->
					<input
						id="name"
						type="text"
						name="name"
						required
						autofocus
						autocomplete="off"
						bind:value={name}
						aria-describedby={form?.error ? 'name-error' : 'name-hint'}
						class="input h-14 w-full text-lg"
					/>
					{#if form?.error}
						<p id="name-error" role="alert" class="font-semibold">{form.error}</p>
					{:else}
						<p id="name-hint">Only you can see the album until you share it.</p>
					{/if}
				</div>
				<button type="submit" class="btn btn-lg btn-primary" disabled={creating}>
					{#if creating}<span class="loading loading-sm loading-spinner"></span>{/if}
					Create and add photos
				</button>
			</form>
			<!-- The name goes onto the wallet while you type it. -->
			<div aria-hidden="true" class="w-full max-w-60 rotate-2 max-md:mx-auto md:max-w-none">
				<Wallet tone="#ffffff">
					<span
						class="display line-clamp-3 min-h-[1em] text-[clamp(1rem,8cqw,1.625rem)] break-words hyphens-auto"
						>{name}</span
					>
				</Wallet>
			</div>
		</div>
	{/snippet}
</Page>
