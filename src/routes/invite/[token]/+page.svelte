<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api.js';
	import FormPage from '#lib/components/FormPage.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import { AlbumRole, DecisionStatus } from '#lib/types.js';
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
<FormPage title="You are invited to an album">
	<div class="flex flex-col gap-3">
		<h1 class="page-title">
			{data.albumId
				? `You are already in “${data.albumName}”`
				: `${data.ownerName} invites you to “${data.albumName}”`}
		</h1>
		{#if !data.albumId}
			<p class="muted leading-relaxed">
				This is a photo album on Yangle, an app for sorting photos together.
				{#if data.inviteRole === AlbumRole.Contributor}
					You can add your own photos, help decide which ones are worth keeping, and download them.
				{:else}
					You can help decide which photos are worth keeping, and download them.
				{/if}
			</p>
		{/if}
	</div>

	{#if data.albumId}
		<a href={resolve('/albums/[id]', { id: String(data.albumId) })} class="btn btn-primary"
			>Open the album</a
		>
	{:else if data.user}
		<div class="flex flex-col gap-3">
			<button type="button" class="btn btn-primary" disabled={joining} onclick={join}>
				{#if joining}<span class="loading loading-sm loading-spinner"></span>{/if}
				Join the album
			</button>
			{#if errorMessage}<p role="alert" class="text-error">{errorMessage}</p>{/if}
			<p class="muted text-sm">
				You are signed in as <span class="break-all">{data.user.email}</span>. {data.ownerName} will see
				this address.
			</p>
		</div>
	{:else}
		<div class="flex flex-col gap-3">
			<a href={resolve(`/login?redirectTo=/invite/${data.token}`)} class="btn btn-primary"
				>Sign in to join</a
			>
			<p class="muted text-sm">
				Your email address is enough, there is no password. {data.ownerName} will see the address.
			</p>
		</div>

		<ul class="flex flex-col gap-3 border-t border-base-300 pt-6">
			<li class="flex gap-3">
				<Mark status={DecisionStatus.Keep} class="mt-0.5 size-5 shrink-0 text-keep" />
				Free, without ads and without tracking
			</li>
			<li class="flex gap-3">
				<Mark status={DecisionStatus.Keep} class="mt-0.5 size-5 shrink-0 text-keep" />
				Runs in the browser, there is nothing to install
			</li>
			<li class="flex gap-3">
				<Mark status={DecisionStatus.Keep} class="mt-0.5 size-5 shrink-0 text-keep" />
				<span>
					A private project by one person.
					<a href={resolve('/about')} class="link">See what it is</a> before you sign in.
				</span>
			</li>
		</ul>
	{/if}
</FormPage>
