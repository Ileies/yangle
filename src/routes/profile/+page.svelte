<script lang="ts">
	import { Link, LogOut, Save, Unlink } from '@lucide/svelte';
	import LegalLinks from '#lib/components/LegalLinks.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Profile — Yangle</title>
</svelte:head>

<div class="mx-auto flex min-h-full max-w-md flex-col gap-8 p-6">
	<h1 class="text-2xl font-semibold">Profile</h1>

	<form method="POST" action="?/updateName" class="flex flex-col gap-3">
		<label class="flex flex-col gap-1 text-sm">
			Display name
			<input
				type="text"
				name="displayName"
				value={data.user.displayName}
				required
				class="input input-bordered w-full"
			/>
		</label>
		{#if form?.error}
			<p class="text-sm text-error">{form.error}</p>
		{/if}
		{#if form?.updated}
			<p class="text-sm text-success">Saved.</p>
		{/if}
		<button type="submit" class="btn btn-primary self-start"><Save class="size-4" /> Save</button>
	</form>

	{#if data.rizinos.enabled || data.rizinos.connectedAt}
		<section class="flex flex-col gap-3 border-t border-base-300 pt-6">
			<h2 class="font-semibold">RizinOS</h2>
			{#if data.rizinos.error}
				<p class="text-sm text-error">{data.rizinos.error}</p>
			{/if}
			{#if data.rizinos.connectedAt}
				{#if data.rizinos.justConnected}
					<p class="text-sm text-success">Connected.</p>
				{/if}
				<p class="text-sm text-base-content/70">
					Your RizinOS account signs you in to Yangle. After disconnecting it, you can still sign in
					by email.
				</p>
				<form method="POST" action="?/disconnectRizinos">
					<button type="submit" class="btn btn-outline w-full"
						><Unlink class="size-4" /> Disconnect RizinOS</button
					>
				</form>
			{:else}
				<p class="text-sm text-base-content/70">
					Connect your RizinOS account to sign in with it instead of waiting for an email.
				</p>
				<form method="POST" action="?/connectRizinos">
					<button type="submit" class="btn btn-outline w-full"
						><Link class="size-4" /> Connect RizinOS</button
					>
				</form>
			{/if}
		</section>
	{/if}

	<div class="flex flex-col gap-2 border-t border-base-300 pt-6">
		<form method="POST" action="/logout">
			<button type="submit" class="btn btn-outline w-full"><LogOut class="size-4" /> Log out</button
			>
		</form>
		<form method="POST" action="?/logoutEverywhere">
			<button type="submit" class="btn btn-outline btn-error w-full"
				><LogOut class="size-4" /> Log out everywhere</button
			>
		</form>
	</div>

	<LegalLinks />
</div>
