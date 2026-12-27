<script lang="ts">
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { DecisionStatus } from '#lib/types.js';
	import Mark from './Mark.svelte';

	// The three decisions, in the direction of their swipe: left, up, right. The buttons have the
	// colours of the grease pencils.
	let {
		onDecide,
		current,
		disabled = false,
		compact = false,
		keys = false
	}: {
		onDecide: (status: DecisionStatus) => void;
		// The decision the photo already has. Leave it out where a press moves on to another photo.
		current?: DecisionStatus;
		disabled?: boolean;
		compact?: boolean;
		// Show the arrow keys on devices that have a keyboard.
		keys?: boolean;
	} = $props();

	const BUTTONS = [
		{ status: DecisionStatus.Delete, key: '←', fill: 'bg-wax-discard' },
		{ status: DecisionStatus.Favorite, key: '↑', fill: 'bg-wax-favorite' },
		{ status: DecisionStatus.Keep, key: '→', fill: 'bg-wax-keep' }
	] as const;
	const KEY_NAMES = { '←': 'ArrowLeft', '↑': 'ArrowUp', '→': 'ArrowRight' };
</script>

{#each BUTTONS as { status, key, fill } (status)}
	{@const isCurrent = current === status}
	{@const quiet = Boolean(current) && current !== DecisionStatus.Undecided && !isCurrent}
	<button
		type="button"
		{disabled}
		aria-pressed={current === undefined ? undefined : isCurrent}
		aria-keyshortcuts={keys ? KEY_NAMES[key] : undefined}
		class="group flex touch-manipulation flex-col items-center gap-1.5 rounded-2xl text-sm font-semibold select-none disabled:opacity-40"
		onclick={() => onDecide(status)}
	>
		<span
			class="grid place-items-center rounded-full transition-[background-color,color,scale] duration-150 group-active:scale-90 {compact
				? 'size-13'
				: 'size-[clamp(3.25rem,17vw,4.25rem)] pointer-fine:group-hover:scale-106 sideways:size-14'} {quiet
				? 'bg-base-300 text-base-content'
				: `${fill} text-ink`}"
		>
			<Mark
				{status}
				filled={isCurrent || (status === DecisionStatus.Favorite && !quiet)}
				class={compact ? 'size-7' : 'size-9 sideways:size-7'}
			/>
		</span>
		<span>
			{DECISION_WORDS[status].action}{#if keys}<kbd
					class="muted ml-1 hidden font-sans font-normal pointer-fine:inline">{key}</kbd
				>{/if}
		</span>
	</button>
{/each}
