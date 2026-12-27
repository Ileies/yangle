<script lang="ts">
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { DecisionStatus } from '#lib/types.js';
	import Mark from './Mark.svelte';

	// The three decisions, in the direction of their swipe: left, up, right.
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
		{
			status: DecisionStatus.Delete,
			key: '←',
			idle: 'text-discard hover:bg-discard hover:text-error-content active:bg-discard active:text-error-content',
			chosen: 'bg-discard text-error-content'
		},
		{
			status: DecisionStatus.Favorite,
			key: '↑',
			idle: 'text-favorite hover:bg-favorite hover:text-warning-content active:bg-favorite active:text-warning-content',
			chosen: 'bg-favorite text-warning-content'
		},
		{
			status: DecisionStatus.Keep,
			key: '→',
			idle: 'text-keep hover:bg-keep hover:text-success-content active:bg-keep active:text-success-content',
			chosen: 'bg-keep text-success-content'
		}
	] as const;
</script>

{#each BUTTONS as { status, key, idle, chosen } (status)}
	{@const isCurrent = current === status}
	<button
		type="button"
		{disabled}
		aria-pressed={current === undefined ? undefined : isCurrent}
		aria-keyshortcuts={keys
			? { '←': 'ArrowLeft', '↑': 'ArrowUp', '→': 'ArrowRight' }[key]
			: undefined}
		class="group flex touch-manipulation flex-col items-center gap-1.5 rounded-box text-xs font-semibold select-none disabled:opacity-50"
		onclick={() => onDecide(status)}
	>
		<span
			class="grid place-items-center rounded-full transition-[background-color,color,scale] duration-150 group-active:scale-92 {compact
				? 'size-12'
				: 'size-16'} {isCurrent ? chosen : `bg-base-300 ${idle}`}"
		>
			<Mark
				{status}
				filled={isCurrent || status === DecisionStatus.Favorite}
				class={compact ? 'size-6' : 'size-8'}
			/>
		</span>
		<span>
			{DECISION_WORDS[status].action}{#if keys}<kbd
					class="muted ml-1 hidden font-sans pointer-fine:inline">{key}</kbd
				>{/if}
		</span>
	</button>
{/each}
