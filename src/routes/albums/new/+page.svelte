<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Page from '#lib/components/Page.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let creating = $state(false);
</script>

<Page title="New album" back={{ href: resolve('/albums'), label: 'Albums' }}>
	<h1 class="page-title">New album</h1>

	<form
		method="POST"
		class="flex flex-col gap-3"
		use:enhance={() => {
			creating = true;
			return async ({ update }) => {
				await update();
				creating = false;
			};
		}}
	>
		<label class="font-semibold" for="name">Name</label>
		<!-- svelte-ignore a11y_autofocus -->
		<input
			id="name"
			type="text"
			name="name"
			required
			autofocus
			autocomplete="off"
			placeholder="Summer in Norway"
			class="input h-13 w-full"
		/>
		{#if form?.error}<p role="alert" class="text-error">{form.error}</p>{/if}
		<button type="submit" class="btn btn-primary sm:self-start" disabled={creating}>
			{#if creating}<span class="loading loading-sm loading-spinner"></span>{/if}
			Create and add photos
		</button>
		<p class="muted text-sm">Only you can see the album until you share it.</p>
	</form>
</Page>
