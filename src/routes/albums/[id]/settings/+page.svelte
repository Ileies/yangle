<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto, refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Check, Copy, Share } from '@lucide/svelte';
	import { api, ApiError } from '#lib/api.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import Page from '#lib/components/Page.svelte';
	import SettingsSection from '#lib/components/SettingsSection.svelte';
	import { confirmAction } from '#lib/confirm.svelte.js';
	import { toasts } from '#lib/toasts.svelte.js';
	import { albumTone } from '#lib/tones.js';
	import { AlbumRole, DecisionMode, ResolveMode, type AlbumMember } from '#lib/types.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	type InviteRole = AlbumRole.Contributor | AlbumRole.Viewer;

	let id = $derived(String(data.album.id));
	let base = $derived(`/albums/${data.album.id}`);
	let busy = $state(false);

	// Runs one change and loads the page's data again. Returns whether it worked.
	async function change(run: () => Promise<unknown>, failed: string): Promise<boolean> {
		busy = true;
		try {
			await run();
			await refreshAll();
			return true;
		} catch (cause) {
			// A 400 says what is wrong with the input, which is more useful than our own words.
			toasts.error((cause instanceof ApiError && cause.status === 400 && cause.message) || failed);
			return false;
		} finally {
			busy = false;
		}
	}

	// --- people

	let inviteEmail = $state('');
	let inviteRole: InviteRole = $state(AlbumRole.Contributor);

	async function invite(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const email = inviteEmail.trim().toLowerCase();
		let emailed = false;
		const done = await change(async () => {
			const body = { email, role: inviteRole };
			({ emailed } = await api<{ emailed: boolean }>(`${base}/shares`, 'POST', body));
		}, 'The invitation did not work. Try again.');
		if (!done) return;
		inviteEmail = '';
		if (emailed) toasts.show(`${email} has access now and gets an email.`);
		else toasts.error(`${email} has access now, but the email could not be sent. Tell them.`);
	}

	const setRole = (member: AlbumMember, role: AlbumRole) =>
		change(
			() => api(`${base}/shares`, 'PATCH', { email: member.email, role }),
			'The change was not saved. Try again.'
		);

	async function remove(member: AlbumMember): Promise<void> {
		const confirmed = await confirmAction({
			title: `Remove ${member.name}?`,
			body: 'They can no longer open the album. Photos they added stay, and their decisions come back if you invite them again.',
			confirmLabel: 'Remove',
			danger: true
		});
		if (!confirmed) return;
		await change(
			() => api(`${base}/shares`, 'DELETE', { email: member.email }),
			`${member.name} was not removed. Try again.`
		);
	}

	// --- invite link

	let linkRole: InviteRole = $state(AlbumRole.Contributor);
	let copied = $state(false);
	let canShare = $state(false);
	onMount(() => (canShare = 'share' in navigator));

	let inviteUrl = $derived(
		data.album.inviteToken ? `${page.url.origin}/invite/${data.album.inviteToken}` : null
	);

	const createLink = () =>
		change(
			() => api(`${base}/invite-link`, 'POST', { role: linkRole }),
			'The link was not created. Try again.'
		);

	async function revokeLink(): Promise<void> {
		const confirmed = await confirmAction({
			title: 'Turn off the invite link?',
			body: 'The link stops working for everyone who has it. People who already joined stay in the album.',
			confirmLabel: 'Turn off'
		});
		if (!confirmed) return;
		await change(
			() => api(`${base}/invite-link`, 'DELETE'),
			'The link is still active. Try again.'
		);
	}

	async function copyLink(): Promise<void> {
		try {
			await navigator.clipboard.writeText(inviteUrl!);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			toasts.error('Copying did not work. Select the link and copy it by hand.');
		}
	}

	async function shareLink(): Promise<void> {
		// Rejects when the share sheet is closed without choosing anything, which is fine.
		await navigator.share({ url: inviteUrl! }).catch(() => {});
	}

	// --- how to decide

	async function setMode(decisionMode: DecisionMode): Promise<void> {
		const saved = await change(
			() =>
				api(`${base}/decision-mode`, 'PATCH', {
					decisionMode,
					resolveMode:
						decisionMode === DecisionMode.Together ? ResolveMode.SwipeAllThenResolve : null
				}),
			'The change was not saved. Try again.'
		);
		if (saved) toasts.show('Saved.');
	}

	// --- name and deleting

	let name = $state(untrack(() => data.album.name));

	async function rename(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const saved = await change(
			() => api(`${base}/name`, 'PATCH', { name }),
			'The name was not saved. Try again.'
		);
		if (saved) toasts.show('Name saved.');
	}

	async function deleteAlbum(): Promise<void> {
		const confirmed = await confirmAction({
			title: `Delete “${data.album.name}”?`,
			body: 'The album, all its photos and all decisions are removed for everyone. This cannot be undone.',
			confirmLabel: 'Delete album',
			danger: true,
			typeToConfirm: data.album.name
		});
		if (!confirmed) return;
		busy = true;
		try {
			await api(`${base}/delete`, 'DELETE');
			await goto(resolve('/albums'), { replace: true });
			toasts.show('Album deleted.');
		} catch {
			toasts.error('The album was not deleted. Try again.');
		} finally {
			busy = false;
		}
	}

	const ROLES: { value: InviteRole; label: string }[] = [
		{ value: AlbumRole.Contributor, label: 'Can add photos' },
		{ value: AlbumRole.Viewer, label: 'Can only sort' }
	];
	const MODES = [
		{
			value: DecisionMode.Independent,
			label: 'Everyone for themselves',
			hint: 'Each person has their own selection and downloads it. Nobody sees what the others decided.'
		},
		{
			value: DecisionMode.Together,
			label: 'One result for all',
			hint: 'Everyone sorts on their own first. On photos where you disagree, you see who decided what and settle it together.'
		}
	];
