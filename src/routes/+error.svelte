<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import FormPage from '#lib/components/FormPage.svelte';
	import Magpie from '#lib/components/Magpie.svelte';
	import { TONES } from '#lib/tones.js';

	let invite = $derived(page.url.pathname.startsWith('/invite/'));
	let text = $derived.by((): { title: string; body: string } => {
		if (page.status === 404 && invite) {
			return {
				title: 'This invite link no longer works.',
				body: 'It was withdrawn or replaced by a new one. Ask the person who sent it to you for a new link.'
			};
		}
		if (page.status === 404) {
			return {
				title: 'There is nothing here.',
				body: 'The address is wrong, or the album or photo has been deleted.'
			};
		}
		if (page.status === 403) {
			return {
				title: 'You cannot open this.',
				body: `${page.error?.message ?? 'No access'}. If someone shared it with you, check that you signed in with the address they invited.`
			};
		}
		if (page.status >= 500) {
			return {
				title: 'That did not work.',
				body: 'Something went wrong on the server, and it is not your fault. Try again in a moment.'
			};
		}
		return { title: 'That did not work.', body: page.error?.message ?? '' };
	});
</script>

<FormPage title={text.title} tone={TONES.coral}>
	<!-- The magpie without a photo: it came back with nothing. -->
	{#snippet picture()}
		<Magpie class="ml-auto w-32 lg:mx-auto lg:w-full lg:max-w-sm" />
	{/snippet}
	<div class="flex flex-col gap-3">
		<h1 class="page-title">{text.title}</h1>
		<p class="text-lg leading-relaxed">{text.body}</p>
	</div>
	<div class="flex flex-wrap gap-2.5">
		{#if page.status >= 500}
			<button type="button" class="btn btn-lg btn-primary" onclick={() => location.reload()}
				>Try again</button
			>
		{/if}
		<a
			href={resolve('/')}
			class="btn btn-lg {page.status >= 500 ? 'btn-secondary' : 'btn-primary'}"
		>
			{page.data.user ? 'Go to your albums' : 'Go to the start page'}
		</a>
	</div>
</FormPage>
