<script lang="ts">
	import { tick } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { RotateCcw, Undo2 } from '@lucide/svelte';
	import DecisionButtons from '#lib/components/DecisionButtons.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import SwipeCard from '#lib/components/SwipeCard.svelte';
	import { countDecisions } from '#lib/decisionMeta.js';
	import { DEMO_PHOTOS } from '#lib/demo/photos.js';
	import { DecisionStatus } from '#lib/types.js';

	// The real swipe deck with a sample album. It lives entirely in this component: nothing is
	// sent or stored, so it can be tried without an account.
	let position = $state(0);
	const decisions = new SvelteMap<number, DecisionStatus>();
	let reveal = $state(0);
	let stamp: DecisionStatus | null = $state(null);
	let returned: { id: number; from: DecisionStatus } | null = null;

	let done = $derived(position >= DEMO_PHOTOS.length);
	let counts = $derived(countDecisions(decisions.values()));
	let kept = $derived(
		DEMO_PHOTOS.filter((photo) => {
			const status = decisions.get(photo.id);
			return status === DecisionStatus.Keep || status === DecisionStatus.Favorite;
		})
	);

	function decide(status: DecisionStatus): void {
		const photo = DEMO_PHOTOS[position];
		if (!photo) return;
		returned = null;
		decisions.set(photo.id, status);
		reveal = 0;
		position++;
	}

	async function press(status: DecisionStatus): Promise<void> {
		if (stamp) return;
		stamp = status;
		await tick();
		decide(status);
		stamp = null;
	}

	function undo(): void {
		if (position === 0) return;
		const photo = DEMO_PHOTOS[position - 1];
		returned = { id: photo.id, from: decisions.get(photo.id)! };
		decisions.delete(photo.id);
		position--;
	}

	function restart(): void {
		returned = null;
		decisions.clear();
		position = 0;
	}

	const MARK_TEXT: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: '',
		[DecisionStatus.Keep]: 'text-keep',
		[DecisionStatus.Favorite]: 'text-favorite',
		[DecisionStatus.Delete]: 'text-discard'
	};
</script>

<section
	data-theme="dark"
	aria-label="Try it with a sample album"
	class="flex flex-col gap-4 overflow-hidden bg-base-100 px-4 py-5 text-base-content sm:rounded-3xl sm:p-6"
>
	<div class="flex min-h-8 items-center justify-between gap-3">
		<h2 class="font-semibold">Try it: a sample album</h2>
		{#if position > 0 && !done}
			<button type="button" class="btn -mr-2 btn-ghost btn-sm" onclick={undo}>
				<Undo2 class="size-4" /> Undo
			</button>
		{:else if !done}
			<span class="muted text-sm">No account needed</span>
		{/if}
	</div>

	{#if done}
		<div class="flex h-[28rem] flex-col justify-center gap-5 sm:h-[28.5rem]">
			{#if kept.length > 0}
				<ul class="grid grid-cols-4 gap-1.5" aria-label="The photos you kept">
					{#each kept as photo (photo.id)}
						<li class="relative">
							<img
								src={photo.small}
								alt={photo.displayName}
								class="aspect-square w-full rounded-field object-cover"
							/>
							{#if decisions.get(photo.id) === DecisionStatus.Favorite}
								<Mark
									status={DecisionStatus.Favorite}
									filled
									class="absolute right-1.5 bottom-1.5 size-5 text-favorite"
								/>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
			<div class="flex flex-col gap-2">
				<p class="section-title">
					{#if kept.length > 0}
						{kept.length} of {DEMO_PHOTOS.length} kept, {counts.delete} discarded.
					{:else}
						All {DEMO_PHOTOS.length} discarded. Strict!
					{/if}
				</p>
				<p class="muted">
					{#if kept.length > 0}
						In your own album you would now download these as a ZIP. The others stay in the album
						until you delete them.
					{:else}
						In your own album they would still all be there. Discarding is only a mark, and you can
						change it at any time.
					{/if}
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<a href={resolve('/login?redirectTo=/albums/new')} class="btn btn-primary"
					>Create your own album</a
				>
				<button type="button" class="btn btn-ghost" onclick={restart}>
					<RotateCcw class="size-4" /> Start over
				</button>
			</div>
		</div>
	{:else}
		<div class="relative h-[21rem] sm:h-[21.5rem]">
			{#each DEMO_PHOTOS.slice(position, position + 3) as photo, i (photo.id)}
				<SwipeCard
					{photo}
					src={photo.src}
					placeholder={photo.small}
					depth={i}
					{reveal}
					stamp={i === 0 ? stamp : null}
					embedded
					exitStatus={() => decisions.get(photo.id) ?? null}
					returnedFrom={() => (returned?.id === photo.id ? returned.from : null)}
					onDecide={decide}
					onReveal={(progress) => (reveal = progress)}
				/>
			{/each}
		</div>
		<div class="flex h-24 justify-center gap-5">
			<DecisionButtons onDecide={press} />
		</div>
	{/if}

	<!-- The contact sheet: every photo of the album, marked as you go. -->
	<ol class="grid grid-cols-7 gap-1.5" aria-label="Progress in the sample album">
		{#each DEMO_PHOTOS as photo, i (photo.id)}
			{@const status = decisions.get(photo.id)}
			<li
				aria-current={i === position ? 'step' : undefined}
				class="relative rounded-md outline-offset-2 {i === position
					? 'outline-2 outline-base-content'
					: ''}"
			>
				<img
					src={photo.small}
					alt=""
					class="aspect-square w-full rounded-md object-cover transition-opacity {status ===
					DecisionStatus.Delete
						? 'opacity-25 grayscale'
						: status || i === position
							? ''
							: 'opacity-50'}"
				/>
				{#if status}
					<span class="absolute inset-0 grid place-items-center {MARK_TEXT[status]}">
						<Mark
							{status}
							filled
							class="size-3/5 {status === DecisionStatus.Delete
								? ''
								: 'drop-shadow-[0_0_3px_rgb(0_0_0/0.9)]'}"
						/>
					</span>
				{/if}
			</li>
		{/each}
	</ol>
</section>