</script>

<Page
	title="Settings"
	tone={albumTone(data.album.id)}
	back={{ href: resolve('/albums/[id]', { id }), label: data.album.name }}
>
	{#snippet head()}<h1 class="page-title">Sharing and settings</h1>{/snippet}

	<SettingsSection
		id="people"
		title="People"
		hint="Who can add photos can also delete them from the album. Everyone can sort and download."
	>
		<form class="flex flex-col gap-2" onsubmit={invite}>
			<label class="font-semibold" for="invite-email">Invite by email</label>
			<div class="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_auto_auto]">
				<input
					id="invite-email"
					type="email"
					required
					placeholder="mia@example.com"
					autocomplete="off"
					bind:value={inviteEmail}
					class="input col-span-2 w-full sm:col-span-1"
				/>
				<select bind:value={inviteRole} aria-label="What they may do" class="select w-full">
					{#each ROLES as role (role.value)}<option value={role.value}>{role.label}</option>{/each}
				</select>
				<button type="submit" class="btn btn-primary" disabled={busy}>Invite</button>
			</div>
		</form>

		{#if data.members.length > 0}
			<ul class="flex flex-col divide-y divide-base-300">
				{#each data.members as member (member.email)}
					<li
						class="grid grid-cols-[auto_1fr] items-center gap-3 py-3 lg:grid-cols-[auto_1fr_auto]"
					>
						<Avatar name={member.name} pictureId={member.pictureId} />
						<div class="min-w-0">
							<p class="truncate font-semibold">{member.name}</p>
							<p class="muted truncate text-sm">{member.email}</p>
						</div>
						<div
							class="col-start-2 flex gap-1 max-[22rem]:col-span-full max-[22rem]:col-start-1 lg:col-start-auto"
						>
							<select
								value={member.role}
								disabled={busy}
								aria-label="What {member.name} may do"
								class="select w-auto"
								onchange={(event) => void setRole(member, event.currentTarget.value as AlbumRole)}
							>
								{#each ROLES as role (role.value)}<option value={role.value}>{role.label}</option
									>{/each}
							</select>
							<button
								type="button"
								class="btn btn-ghost"
								disabled={busy}
								aria-label="Remove {member.name}"
								onclick={() => remove(member)}>Remove</button
							>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</SettingsSection>

	<SettingsSection
		id="link"
		title="Invite link"
		hint="For a group chat, or when you don't know the email addresses."
	>
		{#if inviteUrl}
			<p>
				Whoever has this link can join the album and
				{data.album.inviteRole === AlbumRole.Contributor
					? 'add photos'
					: 'sort, but not add photos'}. Only send it to people you trust.
			</p>
			<input
				type="text"
				readonly
				value={inviteUrl}
				aria-label="Invite link"
				class="input w-full"
				onfocus={(event) => event.currentTarget.select()}
			/>
			<div class="flex flex-wrap gap-2">
				{#if canShare}
					<button type="button" class="btn btn-primary" onclick={shareLink}>
						<Share class="size-4" /> Send
					</button>
				{/if}
				<button
					type="button"
					class="btn {canShare ? 'btn-secondary' : 'btn-primary'}"
					onclick={copyLink}
				>
					{#if copied}<Check class="size-4" /> Copied{:else}<Copy class="size-4" /> Copy{/if}
				</button>
				<button type="button" class="btn btn-ghost" disabled={busy} onclick={revokeLink}
					>Turn off</button
				>
			</div>
		{:else}
			<p>Whoever has the link can join. You can turn it off again at any time.</p>
			<div class="flex flex-wrap gap-2">
				<select bind:value={linkRole} aria-label="What they may do" class="select w-auto">
					{#each ROLES as role (role.value)}<option value={role.value}>{role.label}</option>{/each}
				</select>
				<button type="button" class="btn btn-secondary" disabled={busy} onclick={createLink}
					>Create link</button
				>
			</div>
		{/if}
	</SettingsSection>

	<SettingsSection id="mode" title="How you decide">
		<div role="radiogroup" aria-labelledby="mode" class="flex flex-col gap-5">
			{#each MODES as mode (mode.value)}
				<label class="flex cursor-pointer items-start gap-3.5">
					<input
						type="radio"
						name="decisionMode"
						class="radio mt-0.5"
						value={mode.value}
						checked={data.album.decisionMode === mode.value}
						disabled={busy}
						onchange={() => setMode(mode.value)}
					/>
					<span class="flex flex-col gap-0.5">
						<span class="text-lg font-semibold">{mode.label}</span>
						<span class="muted">{mode.hint}</span>
					</span>
				</label>
			{/each}
		</div>
	</SettingsSection>

	<SettingsSection id="name" title="Name">
		<form class="flex gap-2" onsubmit={rename}>
			<input
				id="album-name"
				aria-labelledby="name"
				type="text"
				required
				autocomplete="off"
				bind:value={name}
				class="input w-full"
			/>
			<button
				type="submit"
				class="btn btn-secondary"
				disabled={busy || !name.trim() || name.trim() === data.album.name}>Save</button
			>
		</form>
	</SettingsSection>

	<SettingsSection id="delete" title="Delete">
		<p>
			Removes the album with all photos and decisions, for everyone. Download what you want to keep
			first.
		</p>
		<button
			type="button"
			class="btn self-start btn-outline btn-error"
			disabled={busy}
			onclick={deleteAlbum}>Delete album</button
		>
	</SettingsSection>
</Page>
