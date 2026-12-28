<script lang="ts">
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Camera, Link, LogOut, Unlink } from '@lucide/svelte';
	import { api } from '#lib/api.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import Page from '#lib/components/Page.svelte';
	import PictureCropper from '#lib/components/PictureCropper.svelte';
	import SettingsSection from '#lib/components/SettingsSection.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import { confirmAction } from '#lib/confirm.svelte.js';
	import { pictureUrl } from '#lib/photoUrls.js';
	import { openImage } from '#lib/profilePicture.js';
	import { toasts } from '#lib/toasts.svelte.js';
	import { TONES } from '#lib/tones.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let saving = $state(false);

	// --- picture

	// The photo the user picked, while they choose which part of it to show.
	let picked: HTMLImageElement | null = $state.raw(null);

	async function pick(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		// Otherwise picking the same file again would do nothing.
		input.value = '';
		if (!file) return;
		try {
			picked = await openImage(file);
		} catch {
			toasts.error('This file cannot be opened as a picture. Try a JPEG or PNG.');
		}
	}

	function closeCropper(): void {
		if (picked) URL.revokeObjectURL(picked.src);
		picked = null;
	}

	async function usePicture(picture: Blob): Promise<void> {
		try {
			await api('/profile/picture', 'PUT', picture);
		} catch {
			toasts.error('The picture was not saved. Try again.');
			return;
		}
		await refreshAll();
		closeCropper();
		toasts.show('Picture saved.');
	}

	async function removePicture(): Promise<void> {
		const confirmed = await confirmAction({
			title: 'Remove your picture?',
			body: 'It is deleted from the server. Others see the first letter of your name instead.',
			confirmLabel: 'Remove'
		});
		if (!confirmed) return;
		try {
			await api('/profile/picture', 'DELETE');
		} catch {
			toasts.error('The picture was not removed. Try again.');
			return;
		}
		await refreshAll();
		toasts.show('Picture removed.');
	}
</script>

<Page title="Profile" tone={TONES.sky} back={{ href: resolve('/albums'), label: 'Albums' }}>
	{#snippet head()}
		<div class="flex items-center justify-between gap-6 sm:gap-12">
			<div class="flex min-w-0 flex-col gap-3">
				<h1 class="page-title">{data.user.displayName}</h1>
				<p class="text-lg break-all">{data.user.email}</p>
			</div>
			{#if data.user.pictureId}
				<img
					src={pictureUrl(data.user.pictureId)}
					alt="You"
					width="384"
					height="384"
					class="print size-28 shrink-0 rotate-3 sm:size-44"
				/>
			{/if}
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

	<SettingsSection
		id="your-picture"
		title="Your picture"
		hint="People you share albums with see it next to your name."
	>
		<div class="flex flex-wrap items-center gap-x-2 gap-y-3">
			<Avatar
				name={data.user.displayName}
				pictureId={data.user.pictureId}
				class="mr-2 size-16 text-2xl"
			/>
			<label class="btn btn-secondary focus-within:outline-2 focus-within:outline-offset-2">
				<Camera class="size-4" />
				{data.user.pictureId ? 'Change' : 'Choose a picture'}
				<input
					type="file"
					accept="image/*"
					class="sr-only"
					onchange={(event) => pick(event.currentTarget)}
				/>
			</label>
			{#if data.user.pictureId}
				<button type="button" class="btn btn-ghost" onclick={removePicture}>Remove</button>
			{/if}
		</div>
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

	{#snippet footer()}<SiteLinks />{/snippet}
</Page>

{#if picked}
	<PictureCropper image={picked} onUse={usePicture} onCancel={closeCropper} />
{/if}
