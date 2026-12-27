<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api.js';
	import FormPage from '#lib/components/FormPage.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import { toneBehind } from '#lib/tones.js';
	import { AlbumRole } from '#lib/types.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let joining = $state(false);
	let errorMessage: string | null = $state(null);

	async function join(): Promise<void> {
		joining = true;
		errorMessage = null;
		try {
			const { albumId } = await api<{ albumId: number }>(`/invite/${data.token}/accept`, 'POST');
			await goto(resolve('/albums/[id]', { id: String(albumId) }));
		} catch {
			errorMessage = 'Joining did not work. The link may have been withdrawn in the meantime.';
			joining = false;
		}
	}
</script>

<!-- The album's name stays out of the title, which chat apps show as a preview of the link. -->
<FormPage title="You are invited to an album" tone={toneBehind(data.tone)}>
	{#snippet picture()}
		<div class="w-52 -rotate-3 sm:w-72 lg:mx-auto lg:w-full lg:max-w-md">
			<Wallet tone={data.tone}>
				<span
					class="display line-clamp-3 text-[clamp(1rem,8.5cqw,2.25rem)] leading-[1.05] break-words hyphens-auto"
					>{data.albumName}</span
				>
				<span class="font-semibold">From {data.ownerName}</span>
			</Wallet>
		</div>
	{/snippet}
	<div class="flex flex-col gap-3">
		<h1 class="page-title">
			{data.albumId
				? 'You are already in this album.'
				: `${data.ownerName} wants to sort photos with you.`}
		</h1>
		{#if !data.albumId}
			<p class="text-lg leading-relaxed">
				“{data.albumName}” is a photo album on Yangle, an app for sorting photos together.
				{#if data.inviteRole === AlbumRole.Contributor}
					You can add your own photos, help decide which ones are worth keeping, and download them.
				{:else}
					You can help decide which photos are worth keeping, and download them.
				{/if}
			</p>
		{/if}
	</div>

	{#if data.albumId}
		<a href={resolve('/albums/[id]', { id: String(data.albumId) })} class="btn btn-lg btn-primary"
			>Open the album</a
		>
	{:else if data.user}
		<div class="flex flex-col gap-3">
			<button type="button" class="btn btn-lg btn-primary" disabled={joining} onclick={join}>
				{#if joining}<span class="loading loading-sm loading-spinner"></span>{/if}
				Join the album
			</button>
			{#if errorMessage}<p role="alert" class="font-semibold">{errorMessage}</p>{/if}
			<p>
				You are signed in as <span class="break-all">{data.user.email}</span>. {data.ownerName} will see
				this address.
			</p>
		</div>
	{:else}
		<div class="flex flex-col gap-3">
			<a href={resolve(`/login?redirectTo=/invite/${data.token}`)} class="btn btn-lg btn-primary"
				>Sign in to join</a
			>
			<p>
				Your email address is enough, there is no password. {data.ownerName} will see the address.
			</p>
		</div>
		<p class="border-t-2 border-current pt-5 leading-relaxed">
			Yangle is a private project by one person. It is free, has no ads and no tracking, and runs in
			the browser. <a href={resolve('/about')} class="link font-semibold">See what it is</a> before you
			sign in.
		</p>
	{/if}
</FormPage>
