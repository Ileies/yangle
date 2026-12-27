<script lang="ts">
	import { DecisionStatus } from '#lib/types.js';
	import grain from './wax-grain.webp';

	// A decision drawn on a photo with a grease pencil, as on a contact sheet. While swiping,
	// `progress` draws the stroke along with the finger.
	let {
		status,
		progress = 1,
		// The gaps in the wax. Only worth it where the mark is large.
		textured = false,
		class: className = ''
	}: {
		status: DecisionStatus;
		progress?: number;
		textured?: boolean;
		class?: string;
	} = $props();

	// Strokes in the order they are drawn, each as a wide line and a thinner one that strays from it.
	const STROKES: Record<DecisionStatus, [string, string][]> = {
		[DecisionStatus.Undecided]: [],
		[DecisionStatus.Keep]: [
			['M12 54C22 60 31 71 38 86C46 59 62 33 90 12', 'M15 58C23 62 32 73 38 82C49 56 66 33 87 16']
		],
		[DecisionStatus.Favorite]: [
			[
				'M50 34C45 12 15 9 12 35C10 57 36 73 51 90C66 73 92 56 88 33C85 11 57 12 49 36',
				'M49 38C42 15 19 14 15 36C14 55 38 71 51 86C65 70 87 55 85 35C82 16 60 16 51 31'
			]
		],
		[DecisionStatus.Delete]: [
			['M12 15C34 35 60 63 89 87', 'M16 16C36 38 63 63 86 88'],
			['M87 11C65 35 38 61 11 89', 'M84 15C62 39 37 63 14 85']
		]
	};
	const COLOR: Record<DecisionStatus, string> = {
		[DecisionStatus.Undecided]: '',
		[DecisionStatus.Keep]: 'text-wax-keep',
		[DecisionStatus.Favorite]: 'text-wax-favorite',
		[DecisionStatus.Delete]: 'text-wax-discard'
	};

	let strokes = $derived(STROKES[status]);
	// How much of stroke `i` is there: they follow one another.
	const drawn = (i: number) => Math.min(1, Math.max(0, progress * strokes.length - i));
</script>

<svg
	viewBox="0 0 100 100"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class="overflow-visible {COLOR[status]} {className}"
	style:mask={textured ? `url(${grain}) 0 0 / 11rem` : undefined}
>
	{#each strokes as [wide, stray], i (i)}
		{#if drawn(i) > 0.01}
			<g stroke-dasharray="1 2" stroke-dashoffset={1 - drawn(i)}>
				{#if !textured}
					<!-- A dark edge, because a small mark has to stand out from any photo. -->
					<path d={wide} pathLength="1" stroke="#17252c" stroke-opacity="0.6" stroke-width="19" />
				{/if}
				<path d={wide} pathLength="1" stroke="currentColor" stroke-width={textured ? 8 : 12} />
				<path d={stray} pathLength="1" stroke="currentColor" stroke-width={textured ? 6 : 8} />
			</g>
		{/if}
	{/each}
</svg>
