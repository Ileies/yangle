<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Link, LogOut, Unlink } from '@lucide/svelte';
	import Page from '#lib/components/Page.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import { toasts } from '#lib/toasts.svelte.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let saving = $state(false);
</script>

<Page title="Profile" back={{ href: resolve('/albums'), label: 'Albums' }}>
	<h1 class="page-title">Profile</h1>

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
		<label class="font-semibold" for="name">Your name</label>
		<div class="flex gap-2">
			<input
				id="name"
				type="text"
				name="displayName"
				value={data.user.displayName}
				autocomplete="name"
				required
				aria-describedby="name-hint"
				class="input w-full"
			/>
			<button type="submit" class="btn btn-secondary" disabled={saving}>Save</button>
		</div>
		{#if form?.error}<p role="alert" class="text-error">{form.error}</p>{/if}
		<p id="name-hint" class="muted text-sm">
			People you share albums with see this name, for example in invitations.
		</p>
	</form>

	<section class="flex flex-col gap-3">
		<h2 class="section-title">Signing in</h2>
		<p class="muted">
			You sign in with <span class="font-semibold break-all text-base-content"
				>{data.user.email}</span
			>.
		</p>

		{#if data.rizinos.enabled || data.rizinos.connectedAt}
			<div class="flex flex-col items-start gap-3 rounded-box bg-base-200 p-4">
				<h3 class="font-semibold">RizinOS</h3>
				{#if data.rizinos.error}<p role="alert" class="text-error">{data.rizinos.error}</p>{/if}
				{#if data.rizinos.connectedAt}
					<p class="muted">
						{#if data.rizinos.justConnected}<strong class="text-success">Connected.</strong>{/if}
						Your RizinOS account signs you in to Yangle. After disconnecting it, you can still sign in
						by email.
					</p>
					<form method="POST" action="?/disconnectRizinos">
						<button type="submit" class="btn btn-secondary">
							<Unlink class="size-4" /> Disconnect RizinOS
						</button>
					</form>
				{:else}
					<p class="muted">
						Connect your RizinOS account to sign in with it instead of waiting for an email.
					</p>
					<form method="POST" action="?/connectRizinos">
						<button type="submit" class="btn btn-secondary">
							<Link class="size-4" /> Connect RizinOS
						</button>
					</form>
				{/if}
			</div>
		{/if}

		<div class="flex flex-wrap gap-2">
			<form method="POST" action="/logout">
				<button type="submit" class="btn btn-secondary"><LogOut class="size-4" /> Log out</button>
			</form>
			<form method="POST" action="?/logoutEverywhere">
				<button type="submit" class="btn btn-ghost">Log out on all devices</button>
			</form>
		</div>
	</section>

	<footer class="border-t border-base-300 pt-4"><SiteLinks /></footer>
</Page>
