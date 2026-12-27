<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Link, LogOut, Unlink } from '@lucide/svelte';
	import Page from '#lib/components/Page.svelte';
	import SettingsSection from '#lib/components/SettingsSection.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import { toasts } from '#lib/toasts.svelte.js';
	import { TONES } from '#lib/tones.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let saving = $state(false);
</script>

<Page title="Profile" tone={TONES.sky} back={{ href: resolve('/albums'), label: 'Albums' }}>
	{#snippet head()}
		<div class="flex flex-col gap-3">
			<h1 class="page-title">{data.user.displayName}</h1>
			<p class="text-lg break-all">{data.user.email}</p>
		</div>
	{/snippet}

	<SettingsSection
		id="your-name"
		title="Your name"
		hint="People you share albums with see it, for example in invitations."
	>
		<form
			method="POST"
			action="?/updateName"
			class="flex flex-col gap-2"
			use:enhance={() => {
				saving = true;
				return async ({ update, result }) => {
					await update({ reset: false });
					saving = false;
					if (result.type === 'success') toasts.show('Name saved.');
				};
			}}
		>
			<div class="flex gap-2">
				<input
					id="name"
					type="text"
					name="displayName"
					value={data.user.displayName}
					autocomplete="name"
					required
					aria-labelledby="your-name"
					class="input w-full"
				/>
				<button type="submit" class="btn btn-secondary" disabled={saving}>Save</button>
			</div>
			{#if form?.error}<p role="alert" class="font-semibold text-error">{form.error}</p>{/if}
		</form>
	</SettingsSection>

	{#if data.rizinos.enabled || data.rizinos.connectedAt}
		<SettingsSection id="rizinos" title="RizinOS">
			{#if data.rizinos.error}
				<p role="alert" class="font-semibold text-error">{data.rizinos.error}</p>
			{/if}
			{#if data.rizinos.connectedAt}
				<p>
					{#if data.rizinos.justConnected}<strong class="text-success">Connected.</strong>{/if}
					Your RizinOS account signs you in to Yangle. After disconnecting it, you can still sign in by
					email.
				</p>
				<form method="POST" action="?/disconnectRizinos">
					<button type="submit" class="btn btn-secondary">
						<Unlink class="size-4" /> Disconnect RizinOS
					</button>
				</form>
			{:else}
				<p>Connect your RizinOS account to sign in with it instead of waiting for an email.</p>
				<form method="POST" action="?/connectRizinos">
					<button type="submit" class="btn btn-secondary">
						<Link class="size-4" /> Connect RizinOS
					</button>
				</form>
			{/if}
		</SettingsSection>
	{/if}

	<SettingsSection id="log-out" title="Log out">
		<div class="flex flex-wrap gap-2">
			<form method="POST" action="/logout">
				<button type="submit" class="btn btn-secondary"><LogOut class="size-4" /> Log out</button>
			</form>
			<form method="POST" action="?/logoutEverywhere">
				<button type="submit" class="btn btn-ghost">Log out on all devices</button>
			</form>
		</div>
	</SettingsSection>

	<footer class="border-t-2 border-base-content pt-5"><SiteLinks /></footer>
</Page>
