<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { onMount } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Undo2 } from '@lucide/svelte';
	import { api } from '#lib/api.js';
	import DecisionButtons from '#lib/components/DecisionButtons.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import StageBar from '#lib/components/StageBar.svelte';
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { refreshOnceSaved } from '#lib/freshness.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { toasts } from '#lib/toasts.svelte.js';
	import { DecisionStatus } from '#lib/types.js';
	import { plural } from '#lib/utils.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// The list of the first load, worked through one by one. Later loads don't reorder it.
	let conflicts = $state.raw(untrack(() => data.conflicts));
	let index = $state(0);
	const settled = new SvelteMap<number, DecisionStatus>();
	let saving = $state(false);

	let id = $derived(String(data.album.id));
	let current = $derived(conflicts[index]);

	// Coming straight from the deck, the last decisions may still be on their way.
	onMount(
		() =>
			void refreshOnceSaved(async () => {
				await refreshAll();
				if (settled.size === 0) conflicts = data.conflicts;
			})
	);

	const COLOR: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: '',
		[DecisionStatus.Keep]: 'text-keep',
		[DecisionStatus.Favorite]: 'text-favorite',
		[DecisionStatus.Delete]: 'text-discard'
	};

	async function settle(status: DecisionStatus): Promise<void> {
		if (saving || !current) return;
		saving = true;
		try {
			await api(`/albums/${data.album.id}/resolve/apply`, 'POST', {
				photoId: current.photo.id,
				status
			});
			settled.set(current.photo.id, status);
			index++;
		} catch {
			toasts.error('Not saved. Check your connection and try again.');
		} finally {
			saving = false;
		}
	}

	function onkeydown(event: KeyboardEvent): void {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const status = {
			ArrowLeft: DecisionStatus.Delete,
			ArrowRight: DecisionStatus.Keep,
			ArrowUp: DecisionStatus.Favorite
		}[event.key];
		if (!status) return;
		event.preventDefault();
		void settle(status);
	}
</script>

<svelte:window {onkeydown} />

<svelte:head>
	<title>Decide together · {data.album.name} · Yangle</title>
</svelte:head>

{#if current}
	<Stage>
		{#snippet top()}
			<StageBar album={data.album}>
				<span class="font-semibold">Decide together</span>
				<span class="muted">{index + 1} of {conflicts.length}</span>
			</StageBar>
		{/snippet}

		<div class="absolute inset-0 flex flex-col items-center gap-3">
			<div class="relative min-h-0 w-full grow">
				{#key current.photo.id}
					<img
						src={photoUrl(current.photo, 'preview')}
						alt={current.photo.displayName}
						class="absolute inset-0 size-full object-contain"
						style:background="center / contain no-repeat url('{photoUrl(
							current.photo,
							'thumbnail'
						)}')"
					/>
				{/key}
			</div>
			<ul
				class="flex max-h-24 shrink-0 flex-wrap justify-center gap-2 overflow-y-auto"
				aria-label="What everyone decided"
			>
				{#each current.votes as vote, i (i)}
					<li
						class="flex items-center gap-2 rounded-full bg-base-200 py-1.5 pr-4 pl-2.5 text-sm font-semibold"
					>
						<Mark status={vote.status} filled class="size-5 {COLOR[vote.status]}" />
						{vote.you ? 'You' : vote.name}
						<span class="sr-only">: {DECISION_WORDS[vote.status].action}</span>
					</li>
				{/each}
			</ul>
		</div>

		{#snippet controls()}
			<button
				type="button"
				class="flex touch-manipulation flex-col items-center gap-1.5 text-xs font-semibold disabled:opacity-30"
				disabled={index === 0 || saving}
				onclick={() => index--}
			>
				<span class="grid size-12 place-items-center rounded-full bg-base-200">
					<Undo2 class="size-5" />
				</span>
				Back
			</button>
			<DecisionButtons
				onDecide={settle}
				current={settled.get(current.photo.id) ?? DecisionStatus.Undecided}
				disabled={saving}
				keys
			/>
			<span aria-hidden="true" class="size-12 max-[22rem]:hidden landscape:hidden"></span>
		{/snippet}
	</Stage>
{:else}
	<Stage>
		{#snippet top()}
			<StageBar album={data.album}><span class="font-semibold">Decide together</span></StageBar>
		{/snippet}
		<div class="absolute inset-0 overflow-y-auto">
			<div class="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 px-3 py-8">
				<div class="flex flex-col gap-2">
					<h1 class="page-title">
						{#if settled.size > 0}
							Settled.
						{:else if data.alone}
							You are the only one here
						{:else if data.stillSorting.length > 0}
							Not everyone is done yet
						{:else}
							You all agree
						{/if}
					</h1>
					<p class="muted">
						{#if settled.size > 0}
							{plural(settled.size, 'photo')} decided, and the result counts for everyone.
						{:else if data.alone}
							Deciding together takes at least two. Share the album first.
						{:else if data.stillSorting.length > 0}
							Photos you disagree on appear here once everyone has sorted them.
						{:else}
							There is no photo on which your decisions differ.
						{/if}
					</p>
				</div>

				{#if !data.alone && data.stillSorting.length > 0}
					<ul class="flex flex-col divide-y divide-base-300 border-y border-base-300">
						{#each data.stillSorting as member, i (i)}
							<li class="flex justify-between gap-4 py-2.5">
								<span class="font-semibold break-words">{member.you ? 'You' : member.name}</span>
								<span class="muted shrink-0">{member.left} left to sort</span>
							</li>
						{/each}
					</ul>
				{/if}

				<div class="flex flex-wrap gap-2">
					{#if data.stillSorting.some(({ you }) => you)}
						<a href={resolve('/albums/[id]/swipe', { id })} class="btn btn-primary"
							>Continue sorting</a
						>
					{:else if data.stillSorting.length === 0 && !data.alone}
						<a
							href={resolve('/albums/[id]/download', { id })}
							data-sveltekit-preload-data="false"
							class="btn btn-primary">Download what you kept</a
						>
					{/if}
					<a
						href={resolve('/albums/[id]', { id })}
						data-sveltekit-preload-data="false"
						class="btn btn-secondary">Back to the album</a
					>
				</div>
			</div>
		</div>
	</Stage>
{/if}
