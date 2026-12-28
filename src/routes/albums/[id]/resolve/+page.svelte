<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { onMount } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Undo2 } from '@lucide/svelte';
	import { api } from '#lib/api.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import DecisionButtons from '#lib/components/DecisionButtons.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import Page from '#lib/components/Page.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import StageBar from '#lib/components/StageBar.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { refreshOnceSaved } from '#lib/freshness.js';
	import { photoUrl } from '#lib/photoUrls.js';
	import { toasts } from '#lib/toasts.svelte.js';
	import { albumTone, toneBehind } from '#lib/tones.js';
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
	// What survived the discussion sticks out of the wallet at the end.
	let agreedOn = $derived(
		conflicts
			.map(({ photo }) => photo)
			.filter(({ id }) => settled.has(id) && settled.get(id) !== DecisionStatus.Delete)
			.slice(0, 3)
	);

	// Coming straight from the deck, the last decisions may still be on their way.
	onMount(
		() =>
			void refreshOnceSaved(async () => {
				await refreshAll();
				if (settled.size === 0) conflicts = data.conflicts;
			})
	);

	const COLOR: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: 'bg-white',
		[DecisionStatus.Keep]: 'bg-wax-keep',
		[DecisionStatus.Favorite]: 'bg-wax-favorite',
		[DecisionStatus.Delete]: 'bg-wax-discard'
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

		<div class="absolute inset-0 flex flex-col items-center gap-5">
			<div class="frame grid min-h-0 w-full grow place-items-center">
				{#key current.photo.id}
					<img
						src={photoUrl(current.photo, 'preview')}
						alt={current.photo.displayName}
						class="print"
						style:--ratio={current.photo.width / Math.max(current.photo.height, 1)}
						style:background="#fff center / cover no-repeat url('{photoUrl(
							current.photo,
							'thumbnail'
						)}')"
					/>
				{/key}
			</div>
			<ul
				class="flex max-h-28 shrink-0 flex-wrap justify-center gap-x-6 gap-y-2 overflow-y-auto pb-1.5"
				aria-label="What everyone decided"
			>
				{#each current.votes as vote, i (i)}
					<li class="flex items-center gap-2 font-semibold">
						<!-- The mark is stuck to the person, like a sticker. -->
						<span class="relative flex pr-2.5">
							<Avatar name={vote.name} pictureId={vote.pictureId} />
							<span
								class="absolute right-0 -bottom-1 grid size-6 place-items-center rounded-full text-ink ring-2 ring-base-100 {COLOR[
									vote.status
								]}"
							>
								<Mark status={vote.status} filled class="size-3.5" />
							</span>
						</span>
						{vote.you ? 'You' : vote.name}
						<span class="sr-only">: {DECISION_WORDS[vote.status].action}</span>
					</li>
				{/each}
			</ul>
		</div>

		{#snippet controls()}
			<button
				type="button"
				class="flex touch-manipulation flex-col items-center gap-1.5 text-xs font-semibold disabled:opacity-45"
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
			<span aria-hidden="true" class="size-12 max-[22rem]:hidden sideways:hidden"></span>
		{/snippet}
	</Stage>
{:else}
	<!-- The links are not preloaded, they would show the album as it was before. -->
	<div data-sveltekit-preload-data="false">
		<Page
			title={data.album.name}
			tone={toneBehind(albumTone(data.album.id))}
			fill
			back={{ href: resolve('/albums/[id]', { id }), label: data.album.name }}
			head={result}
		/>
	</div>
{/if}

{#snippet result()}
	<div class="grid items-center gap-x-16 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
		<div aria-hidden="true" class="w-60 rotate-2 md:order-2 md:w-full">
			<Wallet tone={albumTone(data.album.id)} photos={agreedOn}>
				<span class="display line-clamp-3 text-[clamp(1rem,8cqw,1.625rem)] break-words hyphens-auto"
					>{data.album.name}</span
				>
			</Wallet>
		</div>
		<div class="flex flex-col items-start gap-7">
			<div class="flex flex-col gap-3">
				<h1 class="page-title">
					{#if settled.size > 0}
						Settled.
					{:else if data.alone}
						You are the only one here.
					{:else if data.stillSorting.length > 0}
						Not everyone is done yet.
					{:else}
						You all agree.
					{/if}
				</h1>
				<p class="text-lg leading-relaxed">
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
				<ul class="flex w-full max-w-md flex-col divide-y-2 divide-current text-lg">
					{#each data.stillSorting as member, i (i)}
						<li class="flex items-center gap-3 py-2.5">
							<Avatar name={member.name} pictureId={member.pictureId} />
							<span class="min-w-0 grow font-semibold break-words"
								>{member.you ? 'You' : member.name}</span
							>
							<span class="shrink-0">{member.left} left to sort</span>
						</li>
					{/each}
				</ul>
			{/if}

			<div class="flex flex-wrap gap-2.5">
				{#if data.stillSorting.some(({ you }) => you)}
					<a href={resolve('/albums/[id]/swipe', { id })} class="btn btn-lg btn-primary"
						>Continue sorting</a
					>
				{:else if data.stillSorting.length === 0 && !data.alone}
					<a href={resolve('/albums/[id]/download', { id })} class="btn btn-lg btn-primary"
						>Download what you kept</a
					>
				{/if}
				<a href={resolve('/albums/[id]', { id })} class="btn btn-lg btn-secondary"
					>Back to the album</a
				>
			</div>
		</div>
	</div>
{/snippet}

<style>
	.frame {
		container-type: size;
	}
	/* The largest size with the photo's proportions that fits, with the white edge around it. */
	.print {
		box-sizing: content-box;
		width: min(100cqw - 2 * var(--edge), (100cqh - 2 * var(--edge)) * var(--ratio));
		aspect-ratio: var(--ratio);
		--edge: 0.4375rem;
	}
</style>
